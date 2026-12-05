"""Current tracked candidate at the actual projection and snapshot boundaries."""
import importlib.util
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

SOURCE = Path(__file__).resolve().parents[2]
DIRECTORY = SOURCE / 'scripts/concurrency'
sys.path.insert(0, str(DIRECTORY))
from test_linux_local_bootstrap import Fixture
import linux_bootstrap_backend as B
import linux_bootstrap_contracts as C
import linux_project_inputs as I
import linux_status_contracts as D

MIGRATION_COUNT = 129
MIGRATION_DIR = 'supabase/migrations/'
PINNED_MIGRATIONS = {
    MIGRATION_DIR + '20261127000100_teacher_facts_custom_plan.sql':
        '7a6edaa249cbb81837b51f543f68fb88d542ca05b21fe670fa915dca689dc6b1',
    MIGRATION_DIR + '20261127000200_student_selector_planning.sql':
        '1f5121c3d9068bf3fd2c59fd43457842c13b7aebbf55c86dfb76bb1b4d49e1b6',
    MIGRATION_DIR + '20261202000100_skip_mastery_for_incomplete_chapter_review.sql':
        '514cf55ffa6db6b6ef18672145aab94851659c698c2eff882be1ff25a5c0434a',
    MIGRATION_DIR + '20261202000200_student_chapter_review_snapshot.sql':
        'd3fe277ac8cad39ea049e86ae146d952af62a65fc51133b48153baa4747d27c0',
    MIGRATION_DIR + '20261202071842_live_submit_contention.sql':
        'f91118df5bf211e8d8ef6b687dea8414a60a1ba557809998987900cadecb7f26',
    MIGRATION_DIR + '20261205000100_section_challenge_required_review.sql':
        'dd4474d5350db24da5e865a96297663350467123b7782328cf55b6a71aa69288',
}
LATEST_MIGRATION = MIGRATION_DIR + '20261205000100_section_challenge_required_review.sql'
INVALID_COUNTS = (120, 121, 122, 123, 124, 125, 126, 127, 128, 130, True)


def tracked_source():
    raw = subprocess.check_output(['/usr/bin/git', 'ls-files', '-z', '--', 'supabase'], cwd=SOURCE)
    return [name for name in raw.decode().split('\0') if name]


def migrate_names(tracked):
    return [name for name in tracked if name.startswith('supabase/migrations/') and name.endswith('.sql')]


class MigrationBaselineTests(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        self.addCleanup(self.temporary.cleanup)
        self.fixture = Fixture(Path(self.temporary.name).resolve())
        self.tracked = tracked_source()
        self.assertEqual(len(migrate_names(self.tracked)), MIGRATION_COUNT)
        for name, digest in PINNED_MIGRATIONS.items():
            self.assertIn(name, self.tracked)
            self.assertEqual(C.digest((SOURCE / name).read_bytes()), digest)
        self.fixture.runtime.mkdir(mode=0o700)

    def project(self, tracked):
        self.fixture.tracked = tracked
        proof = I.capture_project_inputs(SOURCE, tracked)
        return B.project(self.fixture, SOURCE, self.fixture.runtime, self.fixture.tools, proof, I.proof_sha256(proof))

    def no_services(self):
        allowed = {'/usr/bin/git', self.fixture.tools['node']['path']}
        self.assertTrue(all(command[0] in allowed for command, _ in self.fixture.commands))
        self.assertFalse(self.fixture.started)
        self.assertEqual(self.fixture.writes, [])
        self.assertEqual(self.fixture.reads, [])

    def test_actual_current_source_projects_all_migrations_without_services(self):
        try:
            project, _, hashes, _, _ = self.project(self.tracked)
        except C.BootstrapError as error:
            self.fail('CURRENT_TRACKED_MIGRATIONS_REJECTED:' + str(error))
        self.assertEqual(project, self.fixture.runtime / 'local-project')
        copied = list((project / 'supabase/migrations').glob('*.sql'))
        self.assertEqual(len(copied), MIGRATION_COUNT)
        for name, digest in PINNED_MIGRATIONS.items():
            self.assertEqual(hashes[name], digest)
            self.assertEqual(C.digest((project / name).read_bytes()), digest)
        I.verify_copied_inputs(project, I.capture_project_inputs(SOURCE, self.tracked))
        self.no_services()

    def test_missing_and_extra_migrations_are_rejected_before_copy_or_services(self):
        for delta in (-1, 1):
            with self.subTest(delta=delta), tempfile.TemporaryDirectory() as directory:
                self.fixture = Fixture(Path(directory).resolve())
                self.fixture.runtime.mkdir(mode=0o700)
                names = [name for name in self.tracked if name != LATEST_MIGRATION] if delta < 0 else [*self.tracked, 'supabase/migrations/99999999999999_unapproved.sql']
                self.assertEqual(len(migrate_names(names)), MIGRATION_COUNT + delta)
                with self.assertRaises(C.BootstrapError) as failure:
                    self.project(names)
                self.assertEqual(str(failure.exception), 'BOOTSTRAP_ADMISSION_INVALID')
                target = self.fixture.runtime / 'local-project'
                self.assertFalse(any(p.is_file() for p in target.rglob('*')))
                self.no_services()

    def test_actual_snapshot_guards_reject_old_or_future_count(self):
        spec = importlib.util.spec_from_file_location('m84_functional_preflight', DIRECTORY / 'linux-operator/functional-preflight.py')
        preflight = importlib.util.module_from_spec(spec)
        operator = str(DIRECTORY / 'linux-operator')
        sys.path.insert(0, operator)
        try:
            spec.loader.exec_module(preflight)
        finally:
            sys.path.remove(operator)
        canonical = dict(D.EXPECTED_BASELINE)
        self.assertEqual(canonical['migrations'], MIGRATION_COUNT)
        for migrations in (*INVALID_COUNTS, MIGRATION_COUNT):
            with self.subTest(migrations=migrations):
                counts = {**canonical, 'migrations': migrations}
                readback = D.empty_readback()
                readback['database'] = {'state': 'PASS', 'counts': counts}
                self.assertEqual(D.safe_readback(readback) is not None, migrations == MIGRATION_COUNT)
                value = {'systemIdentifier': '123456789', 'baseline': {key: counts[key] for key in ('migrations', 'publicTables', 'publicWithoutRls', *preflight.TABLES)}}
                if migrations == MIGRATION_COUNT:
                    self.assertEqual(preflight.snapshot(value, '123456789')['baseline']['migrations'], MIGRATION_COUNT)
                else:
                    with self.assertRaisesRegex(AssertionError, 'FRESH_BASELINE_INVALID'):
                        preflight.snapshot(value, '123456789')

    def test_actual_capacity_snapshot_uses_the_same_fixed_count(self):
        spec = importlib.util.spec_from_file_location('m84_capacity_root', DIRECTORY / 'linux-operator/capacity-root-readonly.py')
        module = importlib.util.module_from_spec(spec)
        operator = str(DIRECTORY / 'linux-operator')
        sys.path.insert(0, operator)
        try:
            spec.loader.exec_module(module)
        finally:
            sys.path.remove(operator)
        identity = C.PROJECT + ':123456789:postgres'
        scope = {'databaseIdentitySha256': C.digest(identity.encode())}
        for migrations in (*INVALID_COUNTS, MIGRATION_COUNT):
            with self.subTest(migrations=migrations):
                row = {'systemIdentifier': '123456789', 'checkedAtDatabaseUtc': '2026-11-19T00:00:00Z',
                       'migrations': migrations, 'publicTables': 71, 'publicWithoutRls': 0,
                       **{key: [] for key in ('auth','profiles','classrooms','memberships','xp_transactions','wallet_transactions')}}
                with patch.object(module, 'query', return_value=row) as query:
                    if migrations == MIGRATION_COUNT:
                        self.assertEqual(module.snapshot(scope)['migrations'], MIGRATION_COUNT)
                    else:
                        with self.assertRaisesRegex(AssertionError, 'DATABASE_IDENTITY_INVALID'):
                            module.snapshot(scope)
                    query.assert_called_once()
                    self.assertTrue(query.call_args.args[0].startswith('begin read only;'))
                    self.assertTrue(query.call_args.args[0].endswith('rollback;'))


if __name__ == '__main__':
    unittest.main()
