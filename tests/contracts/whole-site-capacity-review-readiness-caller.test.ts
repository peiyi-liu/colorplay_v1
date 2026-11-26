import { expect, it, vi } from 'vitest';
import { EventEmitter } from 'node:events';
import type { Server } from 'node:http';
import type { Browser, BrowserServer } from '@playwright/test';
import {
  createNativeCapacityBrowser,
  type NativeCapacityBrowserPorts,
} from '../../scripts/concurrency/capacity-browser-runtime';
import { createCapacityProxy } from '../../scripts/concurrency/capacity-network';
import { parseCapacityScope } from '../../scripts/concurrency/capacity-scope';
import { capacityFixture } from './helpers/whole-site-capacity';
import { installReviewReadinessSlot } from '../../src/features/learning/lib/review-readiness-diagnostics';

import { createReviewTrace } from '../../scripts/concurrency/capacity-student-review-diagnostics';
it('the existing failure caller retains an explicit unavailable matcher witness before sentinel replacement', () => {
  const events: unknown[] = [];
  const trace = createReviewTrace((event) => events.push(event));
  trace.enter('SECTION_COUNT');
  const original = new Error('synthetic private matcher');
  trace.failed(original);
  expect(events[1]).toMatchObject({
    phase: 'SECTION_COUNT',
    state: 'FAILED',
    matcher: { collection: 'UNOBSERVED', actual: null, expected: null },
  });
});

const nativeSetup = async () => {
  const h = await capacityFixture(),
    scope = parseCapacityScope(h.input, h.proof);
  const server = Object.assign(new EventEmitter(), {
    listening: false,
    listen: (_p: number, _h: string, done: () => void) => {
      server.listening = true;
      queueMicrotask(done);
      return server;
    },
    address: () => ({ address: '127.0.0.1', family: 'IPv4', port: 61234 }),
    close: (done: () => void) => {
      server.listening = false;
      done();
      return server;
    },
  });
  const cdp = Object.assign(new EventEmitter(), {
    send: vi.fn(() => Promise.resolve()),
    detach: vi.fn(() => Promise.resolve()),
  });
  const page = Object.assign(new EventEmitter(), {
    close: vi.fn(() => Promise.resolve()),
    isClosed: () => false,
  });
  const context = Object.assign(new EventEmitter(), {
    pages: () => [page],
    addInitScript: vi.fn(() => Promise.resolve()),
    newPage: vi.fn(() => {
      context.emit('page', page);
      return Promise.resolve(page);
    }),
    close: vi.fn(() => Promise.resolve()),
    grantPermissions: vi.fn(() => Promise.resolve()),
    setDefaultTimeout: vi.fn(),
    newCDPSession: vi.fn(() => Promise.resolve(cdp)),
    route: vi.fn(() => {
      throw new Error('ROUTING_FORBIDDEN');
    }),
    routeWebSocket: vi.fn(() => {
      throw new Error('ROUTING_FORBIDDEN');
    }),
  });
  const browser = {
      newContext: vi.fn(() => Promise.resolve(context)),
      close: vi.fn(() => Promise.resolve()),
    },
    browserServer = {
      process: () => ({ pid: 123 }),
      wsEndpoint: () => 'ws://127.0.0.1:61235/PRIVATE_ENDPOINT',
      close: vi.fn(() => Promise.resolve()),
    };
  const ports = {
    proxy: (signal: AbortSignal) =>
      createCapacityProxy(scope, signal, () => server as unknown as Server),
    launchServer: vi.fn<NativeCapacityBrowserPorts['launchServer']>(() =>
      Promise.resolve(browserServer as unknown as BrowserServer),
    ),
    connect: vi.fn(() => Promise.resolve(browser as unknown as Browser)),
  };
  return { scope, ports, context, browser, browserServer, server };
};
it('true Native factory installs the exact pure-data initializer before creating any page', async () => {
  const h = await nativeSetup();
  const runtime = createNativeCapacityBrowser(
    h.scope,
    new AbortController().signal,
    h.ports,
  );
  await runtime.start();
  await runtime.createActor(1);
  expect(h.context.addInitScript).toHaveBeenCalledExactlyOnceWith(
    installReviewReadinessSlot,
  );
  expect(h.context.addInitScript.mock.invocationCallOrder[0]).toBeLessThan(
    h.context.newPage.mock.invocationCallOrder[0] ?? -1,
  );
  await runtime.close();
  expect(runtime.snapshot().resourcesClosed).toBe(true);
});
it('passive installer rejection cannot become a new browser admission failure', async () => {
  const h = await nativeSetup();
  h.context.addInitScript.mockRejectedValueOnce(
    new Error('synthetic setup unavailable'),
  );
  const runtime = createNativeCapacityBrowser(
    h.scope,
    new AbortController().signal,
    h.ports,
  );
  await runtime.start();
  expect((await runtime.createActor(1)).actorIndex).toBe(1);
  await runtime.close();
});

import { createCapacityReviewReadinessObservation } from '../../scripts/concurrency/capacity-review-readiness-observation';
it('true Native abort closes independently of the diagnostic opportunity and cancellation drains honestly', async () => {
  const h = await nativeSetup(),
    signal = new AbortController();
  const runtime = createNativeCapacityBrowser(h.scope, signal.signal, h.ports);
  await runtime.start();
  const actor = await runtime.createActor(1);
  let cancel!: (error: Error) => void;
  const evaluate = vi.fn(
    () =>
      new Promise((_, reject) => {
        cancel = reject;
      }),
  );
  Object.assign(actor.page, {
    evaluate,
    url: () =>
      h.scope.appUrl + '/app/chapters/21000000-0000-0000-0000-000000000003',
  });
  h.browser.close.mockImplementationOnce(() => {
    cancel(new Error('synthetic Native cancellation'));
    return Promise.resolve();
  });
  const owner = createCapacityReviewReadinessObservation(
    h.scope,
    signal.signal,
  );
  owner.register(actor);
  owner.observe(1, {
    phase: 'SECTION_COUNT',
    state: 'FAILED',
    sectionOrdinal: 0,
  });
  signal.abort();
  expect(h.browser.close).toHaveBeenCalledTimes(1);
  owner.stopAccepting();
  await owner.beforeClose();
  await runtime.close();
  await owner.finish(
    { directory: 'synthetic', write: () => Promise.resolve() },
    runtime.snapshot().resourcesClosed,
  );
  expect(owner.snapshot()).toMatchObject({
    ui: {
      collection: 'UNAVAILABLE',
      outcome: 'ASYNC_REJECTED',
      signalAborted: true,
    },
    drained: true,
    pendingAtSeal: 0,
    closed: true,
  });
});

import { selectReviewSubtopic } from '../e2e/helpers/review-card-walk';
import type { ReviewObservation } from '../../scripts/concurrency/capacity-student-review-diagnostics';

it.each([0, 2])(
  'the original count caller preserves count %i before its unchanged sentinel',
  async (actual) => {
    const events: ReviewObservation[] = [];
    const locator = {
      _apiName: 'Locator',
      _expect: vi.fn(() =>
        Promise.resolve({
          matches: false,
          received: { value: actual },
          log: [],
          timedOut: true,
        }),
      ),
      toString: () => 'synthetic-private-locator',
    };
    const page = {
      getByRole: () => ({ getByRole: () => locator }),
    } as unknown as import('@playwright/test').Page;
    await expect(
      selectReviewSubtopic(page, '3-1', (event) => events.push(event)),
    ).rejects.toThrow('LEARNING_EXPERIENCE_SUBTOPIC_BUTTON_NOT_UNIQUE');
    expect(locator._expect).toHaveBeenCalledTimes(1);
    expect(
      events.find(
        (event) => event.phase === 'SECTION_COUNT' && event.state === 'FAILED',
      )?.matcher,
    ).toMatchObject({
      collection: 'OBSERVED',
      kind: 'TO_HAVE_COUNT',
      actual,
      expected: 1,
    });
  },
);

import { reviewCardCountWitness } from '../e2e/helpers/review-card-count-witness';
import { createStudentReviewDiagnostics } from '../../scripts/concurrency/capacity-student-review-diagnostics';

it.each(['NO_RECEIVED', 'PAGE_CLOSED'])(
  'the real matcher caller keeps %s unavailable and the sentinel unchanged',
  async (kind) => {
    const events: ReviewObservation[] = [];
    const locator = {
      _apiName: 'Locator',
      _expect: vi.fn(() =>
        kind === 'PAGE_CLOSED'
          ? Promise.reject(new Error('synthetic-private-page-closed'))
          : Promise.resolve({
              matches: false,
              received: undefined,
              log: [],
              timedOut: true,
            }),
      ),
      toString: () => 'synthetic-private-locator',
    };
    const page = {
      getByRole: () => ({ getByRole: () => locator }),
    } as unknown as import('@playwright/test').Page;
    await expect(
      selectReviewSubtopic(page, '3-1', (event) => events.push(event)),
    ).rejects.toThrow('LEARNING_EXPERIENCE_SUBTOPIC_BUTTON_NOT_UNIQUE');
    expect(locator._expect).toHaveBeenCalledTimes(1);
    const witness = events.find(
      (event) => event.phase === 'SECTION_COUNT' && event.state === 'FAILED',
    )?.matcher;
    expect(witness).toMatchObject({
      collection: 'UNOBSERVED',
      actual: null,
      expected: null,
      reason: kind === 'PAGE_CLOSED' ? 'NO_MATCHER_RESULT' : 'INVALID_COUNT',
    });
    expect(JSON.stringify(events)).not.toMatch(
      /synthetic-private|message|stack|locator/u,
    );
  },
);

it('the witness reads only named data descriptors, rejecting proxy/getter/invalid shapes without exposing errors', () => {
  const getter = vi.fn(() => {
    throw Error('synthetic-private');
  });
  const result = { name: 'toHaveCount', pass: false, actual: 2, expected: 1 };
  const error = Object.defineProperties(new Error('synthetic-private'), {
    matcherResult: { value: result },
    token: { get: getter },
  });
  Object.defineProperty(result, 'payload', { get: getter });
  expect(reviewCardCountWitness(error)).toMatchObject({
    collection: 'OBSERVED',
    actual: 2,
  });
  const diagnostic = createStudentReviewDiagnostics(1);
  diagnostic.observe({
    phase: 'SECTION_COUNT',
    state: 'FAILED',
    matcher: reviewCardCountWitness(error),
  });
  const recorded = diagnostic.seal();
  expect(recorded).toMatchObject({
    collection: 'OBSERVED',
    firstFailure: {
      matcher: { collection: 'OBSERVED', actual: 2, expected: 1 },
    },
  });
  expect(JSON.stringify(recorded)).not.toContain('synthetic-private');
  const getMatcher = Object.defineProperty({}, 'matcherResult', {
    get: getter,
  });
  const getActual = {
    matcherResult: Object.defineProperty(
      { name: 'toHaveCount', pass: false },
      'actual',
      { get: getter },
    ),
  };
  const trap = vi.fn(() => {
    throw Error('synthetic-private');
  });
  for (const value of [
    getMatcher,
    getActual,
    new Proxy({}, { getOwnPropertyDescriptor: trap }),
    { matcherResult: new Proxy({}, { getOwnPropertyDescriptor: trap }) },
  ])
    expect(reviewCardCountWitness(value)).toMatchObject({
      collection: 'UNOBSERVED',
      reason: 'UNSAFE_SHAPE',
    });
  expect(getter).not.toHaveBeenCalled();
  expect(trap).not.toHaveBeenCalled();
  for (const actual of [-1, NaN, Infinity, 0.5, 65536, '0', null])
    expect(
      reviewCardCountWitness({ matcherResult: { ...result, actual } }),
    ).toMatchObject({ reason: 'INVALID_COUNT' });
  expect(
    reviewCardCountWitness({ matcherResult: { ...result, expected: 2 } }),
  ).toMatchObject({ reason: 'INVALID_COUNT' });
  expect(
    reviewCardCountWitness({
      matcherResult: { ...result, name: 'toHaveText' },
    }),
  ).toMatchObject({ reason: 'WRONG_MATCHER' });
  expect(
    reviewCardCountWitness({ matcherResult: { ...result, pass: true } }),
  ).toMatchObject({ reason: 'WRONG_MATCHER' });
});

it('optional observers cannot change the original caller sentinel or cause extra locator commands', async () => {
  const locator = {
    _apiName: 'Locator',
    _expect: vi.fn(() =>
      Promise.resolve({
        matches: false,
        received: { value: 0 },
        log: [],
        timedOut: true,
      }),
    ),
    toString: () => 'private',
  };
  const page = {
    getByRole: () => ({ getByRole: () => locator }),
  } as unknown as import('@playwright/test').Page;
  await expect(
    selectReviewSubtopic(page, '3-1', () => {
      throw Error('diagnostic-only');
    }),
  ).rejects.toThrow('LEARNING_EXPERIENCE_SUBTOPIC_BUTTON_NOT_UNIQUE');
  expect(locator._expect).toHaveBeenCalledTimes(1);
  expect(locator._expect.mock.calls[0]).toMatchObject([
    'to.have.count',
    { expectedNumber: 1, timeout: 5000, isNot: false },
  ]);
});

const safeView = () => ({
  route: 'CHAPTER',
  slot: null,
  navCount: 0,
  targetCount: 0,
  targetVisible: false,
  loading: true,
  error: false,
  locked: false,
  preparing: false,
  reader: false,
});
const failureFixture = (evaluate: () => Promise<unknown>, closed = false) => {
  const controller = new AbortController();
  const page = Object.assign(new EventEmitter(), {
    url: () =>
      'http://127.0.0.1:58373/app/chapters/00000000-0000-0000-0000-000000000003',
    isClosed: () => closed,
    evaluate: vi.fn(evaluate),
  });
  const owner = createCapacityReviewReadinessObservation(
    { appUrl: 'http://127.0.0.1:58373', supabaseUrl: 'http://127.0.0.1:58321' },
    controller.signal,
  );
  owner.register({
    actorIndex: 1,
    page: page as unknown as import('@playwright/test').Page,
  });
  const write = vi.fn<(name: string, value: unknown) => Promise<void>>(() =>
    Promise.resolve(),
  );
  return {
    owner,
    page,
    controller,
    write,
    journal: { directory: 'synthetic', write },
  };
};
it.each([
  'PRECHECK_REJECTED',
  'SYNC_THROW',
  'ASYNC_REJECTED',
  'VIEW_INVALID',
  'OBSERVED',
] as const)(
  'the one existing UI read records %s without changing the opportunity',
  async (outcome) => {
    const h = failureFixture(() => {
      if (outcome === 'SYNC_THROW') throw Error('private-evaluate');
      if (outcome === 'ASYNC_REJECTED')
        return Promise.reject(Error('private-evaluate'));
      return Promise.resolve(
        outcome === 'VIEW_INVALID' ? { payload: 'private' } : safeView(),
      );
    }, outcome === 'PRECHECK_REJECTED');
    h.owner.observe(1, {
      phase: 'SECTION_COUNT',
      state: 'FAILED',
      sectionOrdinal: 0,
    });
    await h.owner.beforeClose();
    await h.owner.finish(h.journal, true);
    expect(h.owner.snapshot()?.ui).toMatchObject({
      outcome,
      collection: outcome === 'OBSERVED' ? 'OBSERVED' : 'UNAVAILABLE',
      signalAborted: false,
      pageClosed: outcome === 'PRECHECK_REJECTED',
    });
    expect(h.page.evaluate).toHaveBeenCalledTimes(
      outcome === 'PRECHECK_REJECTED' ? 0 : 1,
    );
    expect(h.write.mock.calls.map(([name]) => name).sort()).toEqual([
      'student-review-readiness',
      'student-review-ui-state-stream',
    ]);
    expect(JSON.stringify(h.owner.snapshot())).not.toContain('private');
  },
);
it('main-frame generation changes and failed close retain separate outcomes and seal late callbacks', async () => {
  let release!: (value: unknown) => void;
  const h = failureFixture(
    () =>
      new Promise((resolve) => {
        release = resolve;
      }),
  );
  h.owner.observe(1, {
    phase: 'SECTION_COUNT',
    state: 'FAILED',
    sectionOrdinal: 0,
  });
  h.page.emit('framenavigated');
  release(safeView());
  await h.owner.beforeClose();
  await h.owner.finish(h.journal, true);
  expect(h.owner.snapshot()?.ui.outcome).toBe('GENERATION_CHANGED');
  const pending = failureFixture(
    () =>
      new Promise((resolve) => {
        release = resolve;
      }),
  );
  pending.owner.observe(1, {
    phase: 'SECTION_COUNT',
    state: 'FAILED',
    sectionOrdinal: 0,
  });
  await pending.owner.finish(pending.journal, false);
  expect(pending.owner.snapshot()).toMatchObject({
    closed: false,
    pendingAtSeal: 1,
    ui: { outcome: 'PENDING_AT_SEAL' },
  });
  const sealed = pending.owner.snapshot();
  release(safeView());
  await Promise.resolve();
  await Promise.resolve();
  expect(pending.owner.snapshot()).toEqual(sealed);
});
