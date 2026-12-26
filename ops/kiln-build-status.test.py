"""python3 -I ops/kiln-build-status.test.py: the build page's reading of the build engine's runs."""
import datetime, importlib.util, json, os, pathlib, tempfile, unittest

spec = importlib.util.spec_from_file_location('kbs', pathlib.Path(__file__).with_name('kiln-build-status.py'))
kbs = importlib.util.module_from_spec(spec)
spec.loader.exec_module(kbs)
T = 1_800_000_000
V = '0.2.0-dev.33.99'
STEPS = [('fetch-a', 'fetch', 0), ('native', 'build', 100), ('sign-runtime', 'effect', 10), ('runtime-zip', 'pack', 40),
         ('check-sums', 'check', 30), ('gate-kiln', 'pack', 5), ('gate-lab/labs/x/scenario.toml', 'lab', 15), ('deliver', 'effect', 0)]

def iso(t):
    return datetime.datetime.fromtimestamp(t, datetime.timezone.utc).isoformat().replace('+00:00', 'Z')

class Engine(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        for name, value in [('PIPE_RUNS', self.tmp.name), ('next_up', lambda: None), ('runs', lambda: []),
                            ('live_version', lambda interval=0: '0.2.0-dev.33.98'), ('log_status', kbs.log_status)]:
            self.addCleanup(setattr, kbs, name, getattr(kbs, name))
            setattr(kbs, name, value)

    def run_dir(self, name='release-0123abcd-1', target='release', events=(), state=None, t=T, version=V, **request):
        d = os.path.join(self.tmp.name, name)
        os.makedirs(d)
        files = {'request.json': {'target': target, 't': t, **({'version': version} if version is not None else {}), **request}, 'state.json': state or {'home': 'hz9'},
                 'plan.json': {'version': V, 'began': iso(t), 'forecast_s': 1000,
                               'steps': [{'step': s, 'kind': k, 'est_s': e, 'why': 'SECRET why'} for s, k, e in STEPS]}}
        for n, doc in files.items():
            with open(os.path.join(d, n), 'w') as f:
                json.dump(doc, f)
        with open(os.path.join(d, 'journal.jsonl'), 'w') as f:
            for at, ev, step in events:
                f.write(json.dumps({'t': iso(t + at), 'ev': ev, 'step': step, 'message': 'SECRET', 'machine': 'SECRET'}) + '\n')
            f.write('{"t": "20')                    # a line that is still being written
        os.utime(os.path.join(d, 'journal.jsonl'), (t, t))
        return d

    def stages(self, doc):
        return {s['label'].split(' · ')[0]: s['state'] for s in doc['stages']}

    def test_running(self):
        self.run_dir(events=[(0, 'end', 'fetch-a'), (0, 'start', 'native'), (100, 'end', 'native'), (100, 'start', 'runtime-zip'),
                             (110, 'start', 'check-sums')])
        doc = kbs.status(T + 120)
        self.assertEqual((doc['version'], doc['state'], doc['elapsedSeconds'], doc['startedAt']), (V, 'building', 120, T))
        self.assertTrue(50 < doc['percent'] < 75, doc['percent'])
        self.assertGreater(doc['etaSeconds'], 0)
        self.assertEqual(self.stages(doc), {
            'Fetch sources and tools': 'done', 'Build the programs and the runtime': 'done', 'Sign the files': 'todo',
            'Pack the installers and packages': 'active', 'Run the release checks': 'active', 'Test it on real game servers': 'todo',
            'Put the release together': 'todo'})
        self.assertNotIn('SECRET', json.dumps(doc))
        for step, _, _ in STEPS:
            self.assertNotIn(step, json.dumps(doc))

    def test_a_repeated_step_runs_again(self):
        self.run_dir(events=[(0, 'start', 'native'), (50, 'end', 'native'), (50, 'again', 'native'), (51, 'start', 'native')])
        self.assertEqual(self.stages(kbs.status(T + 60))['Build the programs and the runtime'], 'active')

    def test_ends(self):
        done = [(i, 'end', s) for i, (s, _, _) in enumerate(STEPS)]
        self.run_dir('release-0123abcd-1', events=done, state={'finished': T + 900, 'exit': 0})
        doc = kbs.status(T + 5000)
        self.assertEqual((doc['state'], doc['percent'], doc['elapsedSeconds'], doc['etaSeconds']), ('publishing', 100.0, 900, None))
        kbs.live_version = lambda interval=0: V
        self.assertEqual(kbs.status(T + 5000)['state'], 'live')
        self.run_dir('release-0123abcd-2', events=done[:3], state={'finished': T + 9900, 'exit': 1}, t=T + 9000)
        doc = kbs.status(T + 20000)
        self.assertEqual((doc['state'], doc['elapsedSeconds']), ('stopped', 900))

    def test_a_lost_machine(self):
        self.run_dir(events=[(0, 'start', 'native'), (60, 'end', 'native')])
        self.assertEqual(kbs.status(T + 200)['state'], 'building')
        doc = kbs.status(T + 60 + kbs.ENGINE_SILENT + 5)
        self.assertEqual((doc['state'], doc['elapsedSeconds']), ('stopped', 60))

    def test_only_a_real_release_counts(self):
        self.run_dir('release-0123abcd-1', version=None)
        self.run_dir('release-0123abcd-2', cold=True)
        self.run_dir('release-0123abcd-3', ahead=True)
        self.run_dir('release-0123abcd-4', version='../../x')
        self.run_dir('release-0123abcd-6', target='release-gate')
        self.run_dir('release-0123abcd-7', version=33)
        self.assertIsNone(kbs.engine_run())
        self.assertEqual(kbs.status(T)['state'], 'idle')
        self.run_dir('release-0123abcd-5', t=T + 1)
        self.assertEqual(kbs.engine_run()[2], V)

    def test_an_old_way_build_after_it_wins(self):
        self.run_dir(events=[(0, 'start', 'native')], state={'finished': T + 100, 'exit': 1})
        kbs.runs = lambda: [(T + 50, '/x/release-dev3399/', '/x/log')]
        self.assertEqual(kbs.status(T + 200)['state'], 'stopped')
        kbs.log_status = lambda now: {'state': 'the log'}
        kbs.runs = lambda: [(T + 150, '/x/release-dev3399/', '/x/log')]
        self.assertEqual(kbs.status(T + 200)['state'], 'the log')

    def test_no_plan_yet(self):
        d = self.run_dir()
        os.remove(os.path.join(d, 'plan.json'))
        doc = kbs.status(T + 5)
        self.assertEqual((doc['state'], doc['version'], doc['stages'], doc['percent']), ('building', V, [], 0.0))

if __name__ == '__main__':
    unittest.main()
