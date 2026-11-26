import type {
  APIResponse,
  BrowserContext,
  Route,
  Page,
  Request,
} from '@playwright/test';
import { describe, expect, it, vi } from 'vitest';
import {
  createFunctionalStaticTransports,
  observeStaticRoute,
} from '../../scripts/concurrency/functional-static-transport';

import { restrictFunctionalBrowser } from '../../scripts/concurrency/browser-runtime';
import { syntheticScope } from './helpers/whole-site-functional';

const origin = 'http://127.0.0.1:58373';
const approved = ['/assets/index-test.css', '/assets/main-test.js'] as const;
const setup = () => {
  const page = {} as Page;
  const port = createFunctionalStaticTransports(
    origin,
    () => 'student_s2',
    approved,
  );
  port.register(page, 7);
  const request = (
    url = origin + approved[0],
    type = 'stylesheet',
    method = 'GET',
  ) =>
    ({
      frame: () => ({ page: () => page }),
      url: () => url,
      method: () => method,
      resourceType: () => type,
      allHeaders: () => Promise.resolve({}),
    }) as unknown as Request;
  const observe = () => {
    const result = observeStaticRoute(request());
    if (!result) throw Error('MISSING_STATIC_ROUTE');
    return result;
  };
  return { page, port, request, observe };
};
const response = (status = 200) =>
  ({
    status: () => status,
    headers: () => ({
      'content-type': 'text/css; charset=utf-8',
      'content-length': '42',
      'set-cookie': 'PRIVATE_COOKIE',
      location: 'https://private.invalid/SECRET',
    }),
  }) as unknown as APIResponse;

describe('passive same-round static asset route diagnostics', () => {
  it.each(['FETCH', 'FULFILL', 'DISPOSE'] as const)(
    'preserves an actual %s rejection while recording its closed stage',
    async (stage) => {
      const h = setup(),
        observed = h.observe();
      const original = new Error(
        'PRIVATE_REQUEST_TOKEN socket hang up PRIVATE_URL',
      );
      await expect(
        observed.run(stage, () => Promise.reject(original)),
      ).rejects.toBe(original);
      observed.caught(original);
      observed.close();
      const value = h.port.snapshot();
      expect(value.collection).toBe('OBSERVED');
      expect(value.records[0]).toMatchObject({
        pageOrdinal: 7,
        assetOrdinal: 1,
        phase: 'student_s2',
        resourceType: 'STYLESHEET',
        routeClosed: true,
        stages: [
          { stage, state: 'STARTED', errorKind: 'NONE' },
          { stage, state: 'FAILED', errorKind: 'CONNECTION_CLOSED' },
          {
            stage: 'CATCH_ABORT',
            state: 'COMPLETED',
            errorKind: 'CONNECTION_CLOSED',
          },
        ],
      });
      expect(JSON.stringify(value)).not.toMatch(
        /PRIVATE|127\.0\.0\.1|index-test/,
      );
    },
  );
  it('records response metadata and redirect branch without reading bodies or credentials', async () => {
    const h = setup(),
      observed = h.observe();
    const value = await observed.run('FETCH', () =>
      Promise.resolve(response(304)),
    );
    observed.headers(value);
    observed.branch('REDIRECT_BLOCK');
    await observed.run('DISPOSE', () => Promise.resolve());
    observed.close();
    expect(h.port.snapshot().records[0]).toMatchObject({
      status: 304,
      contentType: 'CSS',
      encoding: 'NONE',
      contentLength: 42,
      routeClosed: true,
    });
    expect(JSON.stringify(h.port.snapshot())).not.toMatch(
      /PRIVATE|SECRET|set-cookie|location/,
    );
  });
  it.each([
    [origin + '/assets/not-approved.css', 'stylesheet', 'GET'],
    [origin + approved[0] + '?private=SECRET', 'stylesheet', 'GET'],
    ['https://foreign.invalid/assets/index-test.css', 'stylesheet', 'GET'],
    [origin + approved[0], 'fetch', 'GET'],
    [origin + approved[0], 'stylesheet', 'POST'],
    [origin + approved[1], 'image', 'GET'],
  ])('does not collect an unapproved target %#', (url, type, method) => {
    const h = setup();
    expect(observeStaticRoute(h.request(url, type, method))).toBeUndefined();
    expect(h.port.snapshot().records).toEqual([]);
  });
  it('retains distinct concurrent requests and cannot borrow a preceding response', () => {
    const h = setup(),
      first = h.observe(),
      second = h.observe();
    first.headers(response(200));
    first.close();
    second.caught(Error('timeout SECRET'));
    second.close();
    const rows = h.port.snapshot().records;
    expect(rows.map((r) => r.routeOrdinal)).toEqual([1, 2]);
    expect(rows.map((r) => r.status)).toEqual([200, null]);
  });
  it('reports pending, capped, malformed or late evidence as unavailable without throwing into router', () => {
    const h = setup(),
      observed = h.observe();
    expect(h.port.snapshot().collection).toBe('UNAVAILABLE');
    observed.headers({
      headers: () => {
        throw Error('PRIVATE');
      },
    } as unknown as APIResponse);
    observed.close();
    h.port.seal();
    expect(() => {
      observed.branch('CATCH_ABORT');
    }).not.toThrow();
    expect(h.port.snapshot().collection).toBe('UNAVAILABLE');
    expect(JSON.stringify(h.port.snapshot())).not.toContain('PRIVATE');
    const capped = setup();
    for (let i = 0; i < 2001; i++)
      observeStaticRoute(capped.request())?.close();
    expect(capped.port.snapshot()).toMatchObject({
      collection: 'UNAVAILABLE',
      droppedCount: 1,
    });
    expect(capped.port.snapshot().records).toHaveLength(2000);
  });
});

// Exercise the real router seam: synthetic rejection stands for the captured ERR_FAILED.
it('actual router preserves static FETCH failure and records it before its original abort', async () => {
  const h = setup();
  let handler: ((route: Route) => Promise<void>) | undefined;
  const context = {
    grantPermissions: () => Promise.resolve(),
    route: (_: string, value: typeof handler) => {
      handler = value;
      return Promise.resolve();
    },
    routeWebSocket: () => Promise.resolve(),
  } as unknown as BrowserContext;
  await restrictFunctionalBrowser(context, syntheticScope());
  const route = {
    request: () => h.request(),
    fetch: () => Promise.reject(Error('socket hang up PRIVATE')),
    fulfill: vi.fn(),
    abort: vi.fn(() => Promise.resolve()),
  };
  if (!handler) throw Error('MISSING_ROUTER');
  await handler(route as unknown as Route);
  expect(route.abort).toHaveBeenCalledExactlyOnceWith('failed');
  expect(route.fulfill).not.toHaveBeenCalled();
  expect(h.port.snapshot().records[0]).toMatchObject({
    assetOrdinal: 1,
    pageOrdinal: 7,
    routeClosed: true,
    stages: [
      { stage: 'FETCH', state: 'STARTED' },
      { stage: 'FETCH', state: 'FAILED', errorKind: 'CONNECTION_CLOSED' },
      {
        stage: 'CATCH_ABORT',
        state: 'COMPLETED',
        errorKind: 'CONNECTION_CLOSED',
      },
    ],
  });
  expect(JSON.stringify(h.port.snapshot())).not.toContain('PRIVATE');
});

it.each(['FULFILL', 'DISPOSE'] as const)(
  'actual router keeps a %s failure rejected after a successful fetch',
  async (stage) => {
    const h = setup();
    let handler: ((route: Route) => Promise<void>) | undefined;
    const context = {
      grantPermissions: () => Promise.resolve(),
      route: (_: string, value: typeof handler) => {
        handler = value;
        return Promise.resolve();
      },
      routeWebSocket: () => Promise.resolve(),
    } as unknown as BrowserContext;
    await restrictFunctionalBrowser(context, syntheticScope());
    const fault = () =>
      Promise.reject(Error('Response has been disposed PRIVATE'));
    const dispose = vi.fn(
      stage === 'DISPOSE' ? fault : () => Promise.resolve(),
    );
    const route = {
      request: () => h.request(),
      fetch: vi.fn(() => Promise.resolve({ ...response(), dispose })),
      fulfill: vi.fn(stage === 'FULFILL' ? fault : () => Promise.resolve()),
      abort: vi.fn(() => Promise.resolve()),
    };
    if (!handler) throw Error('MISSING_ROUTER');
    await handler(route as unknown as Route);
    expect(route.fetch).toHaveBeenCalledExactlyOnceWith({
      maxRedirects: 0,
      maxRetries: 0,
      headers: { connection: 'close' },
    });
    expect(dispose).toHaveBeenCalledTimes(1);
    expect(route.abort).toHaveBeenCalledExactlyOnceWith('failed');
    const recorded = h.port.snapshot().records[0];
    expect(recorded).toMatchObject({
      status: 200,
      contentType: 'CSS',
      contentLength: 42,
      routeClosed: true,
    });
    expect(recorded?.stages).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          stage,
          state: 'FAILED',
          errorKind: 'RESPONSE_DISPOSED',
        }),
      ]),
    );
    expect(JSON.stringify(h.port.snapshot())).not.toContain('PRIVATE');
  },
);
