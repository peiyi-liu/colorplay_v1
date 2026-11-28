import { EventEmitter } from 'node:events';
import type { ConsoleMessage, Page } from '@playwright/test';
import { expect, it, vi } from 'vitest';
import {
  REVIEW_STATE_CONSOLE_PREFIX,
  reviewReadinessSchema,
} from '../../src/features/learning/lib/review-readiness-diagnostics';
import { createCapacityReviewStateConsole } from '../../scripts/concurrency/capacity-review-state-console';
import { createCapacityReviewReadinessObservation } from '../../scripts/concurrency/capacity-review-readiness-observation';
import { parseCapacityScope } from '../../scripts/concurrency/capacity-scope';
import { capacityFixture } from './helpers/whole-site-capacity';

const app = 'http://127.0.0.1:58373';
const query = {
  status: 'pending',
  fetchStatus: 'fetching',
  pending: true,
  error: 'NONE',
} as const;
const state = () =>
  reviewReadinessSchema.parse({
    version: 1,
    epoch: 1,
    route: 'CHAPTER',
    shell: {
      auth: 'authenticated',
      profile: {
        ...query,
        status: 'success',
        pending: false,
        fetchStatus: 'idle',
      },
      matched: true,
      completed: true,
      role: 'student',
    },
    chapter: {
      epoch: 1,
      queries: [query, query, query, query],
      view: 'loading',
      reader: false,
    },
  });
const message = (value: unknown, type = 'debug') =>
  ({
    text: () => REVIEW_STATE_CONSOLE_PREFIX + JSON.stringify(value),
    type: () => type,
  }) as unknown as ConsoleMessage;
const event = (sequence = 1) => ({
  version: 1,
  kind: 'STATE',
  sequence,
  state: state(),
});
const fixture = () => {
  const mainFrame = {};
  const page = Object.assign(new EventEmitter(), {
    url: () => app + '/app/chapters/21000000-0000-0000-0000-000000000003',
    mainFrame: () => mainFrame,
    isClosed: () => false,
  });
  return { page, native: page as unknown as Page, mainFrame };
};

it('the real readiness owner retains the pre-abort state even when its original one-time UI read is cancelled', async () => {
  const h = await capacityFixture();
  const scope = parseCapacityScope(h.input, h.proof);
  const signal = new AbortController();
  const f = fixture();
  let rejectRead!: (error: Error) => void;
  let closed = false;
  const evaluate = vi.fn(
    () =>
      new Promise<unknown>((_, reject) => {
        rejectRead = reject;
      }),
  );
  Object.assign(f.page, { evaluate, isClosed: () => closed });
  const owner = createCapacityReviewReadinessObservation(scope, signal.signal);
  owner.register({ actorIndex: 34, page: f.native });
  // Same ordering as the actual Native factory: owner exists before abort closes
  // the browser. Keep the original cancellation semantics and failed UI read.
  signal.signal.addEventListener('abort', () => {
    closed = true;
    rejectRead(Error('synthetic browser closed'));
  });
  f.page.emit('console', message(event()));
  owner.observe(34, {
    phase: 'SECTION_COUNT',
    state: 'FAILED',
    sectionOrdinal: 0,
    matcher: {
      collection: 'OBSERVED',
      kind: 'TO_HAVE_COUNT',
      actual: 0,
      expected: 1,
      reason: 'NONE',
    },
  });
  signal.abort();
  expect(closed).toBe(true);
  owner.stopAccepting();
  await owner.beforeClose();
  const reports = new Map<string, unknown>();
  await owner.finish(
    {
      directory: 'synthetic',
      write: (name, value) => {
        reports.set(name, value);
        return Promise.resolve();
      },
    },
    true,
  );
  expect(owner.snapshot()).toMatchObject({
    ui: { collection: 'UNAVAILABLE', outcome: 'ASYNC_REJECTED' },
    drained: true,
  });
  expect(evaluate).toHaveBeenCalledTimes(1);
  expect(reports.get('student-review-ui-state-stream')).toMatchObject({
    collection: 'OBSERVED',
    executionAuthority: 'NONE',
    closed: true,
    failure: {
      actorIndex: 34,
      latest: { state: { chapter: { view: 'loading' } } },
    },
  });
  expect(f.page.listenerCount('console')).toBe(0);
});

it.each([
  'foreign-origin',
  'wrong-type',
  'private-field',
  'oversized',
  'stale-epoch',
  'invalid-json',
  'sequence-gap',
])(
  'rejects %s without retaining arbitrary text or treating it as authority',
  async (kind) => {
    const signal = new AbortController();
    const f = fixture();
    const owner = createCapacityReviewStateConsole(app, signal.signal);
    owner.register({ actorIndex: 1, page: f.native });
    const value = event();
    let msg = message(value);
    if (kind === 'foreign-origin')
      f.page.url = () => 'https://synthetic-foreign.invalid';
    if (kind === 'wrong-type') msg = message(value, 'error');
    if (kind === 'private-field')
      msg = message({ ...value, privateToken: 'synthetic-private' });
    if (kind === 'oversized') msg = message('synthetic-private'.repeat(500));
    if (kind === 'stale-epoch') {
      const chapter = value.state.chapter;
      if (!chapter) throw Error('CONTROLLED_CHAPTER_STATE_MISSING');
      chapter.epoch = 2;
      msg = message(value);
    }
    if (kind === 'invalid-json')
      msg = {
        text: () => REVIEW_STATE_CONSOLE_PREFIX + 'synthetic-private',
        type: () => 'debug',
      } as unknown as ConsoleMessage;
    if (kind === 'sequence-gap') msg = message(event(2));
    f.page.emit('console', msg);
    owner.captureFailure(1);
    const report = owner.snapshot(false);
    expect(report).toMatchObject({
      collection: 'PARTIAL',
      failure: { latest: null },
    });
    expect(JSON.stringify(report)).not.toContain('synthetic-private');
    await owner.finish(
      { directory: 'synthetic', write: () => Promise.resolve() },
      true,
    );
  },
);

it('clears old-document state on navigation and freezes a copy at the first failure', async () => {
  const signal = new AbortController();
  const f = fixture();
  const owner = createCapacityReviewStateConsole(app, signal.signal);
  owner.register({ actorIndex: 1, page: f.native });
  f.page.emit('console', message(event()));
  f.page.emit('framenavigated', {});
  expect(owner.snapshot(false).actors[0]?.latest).not.toBeNull();
  f.page.emit('framenavigated', f.mainFrame);
  expect(owner.snapshot(false).actors[0]?.latest).toBeNull();
  f.page.emit('console', message(event()));
  owner.captureFailure(1);
  f.page.emit(
    'console',
    message({ ...event(2), state: { ...state(), chapter: null } }),
  );
  expect(owner.snapshot(false).failure?.latest?.state.chapter?.view).toBe(
    'loading',
  );
  signal.abort();
  f.page.emit('console', message(event(3)));
  expect(owner.snapshot(false).actors[0]?.accepted).toBe(3);
  await owner.finish(
    { directory: 'synthetic', write: () => Promise.resolve() },
    true,
  );
  expect(f.page.listenerCount('console')).toBe(0);
  expect(f.page.listenerCount('framenavigated')).toBe(0);
});

it('marks publisher and collector overflow partial rather than inventing a final state', async () => {
  const signal = new AbortController();
  const f = fixture();
  const owner = createCapacityReviewStateConsole(app, signal.signal);
  owner.register({ actorIndex: 1, page: f.native });
  for (let i = 1; i <= 128; i++) f.page.emit('console', message(event(i)));
  f.page.emit(
    'console',
    message({ version: 1, kind: 'OVERFLOW', sequence: 129 }),
  );
  expect(owner.snapshot(false)).toMatchObject({
    collection: 'PARTIAL',
    actors: [{ overflow: true }],
  });
  for (let i = 0; i < 8200; i++) f.page.emit('console', message(event()));
  expect(owner.snapshot(false)).toMatchObject({
    collection: 'PARTIAL',
    overflow: true,
    offered: 8192,
  });
  await owner.finish(
    { directory: 'synthetic', write: () => Promise.resolve() },
    true,
  );
});

it('accepts both SPA sequence continuation and fresh-document sequence restart', async () => {
  const signal = new AbortController();
  const f = fixture();
  const owner = createCapacityReviewStateConsole(app, signal.signal);
  owner.register({ actorIndex: 1, page: f.native });
  f.page.emit('console', message(event()));
  f.page.emit('framenavigated', f.mainFrame);
  f.page.emit('console', message(event(2)));
  expect(owner.snapshot(false).actors[0]?.latest).toMatchObject({
    generation: 1,
    sequence: 2,
  });
  f.page.emit('framenavigated', f.mainFrame);
  f.page.emit('console', message(event()));
  expect(owner.snapshot(false).actors[0]).toMatchObject({
    accepted: 3,
    malformed: 0,
    latest: { generation: 2, sequence: 1 },
  });
  await owner.finish(
    { directory: 'synthetic', write: () => Promise.resolve() },
    true,
  );
});

it('optional stream writer failure cannot suppress the original readiness artifact', async () => {
  const signal = new AbortController();
  const owner = createCapacityReviewReadinessObservation(
    { appUrl: app, supabaseUrl: 'http://127.0.0.1:58321' },
    signal.signal,
  );
  const names: string[] = [];
  await expect(
    owner.finish(
      {
        directory: 'synthetic',
        write: (name) => {
          if (name === 'student-review-ui-state-stream')
            return Promise.reject(Error('synthetic optional sink'));
          names.push(name);
          return Promise.resolve();
        },
      },
      true,
    ),
  ).resolves.toBeUndefined();
  expect(names).toEqual(['student-review-readiness']);
  expect(owner.snapshot()).toMatchObject({ closed: true, drained: true });
});
