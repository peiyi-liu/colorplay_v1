"""Real admission functions, fake OS ports: 16 CPUs do not change backend or SLO limits."""
import copy
import json
import sys
import tempfile
from pathlib import Path
from unittest.mock import patch
import unittest

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT/'scripts/concurrency/linux-operator'))
sys.path.insert(0, str(ROOT/'scripts/concurrency'))
sys.path.insert(0, str(ROOT/'tests/contracts'))
sys.path.insert(0, str(ROOT/'tests/contracts/helpers'))
import linux_host_contract as H
import linux_bootstrap_contracts as C
import test_linux_browser_budget as previous
from linux_vm_contract_driver import request as base_request

KIND = 'LINUX_VM_16CPU_32G_BROWSER12G_V1'


def request():
    value, env = base_request(H.VM)
    value['confirmation'] = H.target(KIND)['confirmation']
    value['provenance'] = H.provenance(KIND)
    env[H.SELECTOR] = KIND
    return value, env


def observed():
    value = previous.observed()
    value['host'].update(logicalCpu=16, affinityCpus=list(range(16)))
    return value


class Vm16BrowserBudgetTests(unittest.TestCase):
    def test_explicit_request_hash_selector_and_provenance_are_required(self):
        value, env = request()
        raw = json.dumps(value).encode()
        self.assertEqual(C.parse_request(raw, C.digest(raw), env), value)
        self.assertEqual(H.kind_for_cpu(16), H.VM)
        for field in (H.SELECTOR, 'GITHUB_REF', 'GITHUB_WORKFLOW_REF', 'GITHUB_EVENT_NAME'):
            for replacement in (None, 'UNKNOWN', H.VM12_BROWSER12, H.VM):
                bad = dict(env)
                if replacement is None:bad.pop(field)
                else:bad[field] = replacement
                with self.subTest(field=field, value=replacement), self.assertRaises((C.BootstrapError, ValueError)):
                    C.parse_request(raw, C.digest(raw), bad)
        with self.assertRaises(C.BootstrapError):C.parse_request(raw, '0'*64, env)
        for kind in (H.VM, H.VM12_BROWSER12):
            bad = dict(value, confirmation=H.target(kind)['confirmation'])
            body = json.dumps(bad).encode()
            with self.assertRaises((C.BootstrapError, ValueError)):C.parse_request(body, C.digest(body), env)

    def test_exact_hardware_and_legacy_default_policy_are_preserved(self):
        value = observed()['host']
        self.assertEqual(H.profile_kind(value), H.VM)
        for memory in (28, 32):
            for quota in (None, 1600000):
                good = dict(value, memTotalBytes=memory*H.GIB, cpuQuotaUs=quota, cpuPeriodUs=100000 if quota else None)
                self.assertEqual(H.profile_kind(good, KIND), KIND)
        for key, changed in [('logicalCpu',12),('affinityCpus',[0]*16),('memTotalBytes',28*H.GIB-1),('memTotalBytes',32*H.GIB+1),('cpuQuotaUs',400000),('dedicatedGenerator',True)]:
            bad = copy.deepcopy(value);bad[key] = changed
            with self.subTest(key=key), self.assertRaises(ValueError):H.profile_kind(bad, KIND)

    def test_actual_bootstrap_keeps_four_cpu_six_gib_backend_and_snapshot_binds_kind(self):
        from test_linux_local_bootstrap import Fixture as Bootstrap
        from test_snapshot_local_evidence import Fixture as Snapshot
        import local_snapshot_contracts as S
        for factory in (Bootstrap, Snapshot):
            with tempfile.TemporaryDirectory() as temporary:
                f = factory(Path(temporary).resolve());value, env = request()
                f.request.update(confirmation=value['confirmation'], provenance=value['provenance'])
                f.environment.update(env);f.facts.update(logicalCpu=16, affinity=list(range(16)), memTotalBytes=31*H.GIB)
                f.path.write_text(json.dumps(f.request))
                if factory is Bootstrap:
                    self.assertEqual(f.execute()['services'],8)
                    body=f.files['/run/systemd/system/colorplaybackendbbbbbbbbbbbb.slice'].decode()
                    self.assertIn('CPUQuota=400%',body)
                    self.assertIn('MemoryMax=6442450944',body)
                else:
                    f.profile.update(kind=KIND);f.profile['host'].update(observed()['host'])
                    (f.runtime/'bootstrap-input.json').write_text(json.dumps(f.request))
                    (f.runtime/'execution-profile.json').write_text(json.dumps(f.profile))
                    f.plan.update(bootstrapRequestSha256=C.digest((f.runtime/'bootstrap-input.json').read_bytes()), executionProfileSha256=C.digest((f.runtime/'execution-profile.json').read_bytes()))
                    self.assertEqual(S.bindings(f.source,f.runtime,f.plan,f.environment)[1]['kind'],KIND)
                    f.profile['kind']=H.VM
                    (f.runtime/'execution-profile.json').write_text(json.dumps(f.profile))
                    f.plan['executionProfileSha256']=C.digest((f.runtime/'execution-profile.json').read_bytes())
                    with self.assertRaises(S.SnapshotError):S.bindings(f.source,f.runtime,f.plan,f.environment)

    def test_actual_preflight_runtime_and_calibration_retain_strict_admission(self):
        original = previous.observed
        facts = original();facts['host'].update(logicalCpu=16, affinityCpus=list(range(16)))
        with patch.object(previous, 'KIND', KIND), patch.object(previous, 'observed', return_value=facts):
            case = previous.BrowserBudgetTests()
            case.test_actual_preflight_and_runtime_recheck_profile_kind_and_independent_hash()
            case.test_actual_calibration_preserves_policy_before_unchanged_kernel_boundary()


if __name__ == '__main__':unittest.main()
