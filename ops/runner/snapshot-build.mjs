// Invoked by build-snapshot.sh. --dry-run performs NO IO/network/provisioning and needs no token.
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { setTimeout as pause } from 'node:timers/promises';
import { hetzner } from '../../server/hetzner.mjs';
const dir = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--dry-run') {
  console.log(`GET /v1/server_types (validate x86)\nPOST /v1/ssh_keys (generated public key only; temporary project key)\nPOST /v1/firewalls (temporary SSH-only rules)\nPOST /v1/servers (Ubuntu 24.04, temporary project key in ssh_keys and cloud-init, snapshot-build label only)\nSSH: copy ops/runner sources, run provision.sh; verify artifacts, scrub, write durable receipt, sync; no credentials forwarded\nSSH: independently check receipt and capture fixed completion marker in the same session\nPOST /v1/servers/:id/actions/shutdown (graceful, never forced poweroff)\nGET /v1/actions/:id (wait for shutdown action)\nGET /v1/servers/:id (positively wait for status=off before snapshot)\nPOST /v1/servers/:id/actions/create_image (type=snapshot, labels={frostdev-runner-snapshot:1})\nGET /v1/actions/:id (wait for snapshot)\nDELETE /v1/servers/:id (also on failures)\nDELETE /v1/firewalls/:id (bounded detach retry)\nDELETE /v1/ssh_keys/:id\nRecover lost create responses by unique name; attempt every cleanup independently\nPrint image id; remove local throwaway SSH key`);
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
    const knownFields = ['name', 'image', 'server_type', 'location', 'firewalls', 'labels', 'user_data', 'public_net', 'ssh_keys', 'public_key'];
    const fields = knownFields.filter((field) => Array.isArray(error?.details?.fields) && error.details.fields.some((f) => f?.name === field));
    console.error(`Snapshot ${stage}: Hetzner HTTP ${response.status}${safeCodes.has(code) ? ` (${code})` : ''}${fields.length ? `, fields: ${fields.join(', ')}` : ''}`);
  }
  return response;
} });
const work = mkdtempSync(path.join(tmpdir(), 'runner-snapshot-'));
let serverId = null, firewallId = null, keyId = null, cleaning = false, cancelled = false;
const attempted = new Set();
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
const name = `runner-snapshot-${randomUUID()}`;
const cleanup = async () => {
  if (cleaning) return; cleaning = true;
  const remove = async (kind, id) => {
    if (!attempted.has(kind)) return;
    // The firewall may remain attached briefly AFTER the VM disappears (DELETE then returns 422).
    const attempts = kind === 'firewalls' ? 60 : 3;
    for (let n = 0; n < attempts; n++) {
      try {
        // Never retry a create: recover a lost response by this build's collision-resistant, exact name.
        if (!id) id = (await api.list(kind, { name })).find((resource) => resource.name === name)?.id;
        if (!id) return;
        await api.call('DELETE', `/${kind}/${id}`);
        if (kind === 'servers') {
          let gone = false;
          for (let i = 0; i < 60; i++) {
            if (!(await api.list(kind, { name })).some((resource) => resource.id === id)) { gone = true; break; }
            await pause(2000);
          }
          if (!gone) throw new Error('Deletion pending');
        }
        return;
      } catch {
        if (n < attempts - 1) await pause(2000);
      }
    }
    console.error(`Snapshot cleanup incomplete. Inspect ${kind} named ${name} and DELETE it immediately.`);
    process.exitCode = 1;
  };
  try {
    // One failed deletion must not skip the other temporary resources.
    await remove('servers', serverId);
    await remove('firewalls', firewallId);
    await remove('ssh_keys', keyId);
  } finally { rmSync(work, { recursive: true, force: true }); }
};
for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => { cancelled = true; });
try {
  run('ssh-keygen', ['-q', '-t', 'ed25519', '-N', '', '-C', 'runner-snapshot', '-f', path.join(work, 'key')]);
  stage = 'find x86 type and base image';
  const type = (await api.list('server_types', { name: env.RUNNER_SERVER_TYPE || 'cpx41' })).find((t) => t.architecture === 'x86');
  const base = (await api.list('images', { name: 'ubuntu-24.04', architecture: 'x86', type: 'system' }))[0];
  if (!Number.isSafeInteger(type?.id) || !Number.isSafeInteger(base?.id)) throw new Error('No x86 type or base image');
  const publicKey = readFileSync(path.join(work, 'key.pub'), 'utf8').trim();
  const labels = { 'frostdev-runner-snapshot-build': '1' };
  stage = 'create SSH key';
  attempted.add('ssh_keys');
  const key = await api.call('POST', '/ssh_keys', { name, public_key: publicKey, labels });
  keyId = key.ssh_key?.id;
  if (!Number.isSafeInteger(keyId)) throw new Error('Missing SSH key');
  stage = 'create firewall';
  attempted.add('firewalls');
  const fw = await api.call('POST', '/firewalls', { name, labels, rules: [{ direction: 'in', protocol: 'tcp', port: '22', source_ips: ['0.0.0.0/0', '::/0'] }] });
  firewallId = fw.firewall.id;
  stage = 'create VM';
  attempted.add('servers');
  const created = await api.call('POST', '/servers', { name, image: base.id, server_type: type.id, location: env.RUNNER_LOCATION || 'nbg1',
    labels, firewalls: [{ firewall: firewallId }],
    // Hetzner must see a project SSH key at creation, or it expires root's password before SSH commands can run.
    ssh_keys: [keyId], public_net: { enable_ipv4: true, enable_ipv6: true }, start_after_create: true,
    user_data: '#cloud-config\n' + JSON.stringify({ ssh_pwauth: false, disable_root: false,
      users: [{ name: 'root', lock_passwd: true, ssh_authorized_keys: [publicKey] }] }) });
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
  // Stream installer logs to stderr; capture only a small fixed receipt, independently checked in the SAME SSH session.
  // A truncated script can exit zero: exit status alone is not proof it reached final validation/sync.
  const provisioned = run('ssh', [...ssh, `root@${ip}`,
    'rm -f /var/lib/runner-image-ready && bash /root/runner-provision/provision.sh >&2 && test "$(cat /var/lib/runner-image-ready)" = runner-image-ready-v1 && printf "RUNNER_IMAGE_READY\\n"'],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], maxBuffer: 1024 });
  stage = 'verify provision completion';
  if (provisioned.stdout !== 'RUNNER_IMAGE_READY\n') throw new Error('Missing provision completion');
  if (cancelled) throw new Error('Cancelled');
  stage = 'graceful shutdown VM';
  await waitAction((await api.call('POST', `/servers/${serverId}/actions/shutdown`)).action);
  stage = 'wait for VM off';
  let off = false;
  for (let i = 0; i < 120; i++) {
    if (cancelled) throw new Error('Cancelled');
    if ((await api.call('GET', `/servers/${serverId}`)).server?.status === 'off') { off = true; break; }
    if (i < 119) await pause(2000);
  }
  if (!off) throw new Error('VM did not shut down');
  stage = 'create image';
  const image = await api.call('POST', `/servers/${serverId}/actions/create_image`, { type: 'snapshot', description: 'frostdev runner x86 lab/build', labels: { 'frostdev-runner-snapshot': '1' } });
  await waitAction(image.action);
  console.log(`Runner snapshot image id: ${image.image.id}`);
} catch { console.error(`Snapshot build failed at ${stage}; credentials and provider details suppressed.`); process.exitCode = 1; }
finally { stage = 'cleanup'; await cleanup(); }
