"""Seeded Local data must keep its rows while obtaining complete planner statistics."""
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'scripts/concurrency'))
import linux_bootstrap_backend as B
import linux_bootstrap_contracts as C
import linux_suite_support as S

COUNTS = {'courses': 1, 'chapters': 6, 'sections': 21, 'subtopics': 21,
          'assessment_banks': 24, 'questions': 259, 'review_cards': 9}


class Ports:
    def __init__(self, mutation=None):
        self.calls = []
        self.before = {'canonicalSha256': 'a' * 64, 'counts': dict(COUNTS)}
        self.after = {**self.before, 'estimatedRows': dict(COUNTS)}
        if mutation:
            mutation(self.after)

    def run(self, argv, **options):
        self.calls.append((argv, options))
        assert argv[:4] == [*B.DOCKER, 'exec']
        assert 'd' * 64 in argv and options['env'] == {'PGPASSWORD': 'synthetic'}
        query = options['data'].decode()
        assert 'begin;' in query and "statement_timeout='10s'" in query
        assert query.endswith('commit;') and 'vacuum' not in query.lower()
        assert 'ANALYZE ' + ','.join('public.' + name for name in COUNTS) + ';' in query
        return ('\n'.join(json.dumps(x) for x in [self.before, self.after]) + '\n').encode()


class ContentStatisticsTests(unittest.TestCase):
    def test_failed_statistics_never_reaches_ready_and_diagnostic_survives(self):
        from test_linux_local_bootstrap import Fixture
        with tempfile.TemporaryDirectory() as directory:
            fixture = Fixture(Path(directory).resolve())
            with patch.object(B, 'analyze_content', side_effect=C.BootstrapError('BOOTSTRAP_CONTENT_STATISTICS_INVALID')):
                result = fixture.execute()
            self.assertEqual(result['result'], 'FAILED')
            self.assertEqual(result['stage'], 'content-statistics')
            self.assertIsNotNone(S.safe_bootstrap_outcome(result))
            self.assertFalse((fixture.runtime / 'bootstrap-result.json').exists())

    def invoke(self, ports, directory):
        return B.analyze_content(ports, {'id': 'd' * 64},
            {'DB_URL': 'postgresql://postgres:synthetic@127.0.0.1:58322/postgres'}, Path(directory).resolve())

    def test_seed_rows_unchanged_and_every_small_table_analyzed(self):
        with tempfile.TemporaryDirectory() as directory:
            ports = Ports()
            self.invoke(ports, directory)
            proof = json.loads((Path(directory) / 'content-statistics-proof.json').read_text())
            self.assertEqual(proof['result'], 'LOCAL_CONTENT_STATISTICS_VERIFIED')
            self.assertEqual(proof['canonicalSha256'], 'a' * 64)
            self.assertEqual(proof['counts'], COUNTS)
            self.assertEqual(len(ports.calls), 1)
            from test_linux_local_bootstrap import M
            argv, options = ports.calls[0]
            self.assertEqual(M.command_operation(argv, options['data']), 'DOCKER_EXEC_CONTENT_STATISTICS')

    def test_unknown_statistics_or_changed_content_blocks_readiness(self):
        mutations = [lambda x: x.update(canonicalSha256='b' * 64),
                     lambda x: x['estimatedRows'].update(chapters=-1),
                     lambda x: x['estimatedRows'].update(chapters=True),
                     lambda x: x['counts'].update(questions=260),
                     lambda x: x['estimatedRows'].pop('courses')]
        for mutation in mutations:
            with self.subTest(mutation=mutation), tempfile.TemporaryDirectory() as directory:
                with self.assertRaises(C.BootstrapError):
                    self.invoke(Ports(mutation), directory)
                self.assertFalse((Path(directory) / 'content-statistics-proof.json').exists())


if __name__ == '__main__':
    unittest.main()
