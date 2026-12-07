// Server-side only. Never propagate a provider body, URL, request or exception: any can contain credentials.
import { setTimeout as pause } from 'node:timers/promises';
export class RunnerError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export function hetzner({ token, fetcher = fetch } = {}) {
  const call = async (method, route, body) => {
    if (!token) throw new RunnerError(503, 'Runner is not configured.');
    let response;
    try {
      response = await fetcher(`https://api.hetzner.cloud/v1${route}`, {
        method, redirect: 'error', signal: AbortSignal.timeout(15000),
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        ...(body !== undefined && { body: JSON.stringify(body) }),
      });
      if (method === 'DELETE' && response.status === 404) return {};
      // A 4xx is the provider refusing the request: nothing was done (unlike a timeout or a 5xx, which may have been).
      if (!response.ok) throw Object.assign(new Error('provider refusal'), { refused: response.status >= 400 && response.status < 500 });
      return response.status === 204 ? {} : await response.json();
    } catch (e) {
      throw Object.assign(new RunnerError(503, 'The runner provider did not complete the request. Try status before retrying.'), { refused: e?.refused === true });
    }
  };
  const list = async (kind, query = {}) => {
    const out = [];
    for (let page = 1; page <= 1000; page++) {
      const data = await call('GET', `/${kind}?${new URLSearchParams({ ...query, per_page: '50', page: String(page) })}`);
      if (!Array.isArray(data[kind])) throw new RunnerError(503, 'The runner provider returned an invalid list.');
      out.push(...data[kind]);
      if (!data.meta?.pagination?.next_page) return out;
    }
    throw new RunnerError(503, 'The runner provider list was too long.');
  };
  return { call, list };
}
export const RUNNER_LABEL = 'frostdev-runner=1';
export const GAME_PORT = 15636, QUERY_PORT = 15637;
export const FIREWALL_RULES = [
  { direction: 'in', protocol: 'tcp', port: '22', source_ips: ['0.0.0.0/0', '::/0'] },
  { direction: 'in', protocol: 'udp', port: `${GAME_PORT}-${QUERY_PORT}`, source_ips: ['0.0.0.0/0', '::/0'] },
];
async function waitFirewallActions(api, actions = []) {
  const deadline = Date.now() + 120000;
  for (let action of actions) {
    while (action.status !== 'success') {
      if (action.status === 'error' || !Number.isSafeInteger(action.id) || Date.now() >= deadline) throw new RunnerError(503, 'The runner firewall update did not finish.');
      const data = await api.call('GET', `/actions/${action.id}`);
      action = data.action || { status: 'error' };
      if (action.status !== 'success') await pause(1000);
    }
  }
}
export async function ensureFirewall(api) {
  const existing = (await api.list('firewalls', { label_selector: 'frostdev-runner-firewall=1' }))[0];
  if (existing) {
    const update = await api.call('POST', `/firewalls/${existing.id}/actions/set_rules`, { rules: FIREWALL_RULES });
    await waitFirewallActions(api, update.actions);
    return existing.id;
  }
  const { firewall, actions } = await api.call('POST', '/firewalls', { name: 'frostdev-runner', labels: { 'frostdev-runner-firewall': '1' }, rules: FIREWALL_RULES });
  await waitFirewallActions(api, actions);
  if (!Number.isSafeInteger(firewall?.id)) throw new RunnerError(503, 'The runner firewall could not be created.');
  return firewall.id;
}
