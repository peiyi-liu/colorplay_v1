import { describe, expect, it, vi } from 'vitest';
import { capacityFixture } from './helpers/whole-site-capacity';
import { syntheticLinuxRuntime } from './helpers/whole-site-linux-runtime';
import { linuxScopeHelperNames } from '../../scripts/concurrency/root-helper-contracts';
import { sha256 } from '../../scripts/concurrency/local-runtime';
import { parseCapacityScope } from '../../scripts/concurrency/capacity-scope';
import {
  createCapacityNodeOperationDiagnostics,
  unavailableNodeKong,
  readNodeKong,
} from '../../scripts/concurrency/capacity-node-operation-diagnostics';
import type { CapacityPhysicalObservation } from '../../scripts/concurrency/capacity-protocol';
const fixture = async () => {
  const f = await capacityFixture(),
    p = syntheticLinuxRuntime(f.input.databaseIdentitySha256);
  const receiptBytes = JSON.stringify({
    ...f.receipt,
    executionProfileSha256: p.profileSha,
  });
  const processCloseBytes = JSON.stringify({
    ...f.processClose,
    functionalResultSha256: sha256(receiptBytes),
    executionProfileSha256: p.profileSha,
  });
  const scope = parseCapacityScope(
    {
      ...f.input,
      functionalResultSha256: sha256(receiptBytes),
      functionalProcessCloseSha256: sha256(processCloseBytes),
      executionProfileSha256: p.profileSha,
      helpers: Object.fromEntries(
        linuxScopeHelperNames.map((n) => [n, p.hashes[n]]),
      ),
    },
    { receiptBytes, processCloseBytes, executionProfileAuthority: p.authority },
  );
  let at = 0,
    cpu = 0;
  const ports = {
    now: () => ++at,
    cpu: () => ({ user: (cpu += 1000), system: cpu }),
    elu: () => ({ active: cpu, idle: cpu, utilization: 0.5 }),
  };
  const owner = createCapacityNodeOperationDiagnostics(
    scope,
    'backend_game-node_protocol-60',
    60,
    ports,
  );
  if (!owner) throw Error('MISSING_SYNTHETIC_OWNER');
  const writes: { name: string; value: unknown }[] = [];
  const journal = {
    directory: 'synthetic',
    write: vi.fn((name: string, value: unknown) => {
      writes.push({ name, value });
      return Promise.resolve();
    }),
  };
  return {
    owner,
    writes,
    journal,
    scope,
    ordinary: parseCapacityScope(f.input, f.proof),
  };
};
const row = (
  actorIndex = 0,
  ordinal = 1,
  phase: CapacityPhysicalObservation['phase'] = 'SEND',
): CapacityPhysicalObservation => ({
  actorIndex,
  ordinal,
  phase,
  measurementOrdinal: 1,
  endpoint: 'TEACHER_DASHBOARD',
  sentAtMs: 1,
  headersAtMs: phase === 'SEND' ? null : 2,
  bodyEndAtMs: phase === 'BODY_END' || phase === 'FAILED' ? 3 : null,
  status: phase === 'SEND' ? null : 200,
  bytes: phase === 'BODY_END' ? 2 : null,
  kong: unavailableNodeKong(),
});
const done = (
  send: (row: CapacityPhysicalObservation) => void,
  actor = 0,
  ordinal = 1,
) => {
  for (const phase of ['SEND', 'HEADERS', 'BODY_END'] as const)
    send(row(actor, ordinal, phase));
};
describe('passive Node native operation diagnostics', () => {
  it('requires genuine execution-profile Scope and exact Node60 target without manufacturing one', async () => {
    const f = await fixture();
    expect(() =>
      createCapacityNodeOperationDiagnostics(
        { ...f.scope },
        'backend_game-node_protocol-60',
        60,
      ),
    ).toThrow();
    expect(
      createCapacityNodeOperationDiagnostics(
        f.ordinary,
        'backend_game-node_protocol-60',
        60,
      ),
    ).toBeNull();
    expect(
      createCapacityNodeOperationDiagnostics(
        f.scope,
        'backend_game-node_protocol-40',
        40,
      ),
    ).toBeNull();
    expect(
      createCapacityNodeOperationDiagnostics(
        f.scope,
        'existing_login_game-native_browser-60',
        60,
      ),
    ).toBeNull();
  });
  it('keeps 60 actual joins plus separate outsider0, same-actor out-of-order replies, CPU boundaries and late seal stable', async () => {
    const f = await fixture();
    const active = Array.from({ length: 60 }, (_, i) => f.owner.producer(i));
    const outside = f.owner.producer(0, true);
    f.owner.stage('GAME');
    const first = active[0];
    if (!first) throw Error();
    first(row(0, 1));
    first(row(0, 2));
    first(row(0, 2, 'HEADERS'));
    first(row(0, 2, 'BODY_END'));
    first(row(0, 1, 'HEADERS'));
    first(row(0, 1, 'BODY_END'));
    for (let i = 1; i < 60; i++) {
      const send = active[i];
      if (!send) throw Error();
      done(send, i);
    }
    f.owner.interval(4);
    f.owner.stage('LIVE');
    done(outside);
    f.owner.stage('COMPLETE');
    f.owner.stage('CLOSING');
    await f.owner.finish(f.journal, true);
    expect(f.writes[0]).toMatchObject({
      name: 'node-protocol-diagnostics',
      value: {
        collection: 'OBSERVED',
        resourcesClosed: true,
        activeExpected: 60,
        pendingAtSeal: 0,
        intervals: expect.arrayContaining([
          expect.objectContaining({ ownUserCpuMs: 1, eventLoopP95Ms: 4 }),
        ]) as unknown,
        producers: expect.arrayContaining([
          {
            producerOrdinal: 60,
            actorIndex: 0,
            role: 'OUTSIDER',
            attempts: [expect.objectContaining({ stage: 'LIVE' })],
          },
        ]) as unknown,
      },
    });
    const sealed = JSON.stringify(f.writes);
    first(row(0, 3));
    await f.owner.finish(f.journal, false);
    expect(JSON.stringify(f.writes)).toBe(sealed);
    expect(f.journal.write).toHaveBeenCalledTimes(1);
  });
  it.each([
    'missing-send',
    'missing-headers',
    'duplicate',
    'clock',
    'changed-measurement',
    'failure',
    'getter',
    'extra-private',
    'proxy',
    'wrong-actor',
  ] as const)(
    'records PARTIAL for %s without throwing or reading private data',
    async (mode) => {
      const f = await fixture(),
        send = f.owner.producer(0),
        getter = vi.fn(() => 'secret-account');
      if (mode !== 'missing-send') send(row());
      if (mode === 'missing-send' || mode === 'missing-headers')
        send(row(0, 1, 'BODY_END'));
      if (mode === 'duplicate') send(row());
      if (mode === 'clock') send({ ...row(0, 1, 'HEADERS'), headersAtMs: 0 });
      if (mode === 'changed-measurement')
        send({ ...row(0, 1, 'HEADERS'), measurementOrdinal: 2 });
      if (mode === 'failure') send(row(0, 1, 'FAILED'));
      if (mode === 'getter') {
        const input = row(0, 1, 'HEADERS');
        Object.defineProperty(input, 'status', { get: getter });
        send(input);
      }
      if (mode === 'extra-private')
        send(
          Object.assign(row(0, 1, 'HEADERS'), { password: 'secret-account' }),
        );
      if (mode === 'proxy')
        send(new Proxy(row(0, 1, 'HEADERS'), { get: getter }));
      if (mode === 'wrong-actor') send(row(1, 1, 'HEADERS'));
      await f.owner.finish(f.journal, true);
      expect(f.writes[0]?.value).toMatchObject({ collection: 'PARTIAL' });
      expect(getter).not.toHaveBeenCalled();
      expect(JSON.stringify(f.writes)).not.toMatch(
        /secret-account|password|https?:|Bearer|refresh_token/u,
      );
    },
  );
  it('captures core-sized request volume then seals explicit per-producer overflow without inventing completion', async () => {
    const f = await fixture(),
      send = f.owner.producer(0);
    for (let ordinal = 1; ordinal <= 250; ordinal++) done(send, 0, ordinal);
    for (let ordinal = 251; ordinal <= 5000; ordinal++) done(send, 0, ordinal);
    await f.owner.finish(f.journal, true);
    expect(f.writes[0]?.value).toMatchObject({
      collection: 'PARTIAL',
      overflow: true,
      dropped: expect.any(Number) as unknown,
    });
    expect(Buffer.byteLength(JSON.stringify(f.writes[0]?.value))).toBeLessThan(
      1024 * 1024 + 16384,
    );
  });
  it('retains missing/invalid decimal and never invokes sensitive header getters or proxy traps', () => {
    expect(
      readNodeKong(
        new Headers({
          'X-Kong-Proxy-Latency': '1.125',
          'X-Kong-Upstream-Latency': '60000',
        }),
      ),
    ).toMatchObject({
      proxyMs: 1.125,
      upstreamMs: 60000,
      proxyAvailability: 'OBSERVED',
    });
    for (const value of [
      '-1',
      '01',
      'NaN',
      '1e2',
      '1,2',
      '60000.00000000000001',
      '60001',
      '0'.repeat(33),
    ])
      expect(
        readNodeKong(new Headers({ 'x-kong-upstream-latency': value })),
      ).toMatchObject({ upstreamMs: null, upstreamAvailability: 'INVALID' });
    expect(readNodeKong(new Headers())).toMatchObject({
      proxyMs: null,
      proxyAvailability: 'MISSING',
    });
    const getter = vi.fn(() => 'secret');
    expect(readNodeKong({ get: getter })).toEqual(unavailableNodeKong());
    expect(readNodeKong(new Proxy({}, { get: getter }))).toEqual(
      unavailableNodeKong(),
    );
    expect(getter).not.toHaveBeenCalled();
  });
  it('writer error is once-only and partial close/invalid producer cannot manufacture full capture', async () => {
    const f = await fixture();
    f.owner.producer(60);
    f.owner.producer(0, true);
    f.owner.producer(0, true);
    f.journal.write.mockRejectedValue(Error('PRIMARY_PRIVATE_WRITER'));
    await expect(f.owner.finish(f.journal, false)).resolves.toBeUndefined();
    await expect(f.owner.finish(f.journal, true)).resolves.toBeUndefined();
    expect(f.journal.write).toHaveBeenCalledTimes(1);
  });
});

import { createCapacityProtocolActor } from '../../scripts/concurrency/capacity-protocol';
import { syntheticSecrets } from './helpers/whole-site-functional';
import { randomUUID } from 'node:crypto';
it('real protocol factories join teacher30, 59 peers and outsider0 with original sample accounting under fake IO only', async () => {
  const f = await fixture(),
    signal = new AbortController();
  let sampleId = 0,
    sent = 0;
  const actors = Array.from({ length: 61 }, (_, producer) => {
    const outsider = producer === 60,
      index = outsider ? 0 : producer;
    return createCapacityProtocolActor(
      f.scope,
      syntheticSecrets.anonKey,
      {
        alias: outsider
          ? 'R1'
          : index === 0
            ? 'T1'
            : `REG60_${String(index).padStart(2, '0')}`,
        account: `synthetic${String(producer)}`,
        email: `synthetic${String(producer)}@colorplay.test`,
        password: 'AaSynthetic',
        displayName: '合成',
        userId: randomUUID(),
        role: index === 0 && !outsider ? 'teacher' : 'student',
      },
      index,
      signal.signal,
      () => `op-${String(++sampleId).padStart(6, '0')}`,
      {
        onPhysicalObservation: f.owner.producer(index, outsider),
        transport: () => {
          sent++;
          return Promise.resolve(
            Response.json([], {
              headers: { 'x-kong-upstream-latency': '1.25' },
            }),
          );
        },
      },
    );
  });
  f.owner.stage('GAME');
  const teacher = actors[0];
  if (!teacher) throw Error();
  for (let i = 0; i < 30; i++)
    await teacher.measure(
      'teacher_dashboard',
      'cold',
      async () =>
        await teacher.client.rpc('teacher_classroom_overview', {
          p_classroom_id: randomUUID(),
        }),
    );
  await Promise.all(
    actors
      .slice(1, 60)
      .map((a) =>
        a.measure(
          'published_content',
          'cold',
          async () => await a.client.rpc('get_student_chapter_map'),
        ),
      ),
  );
  f.owner.stage('LIVE');
  const outsider = actors[60];
  if (!outsider) throw Error();
  await outsider.client.rpc('get_student_chapter_map');
  f.owner.stage('COMPLETE');
  f.owner.stage('CLOSING');
  await Promise.all(actors.map((a) => a.close()));
  await f.owner.finish(f.journal, true);
  expect(sent).toBe(90);
  expect(teacher.samples()).toHaveLength(30);
  expect(
    actors
      .flatMap((a) => a.samples())
      .reduce((sum, sample) => sum + sample.attempts.length, 0),
  ).toBe(89);
  expect(f.writes[0]?.value).toMatchObject({
    collection: 'OBSERVED',
    pendingAtSeal: 0,
    producers: expect.arrayContaining([
      expect.objectContaining({
        role: 'OUTSIDER',
        actorIndex: 0,
        attempts: [expect.objectContaining({ measurementOrdinal: null })],
      }),
      expect.objectContaining({
        role: 'ACTIVE',
        actorIndex: 0,
        attempts: expect.arrayContaining([
          expect.objectContaining({
            measurementOrdinal: 30,
            ordinal: 30,
            kong: expect.objectContaining({ upstreamMs: 1.25 }) as unknown,
          }),
        ]) as unknown,
      }),
    ]) as unknown,
  });
});
