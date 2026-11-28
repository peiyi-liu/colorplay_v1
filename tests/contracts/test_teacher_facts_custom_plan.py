"""Bind the planner repair to the unchanged historical facts query and ACL."""
from pathlib import Path
import unittest

SOURCE = Path(__file__).resolve().parents[2]
PRIOR = SOURCE / 'supabase/migrations/20260814000400_teacher_live_bank_analytics.sql'
CURRENT = SOURCE / 'supabase/migrations/20261127000100_teacher_facts_custom_plan.sql'


class TeacherFactsCustomPlanTests(unittest.TestCase):
    def test_parameterized_query_changes_only_planning_and_preserves_all_facts(self):
        old = PRIOR.read_text()
        new = CURRENT.read_text()
        old_header, old_body = old.split('as $$\n', 1)
        new_header, new_body = new.split('as $$\n', 1)
        old_header = old_header[old_header.index('create or replace function'):]
        new_header = new_header[new_header.index('create or replace function'):]
        self.assertEqual(new_header.replace('language plpgsql', 'language sql').replace(
            'set plan_cache_mode = force_custom_plan\n', ''), old_header)
        self.assertEqual(new_body, 'begin\n  return query\n' +
                         old_body.removesuffix('$$;\n').rstrip().rstrip(';') +
                         ';\nend;\n$$;\n')
        # CREATE OR REPLACE keeps the existing owner and function ACL. No grant,
        # schema, fact, authorization predicate or caller parameters are changed.
        self.assertNotIn('grant ', new.lower())
        self.assertNotIn('revoke ', new.lower())


if __name__ == '__main__':
    unittest.main()
