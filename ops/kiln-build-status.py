#!/usr/bin/env python3
"""Publishes the progress of Kiln's current release build for frostdev.io/kiln/build.

Reads the newest release run's log on this PC (the "== stage (Ns)" lines tools/release/release.sh writes; for a build on a
rented machine the copy tools/release/remote-build.sh keeps in work/remote/build.log), compares it with the last finished
run for timing, and writes one small JSON file that the page polls. A release that Kiln's build engine makes (tools/run
pipe run release --for VERSION) has no such log: its plan and journal are read instead (engine_status).
  https://frostdev.io/kiln/updates/build/status.json   (served from /opt/frostdev-downloads/kiln/updates/build/)
Only stage names, times and the version go out: never a path, a commit, a host or a log line.
  ops/kiln-build-status.py            loop, upload every few seconds
  ops/kiln-build-status.py --print    one status to stdout, nothing uploaded
  ops/kiln-build-status.py --run DIR  the same for one run of the engine, whatever it builds (to look at a test release)
"""
import datetime, glob, json, os, re, subprocess, sys, time, urllib.request

ROOT = '/mnt/Dongus/kiln-wave'
HOST = os.environ.get('KILN_STATUS_HOST', 'loothing-vps')
REMOTE = '/opt/frostdev-downloads/kiln/updates/build/status.json'
FEED = 'https://frostdev.io/kiln/updates/dev/latest.json'
# A remote build's log has the machine and its slot before each line: "[hz2:s1] == dependencies (bun, npm) (28s)".
STEP = re.compile(r'^(?:\[\w+:s\d+\] )?== (.+?) \((\d+)s\)\s*$')
REMOTE_START = re.compile(r'^== release\.sh \S+ on \w+ \(log .*\) \((\d{1,2}:\d{2}:\d{2} [AP]M)\)\s*$')
RESUMED = re.compile(r'^(?:\[\w+:s\d+\] )?######## resumed (\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z):')

# What a player reads for each stage; the first pattern that matches the log's stage name wins.
LABELS = [
    (r'^agent API index', 'Index the mod API'), (r'^export ', 'Export the source'), (r'^API gate', 'Check the public mod API'),
    (r'^Linux build image', 'Prepare the Linux build image'), (r'^dependencies', 'Fetch dependencies'),
    (r"^the SDK assemblies' XML docs", "Build the SDK's documentation"),
    (r'^the cook tools', 'Build the cook tools'), (r'^kilnctl and kiln', 'Build kilnctl and the kiln tool'),
    (r'^stage/bundle gate', 'Check the server bundle'), (r'^kiln-eml', "Build the EML inspector"),
    (r'^runtime:', 'Build the runtime (native and managed)'), (r'^third-party notices', 'Collect third-party notices'),
    (r"^Authenticode: Python's", "Sign Python and the installer's parts"),
    (r'^Authenticode', 'Sign the Windows files'), (r'^runtime bundle', 'Pack the runtime'),
    (r'^launcher: Linux, the AppImage', 'Pack the Linux AppImage'),
    (r'^launcher: Linux', 'Build the launcher for Linux'), (r'^notices for the AppImage', 'Notices for the AppImage'),
    (r'^SDK packages', 'Pack the SDK'), (r'^launcher: Windows', 'Build the launcher for Windows'),
    (r'^launcher: Nexus Mods build, Linux', 'Build the Nexus launcher for Linux'),
    (r'^launcher: Nexus Mods build, Windows', 'Build the Nexus launcher for Windows'),
    (r'^VS Code extension', 'Build the VS Code extension'), (r'^Kiln\.LibraryCheck', 'Build the library checker'),
    (r'^sample mods', 'Build the sample mods'),
    (r'^assemble ', 'Assemble the release'), (r'^updater signatures', 'Sign the updates'),
    (r'^update manifests', 'Write the update manifests'), (r'^README', 'Write the readme and checksums'),
    (r'^checks', 'Run the release checks'), (r'^API record', 'Record the shipped API'),
    (r'^Nexus Mods \(dry run\)', 'Rehearse the Nexus upload'), (r'^done', 'Done'),
]

REUSED_LABELS = {
    'api-index': 'Index the mod API',
    'preflight-docs': 'Check the SDK documentation',
    'export': 'Export the source',
    'cook-tools': 'Build the cook tools',
    'cli': 'Build kilnctl and the kiln tool',
    'eml-inspect': 'Build the EML inspector',
    'runtime': 'Build the runtime (native and managed)',
    'launcher-linux': 'Build the launcher for Linux',
    'launcher-linux-final': 'Pack the Linux AppImage',
    'sdk': 'Pack the SDK',
    'launcher-windows': 'Build the launcher for Windows',
    'samples': 'Build the sample mods',
    'folder': 'Assemble the release',
    'checks': 'Run the release checks',
}

def label(name):
    if ': reused' in name:
        stage = name.split(':', 1)[0].strip()
        if stage in REUSED_LABELS:
            return REUSED_LABELS[stage]
    for pat, text in LABELS:
        if re.search(pat, name):
            return text
    # Keep unknown log text entirely local. These are fixed, public labels.
    for prefix, title in [('preflight', 'Check build prerequisites'), ('doc gate:', 'Check the SDK documentation'),
                          ('the pinned Python', 'Prepare Python for the Windows launcher'),
                          ('native DLLs:', 'Build the Windows libraries'), ('resume plan', 'Check reusable build steps')]:
        if name.startswith(prefix):
            return title
    return 'Build step'

def key(name):
    return label(name)

def parse_iso_utc(text):
    try:
        return int(datetime.datetime.strptime(text, '%Y-%m-%dT%H:%M:%SZ').replace(tzinfo=datetime.timezone.utc).timestamp())
    except ValueError:
        return None

def parse_segments(path):
    """Read a release log split at '######## resumed <ISO>:' boundaries.
    Steps that ran side by side are written one after the other, so each segment's steps are put in the order they began."""
    segments = [{'started_utc': None, 'steps': []}]
    try:
        with open(path, errors='replace') as f:
            for line in f:
                rm = RESUMED.match(line)
                if rm:
                    segments.append({'started_utc': parse_iso_utc(rm.group(1)), 'steps': []})
                    continue
                m = STEP.match(line)
                if m:
                    segments[-1]['steps'].append((m.group(1), int(m.group(2))))
    except OSError:
        return []
    for seg in segments:
        seg['steps'].sort(key=lambda step: step[1])
    return [seg for seg in segments if seg['steps'] or seg['started_utc'] is not None]

def steps(path):
    segs = parse_segments(path)
    if not segs:
        return []
    if len(segs) == 1:
        return segs[0]['steps']
    # Flatten completed stages across resumed segments for callers expecting [(name, at)].
    out = []
    seen = set()
    offset = 0
    for idx, seg in enumerate(segs):
        st = seg['steps']
        if not st:
            continue
        is_last = idx == len(segs) - 1
        end = len(st) if is_last else max(0, len(st) - 1)
        for i in range(end):
            name, at = st[i]
            k = key(name)
            if idx > 0 and (': reused' in name or name.startswith('resume plan') or (k in seen and k != 'Done')):
                continue
            out.append((name, offset + at))
            seen.add(k)
        if not is_last:
            offset += max(0, st[-1][1] - st[0][1])
    return out

def remote_log(d):
    return os.path.join(d, 'work', 'remote', 'build.log')

def _remote_is_newest(d, work_log):
    """True while a rented machine builds: release.log comes to this PC only at the end (or is an earlier attempt's)."""
    try:
        there = os.path.getmtime(remote_log(d))
    except OSError:
        return False
    try:
        return os.path.getmtime(work_log) < there - 120
    except OSError:
        return True

def _log_mtime(d):
    times = []
    for p in (os.path.join(d, 'final.log'), os.path.join(d, 'work', 'release.log'), remote_log(d)):
        try:
            times.append(os.path.getmtime(p))
        except OSError:
            pass
    stamps_dir = os.path.join(d, 'work', 'stamps')
    try:
        for entry in os.scandir(stamps_dir):
            try:
                times.append(entry.stat().st_mtime)
            except OSError:
                pass
    except OSError:
        pass
    return max(times) if times else None

def runs():
    found = []
    for d in glob.glob(f'{ROOT}/dev*/out/release-dev*/'):
        work_log = os.path.join(d, 'work', 'release.log')
        final_log = os.path.join(d, 'final.log')
        # Prefer work/release.log while work/ exists: release.sh writes every step and
        # appends across --resume there, whereas run.sh may overwrite final.log.
        log = None
        # build.log alone is a preflight's: only a build has a final.log
        if os.path.exists(final_log) and _remote_is_newest(d, work_log):
            log = remote_log(d)
        elif os.path.exists(work_log) and (not os.path.exists(final_log) or steps(work_log)):
            log = work_log
        elif os.path.exists(final_log):
            log = final_log
        elif os.path.exists(work_log):
            log = work_log
        if log:
            mt = _log_mtime(d)
            if mt is not None:
                found.append((mt, d, log))
    return sorted(found, reverse=True)

DEV_VERSION = re.compile(r'[0-9]+\.[0-9]+\.[0-9]+-dev\.([0-9]+(?:\.[0-9]+)*)')
HOLD_DIR = os.path.expanduser('~/.config/kiln-build-status')

def release_id(d):
    match = re.fullmatch(r'release-dev([0-9]+)', os.path.basename(os.path.normpath(d)))
    return match[1] if match else None

def version_of(d):
    ident = release_id(d)
    for p in sorted(glob.glob(os.path.join(d, 'kiln-*'))):
        v = os.path.basename(p)[5:]
        m = DEV_VERSION.fullmatch(v)
        if m and os.path.isdir(p) and (not ident or m[1].replace('.', '') == ident):
            return v
    # The output folder does not exist yet during the early stages.
    wave = os.path.basename(os.path.dirname(os.path.dirname(os.path.normpath(d))))[3:]
    if wave.isdigit() and ident and ident.startswith(wave):
        suffix = ident[len(wave):]
        return '0.2.0-dev.' + wave + ('.' + suffix if suffix else '')
    return None

def reference(all_runs, current):
    """Stage durations of the newest finished run other than the current one: (order, seconds by stage, their sum).
    A stage lasts until the next one begins. Of several attempts the longest counts: a resumed one reuses what it can."""
    for _, d, log in all_runs:
        if d == current:
            continue
        segs = parse_segments(log)
        if not segs or not segs[-1]['steps'] or segs[-1]['steps'][-1][0] != 'done':
            continue
        order, dur = [], {}
        for seg in segs:
            for (name, at), (_, nxt) in zip(seg['steps'], seg['steps'][1:]):
                if ': reused' in name or name.startswith('resume plan'):
                    continue
                k = key(name)
                if k not in dur:
                    order.append(k)
                dur[k] = max(dur.get(k, 1), nxt - at)
        return order, dur, sum(dur.values())
    return [], {}, 0

# The feed is read at most once every 10 minutes and the last answer is kept in between. The loop below runs every 5
# seconds; asking the feed each time was about 12 requests a minute, which HQ's active-user count took for launcher
# update checks (stats/kiln-updates.mjs now counts only the launcher's own updater, but the feed is still a public
# address and owes nothing to a status page). During the brief publishing window after a build finishes, check every 30s
# so the page flips to Live promptly.
FEED_EVERY = 600
FEED_EVERY_PUBLISHING = 30
_live = {'at': None, 'version': None}

def live_version(now=None, interval=FEED_EVERY):
    now = time.monotonic() if now is None else now
    if _live['at'] is not None and now - _live['at'] < interval:
        return _live['version']
    _live['at'] = now                    # a failed ask also waits
    try:
        with urllib.request.urlopen(urllib.request.Request(FEED, headers={'User-Agent': 'kiln-build-status'}), timeout=8) as r:
            _live['version'] = json.load(r).get('version')
    except Exception:
        pass                             # keep the last answer (None before the first one)
    return _live['version']

def active_releases():
    # Ask the user manager about running release units.
    try:
        result = subprocess.run(['systemctl', '--user', 'list-units', '--no-legend', '--plain',
                                 '--no-pager', '--state=running', 'kiln-release-*.service'],
                                capture_output=True, text=True, timeout=5, check=True)
    except (OSError, subprocess.SubprocessError):
        return set()
    return set(re.findall(r'^\s*kiln-release-([0-9]+)\.service\s', result.stdout, re.M))

def _read_flock_inodes():
    """Read-only snapshot of active kernel FLOCK dev:inode keys from /proc/locks (never acquires any lock)."""
    inodes = set()
    try:
        with open('/proc/locks', encoding='utf-8', errors='replace') as f:
            for line in f:
                parts = line.split()
                if len(parts) >= 6 and parts[1] == 'FLOCK':
                    inodes.add(parts[5])
    except OSError:
        pass
    return inodes

def _lock_active(d, flock_inodes):
    """True when release.sh (not --preflight-only) currently holds work/.release.lock."""
    lock_path = os.path.join(d, 'work', '.release.lock')
    try:
        st = os.stat(lock_path)
    except OSError:
        return False
    inode_key = f'{os.major(st.st_dev):02x}:{os.minor(st.st_dev):02x}:{st.st_ino}'
    if inode_key not in flock_inodes:
        return False
    try:
        with open(lock_path, encoding='utf-8', errors='replace') as f:
            info = f.readline(512)
        if 'preflight only' in info:
            return False
    except OSError:
        pass
    return True

def _is_build_script(arg):
    return re.fullmatch(r'(?:.*/)?tools/release/(?:release|remote-build)\.sh', arg) is not None

def _proc_release_cmdlines():
    """Pure-Python scan of this user's /proc/<pid>/cmdline for running release.sh, remote-build.sh or run.sh builds."""
    uid = os.getuid()
    found = []
    try:
        entries = os.scandir('/proc')
    except OSError:
        return found
    for entry in entries:
        if not entry.name.isdigit():
            continue
        try:
            if entry.stat().st_uid != uid:
                continue
            with open(os.path.join(entry.path, 'cmdline'), 'rb') as f:
                raw = f.read(8192)
        except OSError:
            continue
        if not raw:
            continue
        args = [a.decode('utf-8', 'replace') for a in raw.split(b'\0') if a]
        if not args or '--preflight-only' in args:
            continue
        is_release = any(_is_build_script(a) for a in args)
        is_run_sh = any('/release-dev' in a and a.endswith('/run.sh') for a in args)
        if not (is_release or is_run_sh):
            continue
        if is_run_sh and not is_release:
            try:
                with open(os.path.join(entry.path, 'environ'), 'rb') as f:
                    env = f.read(65536)
                if b'\0PREFLIGHT=1\0' in b'\0' + env + b'\0':
                    continue
            except OSError:
                pass
        found.append(args)
    return found

def _proc_active(d, version, cmdlines):
    norm_d = os.path.normpath(d)
    run_sh = os.path.join(norm_d, 'run.sh')
    prefix = norm_d + os.sep
    for args in cmdlines:
        if run_sh in args:
            return True
        if any(_is_build_script(a) for a in args):
            if (version and version in args) or any(a == norm_d or a.startswith(prefix) for a in args):
                return True
    return False

def is_run_active(d, version, active_units, flock_inodes, cmdlines):
    ident = release_id(d)
    if ident and ident in active_units:
        return True
    if _lock_active(d, flock_inodes):
        return True
    return _proc_active(d, version, cmdlines)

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

def _file_birth(path, fallback):
    try:
        st = os.stat(path)
        birth = getattr(st, 'st_birthtime', None)
        if not birth:
            r = subprocess.run(['stat', '-c', '%W', path], capture_output=True, text=True, timeout=5).stdout.strip()
            birth = int(r) if r.isdigit() and int(r) > 0 else None
        return int(birth) if birth else int(fallback)
    except (OSError, subprocess.SubprocessError):
        return int(fallback)

_seen = {}   # a remote build's log -> (its newest step, when the build began as that step's arrival tells)

def _remote_started(d, log, last_step, now, mtime):
    """When the build on the rented machine began. Its log is opened anew by every run, so the file's age says nothing.
    A step that arrives while this script looks on tells it to a few seconds; until then the line that remote-build.sh
    writes when it hands the work over (a build that waits for the machine begins later than that)."""
    before = _seen.get(log)
    if before and before[0] != last_step and now - mtime < 30:
        _seen[log] = (last_step, int(now - last_step[1]))
    elif not before:
        _seen[log] = (last_step, None)
    if _seen[log][1] is not None:
        return _seen[log][1]
    began = None
    try:
        with open(os.path.join(d, 'final.log'), errors='replace') as f:
            for line in f:
                m = REMOTE_START.match(line)
                began = m[1] if m else began
    except OSError:
        pass
    newest = int(mtime - last_step[1])       # it began before its newest step was written
    if not began:
        return newest
    clock = datetime.datetime.strptime(began, '%I:%M:%S %p').time()
    at = datetime.datetime.combine(datetime.datetime.fromtimestamp(newest).date(), clock).timestamp()
    if at > newest + 60:                      # begun before midnight
        at -= 86400
    return int(min(at, newest))

def _build_stages(segs, log, mtime, effective_now, order, dur, d=None):
    """Build (stages, done, elapsed, started) cleanly across single-run and resumed logs."""
    if not segs:
        # nothing written yet: what is still to come, from the last release
        return [{'label': k, 'state': 'todo', 'expected': dur.get(k)} for k in order if k != 'Done'], False, None, None
    last_seg = segs[-1]
    last_steps = last_seg['steps']
    done = bool(last_steps) and last_steps[-1][0] == 'done'

    if len(segs) == 1:
        s = last_steps
        last_at = s[-1][1] if s else 0
        if s and d and log == remote_log(d):
            started = _remote_started(d, log, s[-1], effective_now, mtime)
        else:
            started = _file_birth(log, mtime - last_at) if s else None
        if done:
            elapsed = last_at
        elif started is not None:
            elapsed = max(last_at, int(effective_now - started))
        else:
            elapsed = last_at + max(0, int(effective_now - mtime))
        names = [key(n) for n, _ in s]
        plan = list(names)
        for k in order:
            if k not in plan and k != 'Done':
                plan.append(k)
        stages = []
        for i, k in enumerate(plan):
            if k == 'Done':
                continue
            if i < len(s) - 1 or (done and i < len(s)):
                secs = max(0, s[i + 1][1] - s[i][1]) if i + 1 < len(s) else 0
                stages.append({'label': k, 'state': 'done', 'seconds': secs, 'expected': dur.get(k)})
            elif i == len(s) - 1 and not done:
                stages.append({'label': k, 'state': 'active', 'seconds': max(0, (elapsed or 0) - s[i][1]), 'expected': dur.get(k)})
            else:
                stages.append({'label': k, 'state': 'todo', 'expected': dur.get(k)})
        return stages, done, elapsed, started

    # Multi-segment (--resume) log: preserve completed stages from earlier attempts and
    # run the current segment against its own resumed timestamp without duplicating reused stages.
    started = _file_birth(log, mtime)
    stages = []
    stage_index = {}
    prior_elapsed = 0
    for seg in segs[:-1]:
        st = seg['steps']
        if not st:
            continue
        for i in range(len(st) - 1):
            name, at = st[i]
            k = key(name)
            if k == 'Done' or ': reused' in name or name.startswith('resume plan'):
                continue
            secs = max(0, st[i + 1][1] - at)
            entry = {'label': k, 'state': 'done', 'seconds': secs, 'expected': dur.get(k)}
            if k in stage_index:
                stages[stage_index[k]] = entry
            else:
                stage_index[k] = len(stages)
                stages.append(entry)
        prior_elapsed += max(0, st[-1][1] - st[0][1])

    curr_started = last_seg['started_utc'] or int(mtime - (last_steps[-1][1] if last_steps else 0))
    curr_last_at = last_steps[-1][1] if last_steps else 0
    curr_elapsed = curr_last_at if done else max(curr_last_at, int(effective_now - curr_started))
    elapsed = prior_elapsed + curr_elapsed

    # Apply non-reused stages executed in the current resumed segment.
    preflight_labels = {
        'Check build prerequisites', 'Check the public mod API',
        'Index the mod API', 'Check the SDK documentation',
    }
    added_active = False
    for i, (name, at) in enumerate(last_steps):
        k = key(name)
        if k == 'Done':
            continue
        is_final = i == len(last_steps) - 1
        is_reused = ': reused' in name or name.startswith('resume plan')
        if is_reused:
            continue
        if k in preflight_labels and k in stage_index and not is_final:
            continue
        if not is_final or done:
            secs = max(0, last_steps[i + 1][1] - at) if i + 1 < len(last_steps) else 0
            entry = {'label': k, 'state': 'done', 'seconds': secs, 'expected': dur.get(k)}
            if k in stage_index:
                stages[stage_index[k]] = entry
            else:
                stage_index[k] = len(stages)
                stages.append(entry)
        else:
            if k in preflight_labels and k in stage_index:
                # Still in early preflight of resume; fall through to the resume-active indicator below.
                continue
            entry = {'label': k, 'state': 'active', 'seconds': max(0, curr_elapsed - at), 'expected': dur.get(k)}
            if k in stage_index:
                idx = stage_index[k]
                stages[idx] = entry
                for j in range(idx + 1, len(stages)):
                    stages[j] = {'label': stages[j]['label'], 'state': 'todo', 'expected': stages[j].get('expected')}
            else:
                stage_index[k] = len(stages)
                stages.append(entry)
            added_active = True

    if not done and not added_active:
        # Early seconds of --resume while still checking preflight / reused stages.
        active_at = last_steps[-1][1] if last_steps else 0
        stages.append({'label': 'Check reusable build steps', 'state': 'active',
                       'seconds': max(0, curr_elapsed - active_at), 'expected': 10})

    have = {x['label'] for x in stages}
    for k in order:
        if k not in have and k != 'Done':
            stages.append({'label': k, 'state': 'todo', 'expected': dur.get(k)})
            have.add(k)
    return stages, done, elapsed, started

# ---- a release made by the build engine -------------------------------------------------------------------------------
PIPE_RUNS = os.environ.get('KILN_STATUS_PIPE', f'{ROOT}/tools/.run/pipe/runs')
VERSION = re.compile(r'[0-9]+\.[0-9]+\.[0-9]+(?:-[a-z]+\.[0-9]+(?:\.[0-9]+)*)?')
ENGINE_SILENT = 300      # no end and no news for so long: the machine is gone
# The engine's steps, about 190 of them, as the few stages a player reads. Many run side by side, so several stages can
# be active at once. A step's name goes no further than this function.
ENGINE_STAGES = ['Fetch sources and tools', 'Build the programs and the runtime', 'Sign the files',
                 'Pack the installers and packages', 'Run the release checks', 'Test it on real game servers',
                 'Put the release together']

def engine_stage(step, kind):
    if kind == 'fetch':
        return 0
    if kind == 'lab' or (step.startswith('gate-') and kind in ('pack', 'build')):
        return 5
    if kind == 'effect':
        return 2 if step.startswith('sign-') else 6
    return {'build': 1, 'pack': 3, 'check': 4}.get(kind, 6)

def _json(path):
    try:
        with open(path, encoding='utf-8') as f:
            d = json.load(f)
        return d if isinstance(d, dict) else {}
    except (OSError, ValueError):
        return {}

def _num(v, fallback=None):
    return v if isinstance(v, (int, float)) and not isinstance(v, bool) and 0 <= v < 1e11 else fallback

def _when(text):
    try:
        return datetime.datetime.fromisoformat(str(text)).timestamp()
    except ValueError:
        return None

def _busy(spans):
    """Seconds in which at least one of the steps ran."""
    total, upto = 0.0, float('-inf')
    for a, b in sorted(spans):
        total += max(0.0, b - max(a, upto))
        upto = max(upto, b)
    return int(total)

def engine_run():
    """The folder of the newest run that builds a real release: its request names the version (--for). A test release, one
    built ahead or the proof from nothing is nobody's release."""
    try:
        dirs = sorted((e for e in os.scandir(PIPE_RUNS) if e.name.startswith('release-') and e.is_dir()),
                      key=lambda e: e.stat().st_mtime, reverse=True)
    except OSError:
        return None
    best = None
    for e in dirs[:40]:
        r = _json(os.path.join(e.path, 'request.json'))
        version = r.get('version')
        if r.get('target') == 'release' and isinstance(version, str) and VERSION.fullmatch(version) and not r.get('cold') and not r.get('ahead'):
            began = _num(r.get('t'), 0)
            if best is None or began > best[0]:
                best = (began, e.path, version)
    return best

def engine_status(d, version, began, now, live):
    """One status from a run's plan.json (the steps and what each costs), journal.jsonl (what happened) and state.json."""
    plan, state = _json(os.path.join(d, 'plan.json')), _json(os.path.join(d, 'state.json'))
    if not (isinstance(version, str) and VERSION.fullmatch(version)):
        version = None
    began = _when(plan.get('began')) or began or now
    weight, group = {}, {}
    for s in plan.get('steps') or []:
        if isinstance(s, dict) and isinstance(s.get('step'), str):
            weight[s['step']] = max(1.0, _num(s.get('est_s'), 1.0))
            group[s['step']] = engine_stage(s['step'], s.get('kind'))
    start, end, news = {}, {}, began
    try:
        with open(os.path.join(d, 'journal.jsonl'), errors='replace') as f:
            for text in f:
                try:
                    e = json.loads(text)
                    at, ev, step = _when(e['t']), e.get('ev'), e.get('step')
                except (ValueError, KeyError, TypeError, AttributeError):
                    continue                 # the last line may be half written
                if at is None:
                    continue
                news = max(news, at)
                at = max(at, began)          # a run that goes on: what an earlier start did takes no time in this one
                if step not in weight:
                    continue
                if ev == 'start':
                    start.setdefault(step, at)
                    end.pop(step, None)
                elif ev == 'again':
                    end.pop(step, None)
                elif ev in ('end', 'skip'):
                    start.setdefault(step, at)
                    end[step] = at
        news = max(news, os.path.getmtime(os.path.join(d, 'journal.jsonl')))
    except OSError:
        pass

    finished = _num(state.get('finished'))
    built = finished is not None and state.get('exit') == 0
    if built:
        what = 'live' if live == version else 'publishing'
    elif finished is not None or now - news > ENGINE_SILENT:
        what = 'stopped'
    else:
        what = 'building'
    at = finished if finished is not None else news if what == 'stopped' else now
    elapsed = max(0, int(at - began))

    total = sum(weight.values()) or 1.0
    done = sum(w for s, w in weight.items() if s in end)
    done += sum(min(0.9 * weight[s], max(0.0, at - t)) for s, t in start.items() if s not in end)
    share = min(1.0, done / total)
    forecast = _num(plan.get('forecast_s')) or 0
    left = None
    if what == 'building' and forecast:
        # the forecast knows a quiet machine: once a fifth is done, the run's own pace counts when it is slower
        pace = max(1.0, elapsed / (share * forecast)) if share > 0.2 else 1.0
        left = int((1 - share) * forecast * pace)

    stages = []
    for i, name in enumerate(ENGINE_STAGES):
        mine = [s for s in weight if group[s] == i]
        if not mine:
            continue
        over = sum(s in end for s in mine)
        began_at = [start[s] for s in mine if s in start]
        if built or over == len(mine):
            stage = {'label': name, 'state': 'done', 'seconds': _busy([(start[s], end[s]) for s in mine if s in start and s in end])}
        elif began_at:
            stage = {'label': f'{name} · {over} of {len(mine)}', 'state': 'active',
                     'seconds': _busy([(start[s], end.get(s, at)) for s in mine if s in start])}
        else:
            stage = {'label': name, 'state': 'todo'}
        stages.append({**stage, 'expected': None})      # steps side by side: a time of its own would say nothing
    return {
        'version': version, 'state': what, 'percent': 100.0 if built else round(min(99.0, 100.0 * share), 1),
        'etaSeconds': left, 'elapsedSeconds': elapsed, 'startedAt': int(began), 'updatedAt': int(now), 'liveVersion': live,
        'expectedSeconds': int(forecast) or None, 'stages': stages, 'next': next_up(),
    }

def _public_live(version, finished):
    live = live_version(interval=FEED_EVERY_PUBLISHING if finished and _live['version'] != version else FEED_EVERY)
    return live if isinstance(live, str) and VERSION.fullmatch(live) else None

def status(now=None):
    now = now or time.time()
    engine = engine_run()
    if engine:
        began, d, version = engine
        finished = _num(_json(os.path.join(d, 'state.json')).get('finished'))
        try:
            last = finished or os.path.getmtime(os.path.join(d, 'journal.jsonl'))
        except OSError:
            last = began
        older = runs()
        held = finished and os.path.isfile(os.path.join(HOLD_DIR, 'hold-' + version))
        # the engine's run counts unless something was built the old way after it
        if not held and not (older and older[0][0] > last):
            return engine_status(d, version, began, now, _public_live(version, finished is not None))
    return log_status(now)

def log_status(now):
    """The status of a release that tools/release/release.sh builds."""
    all_runs = runs()
    if not all_runs:
        return {'state': 'idle', 'updatedAt': int(now), 'next': next_up()}
    active_units = active_releases()
    flock_inodes = _read_flock_inodes()
    cmdlines = _proc_release_cmdlines()
    selected = next(
        (row for row in all_runs if is_run_active(row[1], version_of(row[1]), active_units, flock_inodes, cmdlines)),
        all_runs[0],
    )
    mtime, d, log = selected
    version = version_of(d)
    run = is_run_active(d, version, active_units, flock_inodes, cmdlines)
    segs = parse_segments(log)
    last_steps = segs[-1]['steps'] if segs else []
    done = bool(last_steps) and last_steps[-1][0] == 'done'
    order, dur, ref_total = reference(all_runs, d)

    live_interval = FEED_EVERY_PUBLISHING if (done and version and _live['version'] != version) else FEED_EVERY
    live = live_version(interval=live_interval)
    if not isinstance(live, str) or not DEV_VERSION.fullmatch(live):
        live = None
    held = bool(done and version and live != version and os.path.isfile(os.path.join(HOLD_DIR, 'hold-' + version)))
    if done and version and live == version:
        state = 'live'
    elif held:
        state = 'idle'
    elif done:
        state = 'publishing'
    elif run or now - mtime <= 180:
        state = 'building'
    else:
        state = 'stopped'               # no process, no lock, and a silent log: failed or cancelled

    # Freeze elapsed and active stage time when stopped instead of ticking up forever.
    effective_now = min(now, mtime) if state == 'stopped' else now
    stages, done, elapsed, started = _build_stages(segs, log, mtime, effective_now, order, dur, d)

    if held:
        message = 'Publication paused'
        if live:
            message += ' · ' + live.split('-dev.')[-1] + ' remains available'
        stages.append({'label': message, 'state': 'done', 'seconds': 0, 'expected': None})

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

    return {
        'version': version, 'state': state, 'percent': round(percent, 1), 'etaSeconds': eta, 'elapsedSeconds': elapsed,
        'startedAt': started, 'updatedAt': int(now), 'liveVersion': live, 'expectedSeconds': ref_total or None, 'stages': stages,
        'next': None if held else next_up(),
    }

def upload(doc):
    data = json.dumps(doc, separators=(',', ':'))
    if HOST == 'local':      # it runs on the web server itself
        with open(REMOTE + '.tmp', 'w', encoding='utf-8') as f:
            f.write(data)
        os.chmod(REMOTE + '.tmp', 0o644)
        os.replace(REMOTE + '.tmp', REMOTE)
        return True
    ctl = os.path.join(os.environ.get('XDG_RUNTIME_DIR', '/tmp'), 'kiln-build-status.ssh')
    cmd = ['ssh', '-o', 'BatchMode=yes', '-o', 'ControlMaster=auto', '-o', f'ControlPath={ctl}', '-o', 'ControlPersist=120',
           '-o', 'LogLevel=ERROR', HOST, f'umask 022; mkdir -p {os.path.dirname(REMOTE)} && cat > {REMOTE}.tmp && mv {REMOTE}.tmp {REMOTE}']
    return subprocess.run(cmd, input=data, text=True, capture_output=True, timeout=30).returncode == 0

if __name__ == '__main__':
    if '--run' in sys.argv:
        folder = sys.argv[sys.argv.index('--run') + 1]
        print(json.dumps(engine_status(folder, _json(os.path.join(folder, 'plan.json')).get('version'), None, time.time(), None), indent=1))
        sys.exit(0)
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
