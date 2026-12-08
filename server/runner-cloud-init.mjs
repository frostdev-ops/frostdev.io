// JSON is YAML too. No user-supplied value ever becomes a command or shell fragment.
export function runnerCloudInit({ key, lease, ref }) {
  return '#cloud-config\n' + JSON.stringify({
    ssh_pwauth: false, disable_root: true, ssh_deletekeys: true,
    users: [{ name: 'runner', groups: ['sudo'], shell: '/bin/bash', lock_passwd: true,
      sudo: 'ALL=(ALL) NOPASSWD:ALL', ssh_authorized_keys: [key] }],
    write_files: [
      { path: '/etc/ssh/sshd_config.d/00-runner.conf', permissions: '0600', content: 'PasswordAuthentication no\nKbdInteractiveAuthentication no\nPermitRootLogin no\n' },
      { path: '/etc/runner-lease', permissions: '0644', content: String(lease) + '\n' },
      { path: '/home/runner/runner-request.json', owner: 'runner:runner', defer: true, permissions: '0644', content: JSON.stringify({ ref }) + '\n' },
    ],
    runcmd: [
      // The snapshot user already exists. Clear inherited forced-change/aging state, not its password lock.
      ['chage', '-d', '-1', '-M', '-1', '-I', '-1', '-E', '-1', 'runner'],
      ['ssh-keygen', '-A'], ['systemctl', 'restart', 'ssh'],
      ['systemctl', 'enable', '--now', 'runner-watch.timer'],
      ['systemctl', '--no-block', 'start', 'runner-checkout.service'],
    ],
  });
}
