import { performance } from 'node:perf_hooks';
import type { APIResponse, Request } from '@playwright/test';
import { z } from 'zod';
import { functionalStages, type FunctionalStage } from './functional-receipt';

const errorKind = z.enum([
  'NONE',
  'CONNECTION_CLOSED',
  'CONNECTION_REFUSED',
  'TIMEOUT',
  'CONTEXT_CLOSED',
  'RESPONSE_DISPOSED',
  'BODY_DECODE',
  'OTHER',
]);
const stages = z.enum([
  'FETCH',
  'PARSE',
  'HOOK',
  'FULFILL',
  'DISPOSE',
  'ORIGIN_BLOCK',
  'REDIRECT_BLOCK',
  'CATCH_ABORT',
]);
const count = z.number().int().nonnegative();
const rowSchema = z.strictObject({
  routeOrdinal: count.positive(),
  pageOrdinal: count.positive(),
  assetOrdinal: count.positive(),
  phase: z.enum(functionalStages).nullable(),
  resourceType: z.enum(['STYLESHEET', 'SCRIPT']),
  status: z.number().int().min(100).max(599).nullable(),
  contentType: z.enum(['CSS', 'JAVASCRIPT', 'OTHER', 'UNKNOWN']),
  encoding: z.enum(['NONE', 'GZIP', 'BR', 'DEFLATE', 'OTHER', 'UNKNOWN']),
  contentLength: count.nullable(),
  routeClosed: z.boolean(),
  stages: z
    .array(
      z.strictObject({
        stage: stages,
        state: z.enum(['STARTED', 'COMPLETED', 'FAILED']),
        atNodeMs: z.number().nonnegative(),
        errorKind,
      }),
    )
    .max(16),
});
type Row = z.infer<typeof rowSchema>;
interface Owner {
  origin: string;
  approved: readonly string[];
  pageOrdinal: number;
  phase(): FunctionalStage | null;
  collect(row: Omit<Row, 'routeOrdinal'>): Row | undefined;
  active(): boolean;
  bad(): void;
}
const owners = new WeakMap<object, Owner>();
const classify = (error: unknown): z.infer<typeof errorKind> => {
  // Error text stays in memory. Never retain an arbitrary message, URL or header.
  try {
    if (!(error instanceof Error) || error.message.length > 16384)
      return 'OTHER';
    const s = error.message;
    if (/response.*disposed/i.test(s)) return 'RESPONSE_DISPOSED';
    if (/context.*(?:closed|disposed)|target.*closed|browser.*closed/i.test(s))
      return 'CONTEXT_CLOSED';
    if (/ECONNREFUSED/i.test(s)) return 'CONNECTION_REFUSED';
    if (/ECONNRESET|socket hang up|connection.*closed/i.test(s))
      return 'CONNECTION_CLOSED';
    if (/timeout|timed out/i.test(s)) return 'TIMEOUT';
    if (/decompress|zlib|incorrect header|unexpected end/i.test(s))
      return 'BODY_DECODE';
  } catch {
    /* Unknown diagnostics cannot replace the operation's error. */
  }
  return 'OTHER';
};

export const createFunctionalStaticTransports = (
  origin: string,
  phase: () => FunctionalStage | null,
  approved: readonly string[],
) => {
  const rows: Row[] = [];
  let bad = false,
    active = true,
    droppedCount = 0;
  return {
    register(page: object, pageOrdinal: number) {
      owners.set(page, {
        origin,
        phase,
        approved,
        pageOrdinal,
        active: () => active,
        bad: () => {
          bad = true;
        },
        collect(value) {
          if (rows.length >= 2000) {
            droppedCount++;
            bad = true;
            return;
          }
          const row = { ...value, routeOrdinal: rows.length + 1 };
          rows.push(row);
          return row;
        },
      });
    },
    seal() {
      active = false;
    },
    snapshot() {
      const parsed = z.array(rowSchema).max(2000).safeParse(rows);
      return {
        schemaVersion: 1,
        kind: 'PASSIVE_STATIC_ROUTE_DIAGNOSTICS',
        collection:
          !bad && parsed.success && rows.every((r) => r.routeClosed)
            ? 'OBSERVED'
            : 'UNAVAILABLE',
        droppedCount,
        records: parsed.success ? parsed.data : [],
        acceptanceAuthority: 'NONE',
      };
    },
  };
};

export const observeStaticRoute = (request: Request) => {
  let owner: Owner | undefined;
  let row: Row | undefined;
  try {
    owner = owners.get(request.frame().page());
    if (!owner) return;
    if (!owner.active()) {
      owner.bad();
      return;
    }
    const raw = request.url();
    if (raw.length > 32768) {
      owner.bad();
      return;
    }
    const u = new URL(raw),
      type = request.resourceType();
    if (
      request.method() !== 'GET' ||
      raw !== owner.origin + u.pathname ||
      u.origin !== owner.origin ||
      u.search ||
      u.hash ||
      !(
        (type === 'stylesheet' && u.pathname.endsWith('.css')) ||
        (type === 'script' && u.pathname.endsWith('.js'))
      )
    )
      return;
    const asset = owner.approved.indexOf(u.pathname);
    if (asset < 0) return;
    row = owner.collect({
      pageOrdinal: owner.pageOrdinal,
      assetOrdinal: asset + 1,
      phase: owner.phase(),
      resourceType: type === 'stylesheet' ? 'STYLESHEET' : 'SCRIPT',
      status: null,
      contentType: 'UNKNOWN',
      encoding: 'UNKNOWN',
      contentLength: null,
      routeClosed: false,
      stages: [],
    });
  } catch {
    owner?.bad();
    return;
  }
  if (!row) return;
  const owned = owner,
    record = row;
  const note = (
    stage: z.infer<typeof stages>,
    state: Row['stages'][number]['state'],
    error?: unknown,
  ) => {
    try {
      if (!owned.active() || record.routeClosed || record.stages.length >= 16) {
        owned.bad();
        return;
      }
      record.stages.push({
        stage,
        state,
        atNodeMs: performance.now(),
        errorKind:
          state === 'FAILED' || stage === 'CATCH_ABORT'
            ? classify(error)
            : 'NONE',
      });
    } catch {
      owned.bad();
    }
  };
  return {
    async run<T>(
      stage: 'FETCH' | 'PARSE' | 'HOOK' | 'FULFILL' | 'DISPOSE',
      operation: () => Promise<T>,
    ) {
      note(stage, 'STARTED');
      try {
        const value = await operation();
        note(stage, 'COMPLETED');
        return value;
      } catch (error) {
        note(stage, 'FAILED', error);
        throw error;
      }
    },
    branch(stage: 'ORIGIN_BLOCK' | 'REDIRECT_BLOCK' | 'CATCH_ABORT') {
      note(stage, 'COMPLETED');
    },
    caught(error: unknown) {
      note('CATCH_ABORT', 'COMPLETED', error);
    },
    headers(response: APIResponse) {
      try {
        if (!owned.active() || record.routeClosed) {
          owned.bad();
          return;
        }
        const headers = response.headers(),
          status = response.status();
        record.status = status;
        const mime = (headers['content-type'] ?? '')
          .split(';')[0]
          ?.trim()
          .toLowerCase();
        record.contentType =
          mime === 'text/css'
            ? 'CSS'
            : ['text/javascript', 'application/javascript'].includes(mime ?? '')
              ? 'JAVASCRIPT'
              : 'OTHER';
        const encoding = (headers['content-encoding'] ?? '').toLowerCase();
        record.encoding =
          !encoding || encoding === 'identity'
            ? 'NONE'
            : encoding === 'gzip'
              ? 'GZIP'
              : encoding === 'br'
                ? 'BR'
                : encoding === 'deflate'
                  ? 'DEFLATE'
                  : 'OTHER';
        const length = headers['content-length'];
        record.contentLength =
          length &&
          /^(0|[1-9][0-9]{0,14})$/u.test(length) &&
          Number.isSafeInteger(Number(length))
            ? Number(length)
            : null;
      } catch {
        owned.bad();
      }
    },
    close() {
      if (!owned.active() || record.routeClosed) owned.bad();
      record.routeClosed = true;
    },
  };
};
