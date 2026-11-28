import { performance } from 'node:perf_hooks';
import { types } from 'node:util';
import { z } from 'zod';
import {
  capacityExecutionProfile,
  requireCapacityScope,
  type CapacityScope,
} from './capacity-scope';
import type { CapacityPhysicalObservation } from './capacity-protocol';
import type { PrivateJournal } from './private-journal';
const availability = z.enum(['OBSERVED', 'MISSING', 'INVALID', 'UNAVAILABLE']);
const latency = z.number().min(0).max(60000).nullable();
const kongSchema = z.strictObject({
  proxyMs: latency,
  upstreamMs: latency,
  proxyAvailability: availability,
  upstreamAvailability: availability,
});
export type NodeKongTiming = z.infer<typeof kongSchema>;
export const unavailableNodeKong = (): NodeKongTiming => ({
  proxyMs: null,
  upstreamMs: null,
  proxyAvailability: 'UNAVAILABLE',
  upstreamAvailability: 'UNAVAILABLE',
});
// Only the native Headers brand and closed two names are read. No header dump.
export const readNodeKong = (headers: unknown): NodeKongTiming => {
  const result = unavailableNodeKong();
  for (const [name, value, state] of [
    ['x-kong-proxy-latency', 'proxyMs', 'proxyAvailability'],
    ['x-kong-upstream-latency', 'upstreamMs', 'upstreamAvailability'],
  ] as const) {
    try {
      const text: unknown = Headers.prototype.get.call(headers, name);
      if (text === null) result[state] = 'MISSING';
      else if (
        typeof text === 'string' &&
        text.length <= 32 &&
        /^(?:0|[1-9]\d*)(?:\.\d+)?$/u.test(text) &&
        Number.isFinite(Number(text)) &&
        Number(text) <= 60000 &&
        !(text.startsWith('60000.') && /[1-9]/u.test(text.slice(6)))
      ) {
        result[value] = Number(text);
        result[state] = 'OBSERVED';
      } else result[state] = 'INVALID';
    } catch {
      /* Optional header observation only. */
    }
  }
  return result;
};
const n = z.number().nonnegative();
const integer = z.number().int().min(1).max(Number.MAX_SAFE_INTEGER);
const observationSchema = z.strictObject({
  actorIndex: z.number().int().min(0).max(59),
  ordinal: integer,
  measurementOrdinal: integer.nullable(),
  phase: z.enum(['SEND', 'HEADERS', 'BODY_END', 'FAILED']),
  endpoint: z.enum([
    'PUBLISHED_CONTENT',
    'SUBMIT_ANSWER',
    'FINALIZE_QUIZ',
    'LEADERBOARD',
    'TEACHER_DASHBOARD',
    'PROGRESS',
    'ECONOMY',
    'OTHER',
  ]),
  sentAtMs: n,
  headersAtMs: n.nullable(),
  bodyEndAtMs: n.nullable(),
  status: z.number().int().min(100).max(599).nullable(),
  bytes: n.max(4 * 1024 * 1024).nullable(),
  kong: kongSchema,
});
type Observation = z.infer<typeof observationSchema>;
const stages = ['LOGIN', 'GAME', 'LIVE', 'COMPLETE', 'CLOSING'] as const;
type Stage = (typeof stages)[number];
type Row = Observation & { stage: Stage };
const TOTAL = 64 * 1024 * 1024,
  PER_PRODUCER = 1024 * 1024;
// Descriptor-only copy prevents getters/proxies and unknown private fields escaping.
const data = (
  raw: unknown,
  keys: readonly string[],
): Record<string, unknown> => {
  if (
    !raw ||
    typeof raw !== 'object' ||
    types.isProxy(raw) ||
    Array.isArray(raw)
  )
    throw Error();
  const prototype: unknown = Object.getPrototypeOf(raw);
  if (prototype !== Object.prototype && prototype !== null) throw Error();
  const descriptors = Object.getOwnPropertyDescriptors(raw);
  if (Reflect.ownKeys(descriptors).length !== keys.length) throw Error();
  const result: Record<string, unknown> = {};
  for (const key of keys) {
    const descriptor = descriptors[key];
    if (!descriptor || !('value' in descriptor)) throw Error();
    result[key] = descriptor.value;
  }
  return result;
};
interface Ports {
  now(): number;
  cpu(): NodeJS.CpuUsage;
  elu(): ReturnType<typeof performance.eventLoopUtilization>;
}
export const createCapacityNodeOperationDiagnostics = (
  scope: CapacityScope,
  legId: string,
  actors: number,
  ports: Ports = {
    now: () => performance.now(),
    cpu: () => process.cpuUsage(),
    elu: () => performance.eventLoopUtilization(),
  },
) => {
  requireCapacityScope(scope);
  const profile = capacityExecutionProfile(scope);
  if (!profile || legId !== 'backend_game-node_protocol-60' || actors !== 60)
    return null;
  const producers: {
    producerOrdinal: number;
    actorIndex: number;
    role: 'ACTIVE' | 'OUTSIDER';
    attempts: Row[];
    bytes: number;
    pending: Map<number, Row>;
    last: number;
  }[] = [];
  const intervals: {
    atNodeMs: number;
    elapsedMs: number;
    ownUserCpuMs: number;
    ownSystemCpuMs: number;
    eluActiveMs: number;
    eluIdleMs: number;
    eventLoopP95Ms: number | null;
    stage: Stage;
  }[] = [];
  const boundaries: { stage: Stage; atNodeMs: number }[] = [];
  let stage: Stage = 'LOGIN',
    bad = false,
    sealed = false,
    written = false,
    overflow = false,
    dropped = 0,
    total = 16384,
    complete = false;
  let previous:
    | { at: number; cpu: NodeJS.CpuUsage; elu: ReturnType<Ports['elu']> }
    | undefined;
  const safely = (action: () => void) => {
    if (sealed) return;
    try {
      action();
    } catch {
      bad = true;
    }
  };
  const interval = (p95: number | null) => {
    safely(() => {
      const at = n.parse(ports.now()),
        cpu = ports.cpu(),
        elu = ports.elu(),
        old = previous;
      previous = { at, cpu, elu };
      if (!old) return;
      const row = {
        atNodeMs: at,
        elapsedMs: n.parse(at - old.at),
        ownUserCpuMs: n.parse((cpu.user - old.cpu.user) / 1000),
        ownSystemCpuMs: n.parse((cpu.system - old.cpu.system) / 1000),
        eluActiveMs: n.parse(elu.active - old.elu.active),
        eluIdleMs: n.parse(elu.idle - old.elu.idle),
        eventLoopP95Ms: p95 === null ? null : n.parse(p95),
        stage,
      };
      const bytes = Buffer.byteLength(JSON.stringify(row)) + 1;
      if (intervals.length >= 2048 || total + bytes > TOTAL) {
        overflow = bad = true;
        dropped++;
        return;
      }
      total += bytes;
      intervals.push(row);
    });
  };
  interval(null);
  return {
    producer(
      actorIndex: number,
      outsider = false,
    ): (row: Readonly<CapacityPhysicalObservation>) => void {
      let producer: (typeof producers)[number] | undefined;
      safely(() => {
        if (
          !Number.isInteger(actorIndex) ||
          actorIndex < 0 ||
          actorIndex > 59 ||
          (outsider && actorIndex !== 0) ||
          producers.some(
            (p) =>
              p.actorIndex === actorIndex &&
              p.role === (outsider ? 'OUTSIDER' : 'ACTIVE'),
          ) ||
          producers.length >= 61
        )
          throw Error();
        producer = {
          producerOrdinal: producers.length,
          actorIndex,
          role: outsider ? 'OUTSIDER' : 'ACTIVE',
          attempts: [],
          bytes: 128,
          pending: new Map(),
          last: 0,
        };
        producers.push(producer);
        total += 128;
      });
      return (raw) => {
        safely(() => {
          if (!producer) throw Error();
          const copy = data(raw, Object.keys(observationSchema.shape));
          copy.kong = data(copy.kong, Object.keys(kongSchema.shape));
          const row = observationSchema.parse(copy);
          if (row.actorIndex !== actorIndex) throw Error();
          let old = producer.pending.get(row.ordinal);
          if (row.phase === 'SEND') {
            if (
              row.ordinal !== producer.last + 1 ||
              old ||
              row.headersAtMs !== null ||
              row.bodyEndAtMs !== null ||
              row.status !== null ||
              row.bytes !== null
            )
              throw Error();
            producer.last = row.ordinal;
          } else {
            if (
              row.sentAtMs !== old?.sentAtMs ||
              row.endpoint !== old.endpoint ||
              row.measurementOrdinal !== old.measurementOrdinal ||
              old.phase === 'BODY_END' ||
              old.phase === 'FAILED'
            )
              throw Error();
            if (
              row.phase === 'HEADERS' &&
              (old.phase !== 'SEND' ||
                row.headersAtMs === null ||
                row.bodyEndAtMs !== null ||
                row.bytes !== null)
            )
              throw Error();
            if (
              row.phase === 'BODY_END' &&
              (old.phase !== 'HEADERS' ||
                row.bodyEndAtMs === null ||
                row.bytes === null ||
                row.headersAtMs !== old.headersAtMs)
            )
              throw Error();
            if (row.phase === 'FAILED') {
              bad = true;
              if (row.bodyEndAtMs === null) throw Error();
            }
            if (
              row.status === null ||
              (old.status !== null && row.status !== old.status)
            )
              throw Error();
          }
          if (
            (row.headersAtMs !== null && row.headersAtMs < row.sentAtMs) ||
            (row.bodyEndAtMs !== null &&
              row.bodyEndAtMs < (row.headersAtMs ?? row.sentAtMs))
          )
            throw Error();
          const next: Row = { ...row, stage: old?.stage ?? stage };
          const bytes = Buffer.byteLength(JSON.stringify(next)) + 1,
            delta =
              bytes - (old ? Buffer.byteLength(JSON.stringify(old)) + 1 : 0);
          if (producer.bytes + delta > PER_PRODUCER || total + delta > TOTAL) {
            overflow = bad = true;
            dropped++;
            return;
          }
          producer.bytes += delta;
          total += delta;
          if (old) Object.assign(old, next);
          else {
            old = next;
            producer.attempts.push(old);
            producer.pending.set(row.ordinal, old);
          }
          if (row.phase === 'BODY_END' || row.phase === 'FAILED')
            producer.pending.delete(row.ordinal);
        });
      };
    },
    stage(value: Stage) {
      safely(() => {
        if (stages.indexOf(value) <= stages.indexOf(stage)) throw Error();
        stage = value;
        if (value === 'COMPLETE') complete = true;
        boundaries.push({ stage, atNodeMs: n.parse(ports.now()) });
        interval(null);
      });
    },
    interval,
    async finish(journal: PrivateJournal, resourcesClosed: boolean) {
      if (written) return;
      written = true;
      sealed = true;
      const pending = producers.reduce((sum, p) => sum + p.pending.size, 0);
      const observed =
        !bad &&
        !overflow &&
        complete &&
        resourcesClosed &&
        pending === 0 &&
        producers.filter((p) => p.role === 'ACTIVE').length === 60 &&
        producers.filter((p) => p.role === 'OUTSIDER').length === 1;
      const value = {
        schemaVersion: 1,
        sourceRevision: scope.sourceRevision,
        planId: scope.planId,
        legId,
        executionProfileSha256: profile.sha256,
        authority: 'NONE',
        clock: 'NODE_PERFORMANCE',
        serverClockAlignment: 'UNALIGNED',
        observerPerturbation:
          'CALLBACK_CLOCK_HEADER_AND_CPU_PROJECTION_INCLUDED',
        collection: observed ? 'OBSERVED' : 'PARTIAL',
        resourcesClosed,
        complete,
        overflow,
        dropped,
        pendingAtSeal: pending,
        activeExpected: 60,
        boundaries,
        intervals,
        producers: producers.map(
          ({ producerOrdinal, actorIndex, role, attempts }) => ({
            producerOrdinal,
            actorIndex,
            role,
            attempts,
          }),
        ),
      };
      try {
        if (Buffer.byteLength(JSON.stringify(value)) > TOTAL)
          await journal.write('node-protocol-diagnostics', {
            ...value,
            collection: 'PARTIAL',
            overflow: true,
            producers: [],
            intervals: [],
            dropped:
              dropped + producers.reduce((s, p) => s + p.attempts.length, 0),
          });
        else await journal.write('node-protocol-diagnostics', value);
      } catch {
        /* Optional writer never replaces original stop outcome. */
      }
    },
  };
};
