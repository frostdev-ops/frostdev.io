// Invoked by build-snapshot.sh. --dry-run performs NO IO/network/provisioning and needs no token.
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { setTimeout as pause } from 'node:timers/promises';
import { hetzner } from '../../server/hetzner.mjs';
const dir = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--dry-run') {
  console.log(`GET /v1/server_types (validate x86)\nPOST /v1/firewalls (temporary SSH-only rules)\nPOST /v1/servers (Ubuntu 24.04, temporary SSH key in cloud-init, snapshot-build label only)\nSSH: copy ops/runner sources, run provision.sh; no credentials forwarded\nPOST /v1/servers/:id/actions/poweroff\nGET /v1/actions/:id (wait for shutdown)\nPOST /v1/servers/:id/actions/create_image (type=snapshot, labels={frostdev-runner-snapshot:1})\nGET /v1/actions/:id (wait for snapshot)\nDELETE /v1/servers/:id (also on failures)\nDELETE /v1/firewalls/:id\nPrint image id; remove local throwaway SSH key`);
  process.exit(0);
}
if (args.length && !(args.length === 2 && args[0] === '--env-file')) {
  console.error('Usage: build-snapshot.sh [--dry-run | --env-file /etc/glaze-gallery.env]'); process.exit(2);
}
const env = { ...process.env };
// Docker env-file syntax: only the needed names, never execute/source it or print it.
if (args.length) for (const line of readFileSync(args[1], 'utf8').split('\n')) {
  const m = /^(HCLOUD_TOKEN|RUNNER_SERVER_TYPE|RUNNER_LOCATION)=(.*)$/.exec(line);
  if (m) env[m[1]] = m[2].replace(/\r$/, '');
}
if (!env.HCLOUD_TOKEN) { console.error('HCLOUD_TOKEN is required (or use --env-file).'); process.exit(2); }
// This is an operator-only command. Log fixed status categories, never provider text, request bodies or URLs.
const safeCodes = new Set(['forbidden', 'unauthorized', 'invalid_input', 'resource_unavailable', 'resource_limit_exceeded',
  'uniqueness_error', 'unsupported_error', 'not_found', 'locked', 'rate_limit_exceeded', 'service_error']);
let stage = 'setup';
const api = hetzner({ token: env.HCLOUD_TOKEN, fetcher: async (...args) => {
  const response = await fetch(...args);
  if (!response.ok && !(args[1]?.method === 'DELETE' && response.status === 404)) {
    const error = (await response.clone().json().catch(() => null))?.error;
    const code = error?.code;
    const knownFields = ['name', 'image', 'server_type', 'location', 'firewalls', 'labels', 'user_data', 'public_net', 'ssh_keys'];
    const fields = knownFields.filter((field) => Array.isArray(error?.details?.fields) && error.details.fields.some((f) => f?.name === field));
    console.error(`Snapshot ${stage}: Hetzner HTTP ${response.status}${safeCodes.has(code) ? ` (${code})` : ''}${fields.length ? `, fields: ${fields.join(', ')}` : ''}`);
  }
  return response;
} });
const work = mkdtempSync(path.join(tmpdir(), 'runner-snapshot-'));
let serverId = null, firewallId = null, cleaning = false, cancelled = false;
const run = (cmd, argv, opts = {}) => {
  // Cloud token is intentionally absent from every child process environment.
  const p = spawnSync(cmd, argv, { env: { PATH: process.env.PATH, HOME: process.env.HOME }, stdio: 'inherit', ...opts });
  if (p.status !== 0) throw new Error('Snapshot subprocess failed');
  return p;
};
const waitAction = async (action) => {
  if (!action?.id) throw new Error('Missing action');
  for (let i = 0; i < 600; i++) {
    if (cancelled) throw new Error('Cancelled');
    const data = await api.call('GET', `/actions/${action.id}`);
    if (data.action?.status === 'success') return;
    if (data.action?.status === 'error') throw new Error('Provider action failed');
    await pause(3000);
  }
  throw new Error('Provider action timed out');
};
const name = `runner-snapshot-${Date.now()}`;
const cleanup = async () => {
  if (cleaning) return; cleaning = true;
  let failed = false;
  try {
    // A create response can be lost. Recover the unique name before deleting, never leave a billable VM intentionally.
    if (!serverId) serverId = (await api.list('servers', { name })).find((s) => s.name === name)?.id;
    if (serverId) {
      await api.call('DELETE', `/servers/${serverId}`);
      for (let i = 0; i < 60; i++) {
        if (!(await api.list('servers', { name })).some((s) => s.id === serverId)) { serverId = null; break; }
        await pause(2000);
      }
      if (serverId) throw new Error('Deletion pending');
    }
    if (!firewallId) firewallId = (await api.list('firewalls', { name })).find((f) => f.name === name)?.id;
    if (firewallId) await api.call('DELETE', `/firewalls/${firewallId}`);
  } catch { failed = true; console.error(`Snapshot cleanup incomplete. Inspect server/firewall named ${name} and DELETE it immediately.`); }
  finally { rmSync(work, { recursive: true, force: true }); }
  if (failed) process.exitCode = 1;
};
for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => { cancelled = true; });
try {
  run('ssh-keygen', ['-q', '-t', 'ed25519', '-N', '', '-f', path.join(work, 'key')]);
  stage = 'find x86 type and base image';
  const type = (await api.list('server_types', { name: env.RUNNER_SERVER_TYPE || 'cpx41' })).find((t) => t.architecture === 'x86');
  const base = (await api.list('images', { name: 'ubuntu-24.04', architecture: 'x86', type: 'system' }))[0];
  if (!Number.isSafeInteger(type?.id) || !Number.isSafeInteger(base?.id)) throw new Error('No x86 type or base image');
  stage = 'create firewall';
  const fw = await api.call('POST', '/firewalls', { name, rules: [{ direction: 'in', protocol: 'tcp', port: '22', source_ips: ['0.0.0.0/0', '::/0'] }] });
  firewallId = fw.firewall.id;
  stage = 'create VM';
  const created = await api.call('POST', '/servers', { name, image: base.id, server_type: type.id, location: env.RUNNER_LOCATION || 'nbg1',
    labels: { 'frostdev-runner-snapshot-build': '1' }, firewalls: [{ firewall: firewallId }],
    public_net: { enable_ipv4: true, enable_ipv6: true }, start_after_create: true,
    user_data: '#cloud-config\n' + JSON.stringify({ ssh_pwauth: false, disable_root: false,
      ssh_authorized_keys: [readFileSync(path.join(work, 'key.pub'), 'utf8').trim()] }) });
  serverId = created.server.id;
  stage = 'wait for VM';
  await waitAction(created.action);
  stage = 'provision VM';
  const ip = (await api.call('GET', `/servers/${serverId}`)).server.public_net.ipv4.ip;
  const ssh = ['-i', path.join(work, 'key'), '-o', 'IdentitiesOnly=yes', '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=10',
    '-o', 'StrictHostKeyChecking=accept-new', '-o', `UserKnownHostsFile=${path.join(work, 'known_hosts')}`];
  let ready = false;
  for (let i = 0; i < 60; i++) {
    if (cancelled) throw new Error('Cancelled');
    const p = spawnSync('ssh', [...ssh, `root@${ip}`, 'cloud-init status --wait'], { stdio: 'ignore', timeout: 30000, env: { PATH: process.env.PATH } });
    // cloud-init status exits 2 when it finished with recoverable errors (deprecation warnings count); ssh itself exits 255
    if (p.status === 0 || p.status === 2) { ready = true; break; }
    await pause(3000);
  }
  if (!ready) throw new Error('SSH not ready');
  run('ssh', [...ssh, `root@${ip}`, 'mkdir -p /root/runner-provision']);
  run('scp', [...ssh, path.join(dir, 'provision.sh'), path.join(dir, 'runner-watch.py'), path.join(dir, 'runner-checkout.py'), path.join(dir, 'runner-lab.sh'), path.join(dir, 'runner-help'), `root@${ip}:/root/runner-provision/`]);
  run('ssh', [...ssh, `root@${ip}`, 'bash /root/runner-provision/provision.sh']);
  if (cancelled) throw new Error('Cancelled');
  stage = 'power off VM';
  await waitAction((await api.call('POST', `/servers/${serverId}/actions/poweroff`)).action);
  stage = 'create image';
  const image = await api.call('POST', `/servers/${serverId}/actions/create_image`, { type: 'snapshot', description: 'frostdev runner x86 lab/build', labels: { 'frostdev-runner-snapshot': '1' } });
  await waitAction(image.action);
  console.log(`Runner snapshot image id: ${image.image.id}`);
} catch { console.error(`Snapshot build failed at ${stage}; credentials and provider details suppressed.`); process.exitCode = 1; }
finally { stage = 'cleanup'; await cleanup(); }
