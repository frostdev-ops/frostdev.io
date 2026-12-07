#!/usr/bin/python3 -I
"""VM-local safety only. No cloud token; HQ's independent reaper does the billable deletion."""
import json
import pathlib
import socket
import subprocess
import time


def players_from_info(data):
    if not data.startswith(b'\xff\xff\xff\xffI'):
        raise ValueError('not A2S_INFO')
    at = 6  # header, type, protocol
    for _ in range(4):  # name, map, folder, game
        at = data.index(b'\0', at) + 1
    return data[at + 2]  # uint16 app id followed by uint8 player count


def player_count():
    # Treat an unanswering/unsupported game query as BUSY, not proof there are no players.
    running = False
    for proc in pathlib.Path('/proc').glob('[0-9]*/comm'):
        try:
            if proc.read_text().strip().startswith('enshrouded_serv'):
                running = True
                break
        except OSError:
            continue
    if not running:
        return 0
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as sock:
            sock.settimeout(2)
            request = b'\xff\xff\xff\xffTSource Engine Query\0'
            sock.sendto(request, ('127.0.0.1', 15637))
            data = sock.recv(65535)
            if data.startswith(b'\xff\xff\xff\xffA') and len(data) == 9:
                sock.sendto(request + data[5:9], ('127.0.0.1', 15637))
                data = sock.recv(65535)
            return players_from_info(data)
    except (OSError, ValueError, IndexError):
        return None


def next_state(old, now, cpu, ssh, players):
    total, idle = cpu
    previous = old.get('cpu', [0, 0])
    delta = total - previous[0]
    idle_delta = idle - previous[1]
    # Missing or stale CPU samples are busy (reboot / watcher interruption).
    low = delta > 0 and 0 <= idle_delta <= delta and idle_delta / delta >= 0.95 and 0 < now - old.get('at', 0) < 180
    quiet = low and not ssh and players == 0
    since = old.get('since', now) if quiet else now
    return {'at': now, 'cpu': cpu, 'since': since, 'warned': old.get('warned', False)}, quiet and now - since >= 1800


def main():
    now = int(time.time())
    lease = int(pathlib.Path('/etc/runner-lease').read_text().strip())
    state_file = pathlib.Path('/run/runner-watch.json')
    try:
        old = json.loads(state_file.read_text())
    except (OSError, ValueError):
        old = {}
    values = [int(n) for n in pathlib.Path('/proc/stat').read_text().splitlines()[0].split()[1:9]]
    cpu = [sum(values), values[3] + values[4]]
    ssh = bool(subprocess.check_output(['ss', '-Htn', 'state', 'established', '( sport = :22 )']).strip())
    state, idle = next_state(old, now, cpu, ssh, player_count())
    if lease - now <= 600 and not state['warned']:
        subprocess.run(['wall', 'Runner lease ends in less than ten minutes. Save your work off this VM.'], check=False)
        state['warned'] = True
    state_file.write_text(json.dumps(state))
    if now >= lease or idle:
        subprocess.run(['wall', 'Runner is shutting down. HQ will DELETE this VM and its files.'], check=False)
        subprocess.run(['systemctl', 'poweroff'], check=True)


if __name__ == '__main__':
    main()
