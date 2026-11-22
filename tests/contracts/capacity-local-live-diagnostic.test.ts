import { randomUUID } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { syntheticSecrets } from './helpers/whole-site-functional';
import {
  createCapacityProtocolActor,
  createLocalDiagnosticProtocolActor,
  isLocalDiagnosticProtocolClient,
} from '../../scripts/concurrency/capacity-protocol';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '../../src/types/database';
import { capacityFixture } from './helpers/whole-site-capacity';
import { parseCapacityScope } from '../../scripts/concurrency/capacity-scope';
import { capacityGameActor } from '../../scripts/concurrency/capacity-game';
import {
  runLocalDiagnosticLiveGame,
  type LocalDiagnosticLiveOptions,
} from '../../scripts/concurrency/capacity-local-live-game';
import type { CapacityPrivateActor } from '../../scripts/concurrency/capacity-private-plan';
const required = <T>(value: T | null | undefined): T => {
  if (value === null || value === undefined)
    throw new Error('SYNTHETIC_FIXTURE_MISSING');
  return value;
};
const identity = (index: number): CapacityPrivateActor => ({
  alias:
    index === 0
      ? 'T1'
      : index === 60
        ? 'R1'
        : `REG60_${String(index).padStart(2, '0')}`,
  account: `synthetic${String(index)}`,
  email: `synthetic${String(index)}@colorplay.test`,
  password: 'AaSynthetic1',
  displayName: '合成',
  userId: randomUUID(),
  role: index === 0 ? 'teacher' : 'student',
});
const actor = (
  index: number,
  subject = identity(index),
  transport?: typeof fetch,
) =>
  createLocalDiagnosticProtocolActor(
    syntheticSecrets.anonKey,
    subject,
    index,
    new AbortController().signal,
    () => randomUUID(),
    { transport: transport ?? (() => Promise.resolve(Response.json([]))) },
  );
describe('Local Live diagnostic factory identity', () => {
  it('admits the real non-member R1 at index60 without making a 61st active actor', async () => {
    const outsider = actor(60);
    expect(outsider.actorIndex).toBe(60);
    expect(outsider.identity.alias).toBe('R1');
    await outsider.close();
  });
});

it('dispatches a valid Local cohort through the original Live repository and retains its failure/diagnostic', async () => {
  const calls: string[] = [];
  const transport: typeof fetch = (input) => {
    calls.push(
      typeof input === 'string'
        ? input
        : input instanceof URL
          ? input.href
          : input.url,
    );
    return Promise.resolve(
      Response.json({ message: 'LIVE_SESSION_NOT_FOUND' }, { status: 404 }),
    );
  };
  const clients = [actor(0, identity(0), transport), actor(1), actor(2)];
  const outsider = actor(60);
  const write = vi
    .fn<(name: string, value: unknown) => Promise<void>>()
    .mockResolvedValue(undefined);
  try {
    await expect(
      runLocalDiagnosticLiveGame({
        actors: clients.map((a) => capacityGameActor(a)),
        outsider: capacityGameActor(outsider),
        classroomId: randomUUID(),
        journal: { directory: '/synthetic', write },
        signal: new AbortController().signal,
      }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect(calls).toEqual([
      'http://127.0.0.1:58321/rest/v1/rpc/list_live_section_options',
    ]);
    expect(write).toHaveBeenCalledTimes(1);
    expect(write.mock.calls[0]?.[0]).toBe('capacity-live-diagnostics');
  } finally {
    await Promise.all([...clients, outsider].map((a) => a.close()));
  }
});

it.each([
  { ...identity(60), alias: 'REG60_60' },
  { ...identity(60), role: 'teacher' as const },
  { ...identity(60), userId: null },
  { ...identity(60), userId: 'not-a-uuid' },
])('rejects invalid outsider identity at construction', (subject) => {
  expect(() => actor(60, subject)).toThrow('CAPACITY_EVIDENCE_INVALID');
});
it('keeps all original active indices and client object provenance separate from Native', async () => {
  const a = actor(59);
  const outsider = actor(60);
  const f = await capacityFixture();
  const native = createCapacityProtocolActor(
    parseCapacityScope(f.input, f.proof),
    syntheticSecrets.anonKey,
    identity(1),
    1,
    new AbortController().signal,
    () => randomUUID(),
    { transport: () => Promise.resolve(Response.json([])) },
  );
  try {
    expect(isLocalDiagnosticProtocolClient(a.client, 59)).toBe(true);
    expect(isLocalDiagnosticProtocolClient(a.client, 60)).toBe(false);
    expect(isLocalDiagnosticProtocolClient(outsider.client, 60)).toBe(true);
    expect(isLocalDiagnosticProtocolClient(native.client, 1)).toBe(false);
    const prototype: unknown = Object.getPrototypeOf(a.client);
    if (prototype !== null && typeof prototype !== 'object')
      throw new Error('SYNTHETIC_PROTOTYPE_INVALID');
    const copied: unknown = Object.create(
      prototype,
      Object.getOwnPropertyDescriptors(a.client),
    );
    expect(isLocalDiagnosticProtocolClient(copied, 59)).toBe(false);
    expect(() => actor(61)).toThrow('CAPACITY_EVIDENCE_INVALID');
  } finally {
    await Promise.all([a, outsider, native].map((value) => value.close()));
  }
});

const cohort = () => {
  let calls = 0;
  const transport: typeof fetch = () => {
    calls++;
    return Promise.resolve(
      Response.json({ message: 'LIVE_SESSION_NOT_FOUND' }, { status: 404 }),
    );
  };
  const clients = [
    actor(0, identity(0), transport),
    actor(1, identity(1), transport),
    actor(2, identity(2), transport),
  ];
  const outsider = actor(60, identity(60), transport);
  const write = vi
    .fn<(name: string, value: unknown) => Promise<void>>()
    .mockResolvedValue(undefined);
  const controller = new AbortController();
  return {
    options: {
      actors: clients.map((value) => capacityGameActor(value)),
      outsider: capacityGameActor(outsider),
      classroomId: randomUUID(),
      journal: { directory: '/synthetic', write },
      signal: controller.signal,
    },
    calls: () => calls,
    controller,
    write,
    close: () =>
      Promise.all([...clients, outsider].map((value) => value.close())),
  };
};
it.each([
  'active-page',
  'outsider-page',
  'missing-client-brand',
  'outsider-index',
  'duplicate-active-index',
  'too-few',
  'too-many',
  'extra-origin',
  'copied-scope',
  'invalid-classroom',
  'aborted',
])('rejects %s before any HTTP or Live gate', async (kind) => {
  const f = cohort();
  let options: LocalDiagnosticLiveOptions = f.options;
  if (kind === 'active-page')
    Object.defineProperty(options.actors[0], 'page', { value: {} });
  if (kind === 'outsider-page')
    Object.defineProperty(options.outsider, 'page', { value: {} });
  if (kind === 'missing-client-brand')
    options = {
      ...options,
      actors: options.actors.map((value, index) =>
        index
          ? value
          : {
              ...value,
              client: createClient<Database>(
                'http://127.0.0.1:58321',
                syntheticSecrets.anonKey,
              ),
            },
      ),
    };
  if (kind === 'outsider-index')
    options = { ...options, outsider: { ...options.outsider, actorIndex: 1 } };
  if (kind === 'duplicate-active-index')
    options = {
      ...options,
      actors: [
        required(options.actors[0]),
        required(options.actors[1]),
        required(options.actors[1]),
      ],
    };
  if (kind === 'too-few')
    options = { ...options, actors: options.actors.slice(0, 2) };
  if (kind === 'too-many')
    options = {
      ...options,
      actors: Array.from({ length: 61 }, () => required(options.actors[0])),
    };
  if (kind === 'extra-origin')
    Object.defineProperty(options, 'origin', {
      value: 'https://synthetic.invalid',
      enumerable: true,
    });
  if (kind === 'copied-scope')
    Object.defineProperty(options, 'scope', { value: {}, enumerable: true });
  if (kind === 'invalid-classroom')
    options = { ...options, classroomId: 'not-a-uuid' };
  if (kind === 'aborted') f.controller.abort();
  try {
    await expect(runLocalDiagnosticLiveGame(options)).rejects.toThrow(
      'CAPACITY_EVIDENCE_INVALID',
    );
    expect(f.calls()).toBe(0);
    expect(f.write).not.toHaveBeenCalled();
  } finally {
    await f.close();
  }
});
