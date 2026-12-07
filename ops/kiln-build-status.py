#!/usr/bin/env python3
"""Publishes the progress of Kiln's current release build for frostdev.io/kiln/build.

Reads the newest release run's log on this PC (the "== stage (Ns)" lines tools/release/release.sh writes), compares it
with the last finished run for timing, and writes one small JSON file that the page polls:
  https://frostdev.io/kiln/updates/build/status.json   (served from /opt/frostdev-downloads/kiln/updates/build/)
Only stage names, times and the version go out: never a path, a commit, a host or a log line.
  ops/kiln-build-status.py            loop, upload every few seconds
  ops/kiln-build-status.py --print    one status to stdout, nothing uploaded
"""
import glob, json, os, re, subprocess, sys, time, urllib.request

ROOT = '/mnt/Dongus/kiln-wave'
HOST = os.environ.get('KILN_STATUS_HOST', 'loothing-vps')
REMOTE = '/opt/frostdev-downloads/kiln/updates/build/status.json'
FEED = 'https://frostdev.io/kiln/updates/dev/latest.json'
STEP = re.compile(r'^== (.+?) \((\d+)s\)\s*$')

# What a player reads for each stage; the first pattern that matches the log's stage name wins.
LABELS = [
    (r'^agent API index', 'Index the mod API'), (r'^export ', 'Export the source'), (r'^API gate', 'Check the public mod API'),
    (r'^Linux build image', 'Prepare the Linux build image'), (r'^dependencies', 'Fetch dependencies'),
    (r'^the cook tools', 'Build the cook tools'), (r'^kilnctl and kiln', 'Build kilnctl and the kiln tool'),
    (r'^stage/bundle gate', 'Check the server bundle'), (r'^kiln-eml', "Build the EML inspector"),
    (r'^runtime:', 'Build the runtime (native and managed)'), (r'^third-party notices', 'Collect third-party notices'),
    (r'^Authenticode', 'Sign the Windows files'), (r'^runtime bundle', 'Pack the runtime'),
    (r'^launcher: Linux', 'Build the launcher for Linux'), (r'^notices for the AppImage', 'Notices for the AppImage'),
    (r'^SDK packages', 'Pack the SDK'), (r'^launcher: Windows', 'Build the launcher for Windows'),
    (r'^launcher: Nexus Mods build, Linux', 'Build the Nexus launcher for Linux'),
    (r'^launcher: Nexus Mods build, Windows', 'Build the Nexus launcher for Windows'),
    (r'^VS Code extension', 'Build the VS Code extension'), (r'^sample mods', 'Build the sample mods'),
    (r'^assemble ', 'Assemble the release'), (r'^updater signatures', 'Sign the updates'),
    (r'^update manifests', 'Write the update manifests'), (r'^README', 'Write the readme and checksums'),
    (r'^checks', 'Run the release checks'), (r'^API record', 'Record the shipped API'),
    (r'^Nexus Mods \(dry run\)', 'Rehearse the Nexus upload'), (r'^done', 'Done'),
]

def label(name):
    for pat, text in LABELS:
        if re.search(pat, name):
            return text
    # an unknown stage: keep its words, drop anything that could be a path, a hash or a host
    clean = re.sub(r'\s+/\S+|[0-9a-f]{12,}|\S+@\S+', '', name).strip()
    return clean[:60] or 'Build step'

def key(name):
    return label(name)

def steps(path):
    out = []
    try:
        with open(path, errors='replace') as f:
            for line in f:
                m = STEP.match(line)
                if m:
                    out.append((m.group(1), int(m.group(2))))
    except OSError:
        pass
    return out

def runs():
    found = []
    for d in glob.glob(f'{ROOT}/dev*/out/release-dev*/'):
        log = os.path.join(d, 'final.log')
        if not os.path.exists(log):
            log = os.path.join(d, 'work', 'release.log')
        if os.path.exists(log):
            found.append((os.path.getmtime(log), d, log))
    return sorted(found, reverse=True)

def version_of(d):
    for p in sorted(glob.glob(os.path.join(d, 'kiln-*'))):
        m = re.fullmatch(r'kiln-(\d+\.\d+\.\d+[0-9A-Za-z.\-+]*)', os.path.basename(p))
        if m and os.path.isdir(p):
            return m.group(1)
    return None

def reference(all_runs, current):
    """Stage durations of the newest finished run other than the current one."""
    for _, d, log in all_runs:
        if d == current:
            continue
        s = steps(log)
        if s and s[-1][0] == 'done':
            dur = {}
            for (name, at), (_, nxt) in zip(s, s[1:]):
                dur[key(name)] = max(1, nxt - at)
            return [key(n) for n, _ in s], dur, s[-1][1]
    return [], {}, 0

# The feed is read at most once every 10 minutes and the last answer is kept in between. The loop below runs every 5
# seconds; asking the feed each time was about 12 requests a minute, which HQ's active-user count took for launcher
# update checks (stats/kiln-updates.mjs now counts only the launcher's own updater, but the feed is still a public
# address and owes nothing to a status page).
FEED_EVERY = 600
_live = {'at': None, 'version': None}

def live_version(now=None):
    now = time.monotonic() if now is None else now
    if _live['at'] is not None and now - _live['at'] < FEED_EVERY:
        return _live['version']
    _live['at'] = now                    # a failed ask also waits: the next one is ten minutes away
    try:
        with urllib.request.urlopen(urllib.request.Request(FEED, headers={'User-Agent': 'kiln-build-status'}), timeout=8) as r:
            _live['version'] = json.load(r).get('version')
    except Exception:
        pass                             # keep the last answer (None before the first one)
    return _live['version']

def building(version):
    try:
        out = subprocess.run(['pgrep', '-af', 'tools/release/release.sh'], capture_output=True, text=True).stdout
    except OSError:
        return False
    return any(f' {version} ' in line + ' ' for line in out.splitlines())

NEXT_FILE = '/mnt/Dongus/kiln-wave/build-next.json'

def next_up():
    """What is being worked on for the next release: a small hand-kept file, shown on the page while no build runs.
    {"version", "title", "text", "items": [...]}; anything odd in it is dropped, never passed through."""
    try:
        with open(NEXT_FILE, encoding='utf-8') as f:
            d = json.load(f)
    except (OSError, ValueError):
        return None
    if not isinstance(d, dict) or not re.fullmatch(r'[0-9A-Za-z.+-]{1,40}', str(d.get('version', ''))):
        return None
    clean = lambda v, n: re.sub(r'[\x00-\x1f<>]', ' ', str(v))[:n].strip()
    items = [clean(i, 160) for i in d.get('items', []) if isinstance(i, str)][:6]
    return {'version': d['version'], 'title': clean(d.get('title', 'On the anvil'), 60), 'text': clean(d.get('text', ''), 320),
            'items': [i for i in items if i]}

def status(now=None):
    now = now or time.time()
    all_runs = runs()
    if not all_runs:
        return {'state': 'idle', 'updatedAt': int(now), 'next': next_up()}
    mtime, d, log = all_runs[0]
    version = version_of(d)
    s = steps(log)
    order, dur, ref_total = reference(all_runs, d)
    done = bool(s) and s[-1][0] == 'done'
    last_at = s[-1][1] if s else 0
    elapsed = last_at if done else last_at + max(0, int(now - mtime)) if not s else None
    # the log's own clock: the last stage line says how many seconds in it was written
    started = None
    if s:
        try:
            with open(log, errors='replace') as f:
                text = f.read()
            # seconds since the newest stage line = now - file mtime at best; a busy stage keeps writing, so use the
            # run's own start: the log file's birth, else its first stage time
            st = os.stat(log)
            birth = getattr(st, 'st_birthtime', None)
            if not birth:
                r = subprocess.run(['stat', '-c', '%W', log], capture_output=True, text=True).stdout.strip()
                birth = int(r) if r.isdigit() and int(r) > 0 else None
            started = int(birth) if birth else int(mtime - last_at)
        except OSError:
            started = int(mtime - last_at)
    if not done and started:
        elapsed = int(now - started)
    elif done:
        elapsed = last_at
    run = building(version) if version else False
    names = [key(n) for n, _ in s]
    plan = list(names)
    for k in order:                      # stages still to come, in the reference run's order
        if k not in plan and k != 'Done':
            plan.append(k)
    stages = []
    for i, k in enumerate(plan):
        if k == 'Done':
            continue
        if i < len(s) - 1 or (done and i < len(s)):
            secs = s[i + 1][1] - s[i][1] if i + 1 < len(s) else 0
            stages.append({'label': k, 'state': 'done', 'seconds': secs, 'expected': dur.get(k)})
        elif i == len(s) - 1 and not done:
            stages.append({'label': k, 'state': 'active', 'seconds': max(0, (elapsed or 0) - s[i][1]), 'expected': dur.get(k)})
        else:
            stages.append({'label': k, 'state': 'todo', 'expected': dur.get(k)})
    total = sum((x.get('expected') or 60) for x in stages) or 1
    got = 0.0
    for x in stages:
        e = x.get('expected') or 60
        if x['state'] == 'done':
            got += e
        elif x['state'] == 'active':
            got += min(e * 0.97, x['seconds'])
    percent = 100.0 if done else max(0.0, min(99.0, 100.0 * got / total))
    eta = None if done else max(0, int(total - got))
    live = live_version()
    if done and live == version:
        state = 'live'
    elif done:
        state = 'publishing'
    elif run:
        state = 'building'
    elif now - mtime > 180:
        state = 'stopped'               # no process and a silent log: failed or cancelled
    else:
        state = 'building'
    return {
        'version': version, 'state': state, 'percent': round(percent, 1), 'etaSeconds': eta, 'elapsedSeconds': elapsed,
        'startedAt': started, 'updatedAt': int(now), 'liveVersion': live, 'expectedSeconds': ref_total or None, 'stages': stages,
        'next': next_up(),
    }

def upload(doc):
    data = json.dumps(doc, separators=(',', ':'))
    ctl = os.path.join(os.environ.get('XDG_RUNTIME_DIR', '/tmp'), 'kiln-build-status.ssh')
    cmd = ['ssh', '-o', 'BatchMode=yes', '-o', 'ControlMaster=auto', '-o', f'ControlPath={ctl}', '-o', 'ControlPersist=120',
           '-o', 'LogLevel=ERROR', HOST, f'umask 022; mkdir -p {os.path.dirname(REMOTE)} && cat > {REMOTE}.tmp && mv {REMOTE}.tmp {REMOTE}']
    return subprocess.run(cmd, input=data, text=True, capture_output=True, timeout=30).returncode == 0

if __name__ == '__main__':
    if '--print' in sys.argv:
        print(json.dumps(status(), indent=1))
        sys.exit(0)
    last = None
    while True:
        try:
            doc = status()
            # a finished, live release needs no more than one upload a minute
            slow = doc.get('state') in ('live', 'idle', 'stopped')
            if not slow or last is None or time.time() - last > 60:
                if upload(doc):
                    last = time.time()
        except Exception as e:  # never die on a half-written log
            print(f'kiln-build-status: {e}', file=sys.stderr, flush=True)
        time.sleep(5)
