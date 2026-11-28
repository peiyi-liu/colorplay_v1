import { expect, it, vi } from 'vitest';
import { join } from 'node:path';
import { loadExecutionProfileRuntime } from '../../scripts/concurrency/execution-profile-runtime';
import {
  linuxClosureNames,
  ROOT_RUNTIME_DIRECTORY,
  rootBytesSha256,
} from '../../scripts/concurrency/root-helper-contracts';
import { syntheticLinuxRuntime } from './helpers/whole-site-linux-runtime';

it('actual profile caller uses the closed fresh metadata and helper batches on every verification', async () => {
  const f = syntheticLinuxRuntime();
  const read = vi.fn((path: string) => Promise.resolve(f.files[path] ?? ''));
  const readVerificationBatch = vi.fn((stage: 'METADATA' | 'HELPERS') =>
    (stage === 'METADATA'
      ? ['execution-profile.json', 'execution-profile-helper-closure.json']
      : linuxClosureNames
    ).map((name) => ({
      status: 'fulfilled' as const,
      value: f.files[join(ROOT_RUNTIME_DIRECTORY, name)] ?? '',
    })),
  );
  const io = {
    platform: 'linux',
    read,
    readVerificationBatch,
    execute: (_helper: string, args: readonly string[]) =>
      Promise.resolve({
        sourceRevision: args[0],
        challenge: args[2],
        observed: {
          host: f.profile.host,
          identity: f.profile.identity,
          backend: f.profile.backend,
        },
      }),
  };
  const runtime = await loadExecutionProfileRuntime(
    {
      sourceRevision: 'a'.repeat(40),
      profileSha256: f.profileSha,
      descriptor: { helperClosureSha256: rootBytesSha256(f.closure) },
      databaseIdentitySha256: f.profile.identity.databaseIdentitySha256,
      helperHashes: f.hashes,
    },
    io,
    new AbortController().signal,
  );
  if (!runtime) throw Error('EXPECTED_LINUX_PROFILE');
  read.mockClear();
  readVerificationBatch.mockClear();
  await runtime.verify();
  await runtime.verify();
  expect(readVerificationBatch.mock.calls.map(([stage]) => stage)).toEqual([
    'METADATA',
    'HELPERS',
    'METADATA',
    'HELPERS',
  ]);
  expect(read).not.toHaveBeenCalled();
  f.files[join(ROOT_RUNTIME_DIRECTORY, linuxClosureNames[0])] = 'CHANGED';
  await expect(runtime.verify()).rejects.toThrow('ROOT_HELPER_INVALID');
});

import { constants } from 'node:fs';
import * as configModule from '../../scripts/concurrency/capacity-config';
import {
  loadCapacityRuntime,
  type CapacityRuntimeIo,
} from '../../scripts/concurrency/capacity-runtime';
import {
  createVerificationBatchReader,
  readProfileVerificationBatch,
  type VerificationFileIdentity,
  type VerificationFilePorts,
} from '../../scripts/concurrency/execution-profile-verification-files';

const fileFixture = () => {
  const names = [
    'execution-profile.json',
    'execution-profile-helper-closure.json',
    ...linuxClosureNames,
  ];
  const entries = new Map(
    names.map((name, i) => [
      join(ROOT_RUNTIME_DIRECTORY, name),
      {
        fd: i + 1,
        body: Buffer.from('approved-' + name),
      },
    ]),
  );
  const positions = new Map<number, number>();
  const stat = (fd: number): VerificationFileIdentity => {
    const entry = [...entries.values()].find((v) => v.fd === fd);
    if (!entry) throw Error('SYNTHETIC_FD');
    return {
      regular: true,
      dev: 1n,
      ino: BigInt(fd),
      mode: 0o100600n,
      uid: 1001n,
      nlink: 1n,
      size: BigInt(entry.body.length),
      mtimeNs: 1n,
      ctimeNs: 1n,
    };
  };
  const ports: VerificationFilePorts = {
    platform: 'linux',
    uid: () => 1001,
    realpath: vi.fn((path: string) => path),
    open: vi.fn((path: string, flags: number) => {
      expect(flags).toBe(
        constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK,
      );
      const entry = entries.get(path);
      if (!entry) throw Error('SYNTHETIC_MISSING');
      positions.set(entry.fd, 0);
      return entry.fd;
    }),
    fstat: vi.fn(stat),
    lstat: vi.fn((path: string) => {
      const entry = entries.get(path);
      if (!entry) throw Error('SYNTHETIC_MISSING');
      return stat(entry.fd);
    }),
    read: vi.fn(
      (fd: number, buffer: Buffer, offset: number, length: number) => {
        const entry = [...entries.values()].find((v) => v.fd === fd);
        if (!entry) throw Error('SYNTHETIC_FD');
        const position = positions.get(fd) ?? 0;
        const count = Math.min(length, entry.body.length - position);
        entry.body.copy(buffer, offset, position, position + count);
        positions.set(fd, position + count);
        return count;
      },
    ),
    close: vi.fn((fd: number) => {
      positions.delete(fd);
    }),
  };
  return {
    ports,
    entries,
    positions,
    names,
    reader: createVerificationBatchReader(ports),
  };
};
const signal = () => new AbortController().signal;

it('opens exactly the fixed2+14 paths afresh, reads EOF, verifies identities and closes every descriptor', () => {
  const f = fileFixture();
  for (let i = 0; i < 2; i++) {
    for (const stage of ['METADATA', 'HELPERS'] as const) {
      const values = f.reader(stage, signal());
      expect(values.every((r) => r.status === 'fulfilled')).toBe(true);
    }
  }
  expect(vi.mocked(f.ports.open).mock.calls.map(([p]) => p)).toEqual(
    [...f.names, ...f.names].map((n) => join(ROOT_RUNTIME_DIRECTORY, n)),
  );
  expect(f.ports.fstat).toHaveBeenCalledTimes(64);
  expect(f.ports.lstat).toHaveBeenCalledTimes(32);
  expect(f.ports.close).toHaveBeenCalledTimes(32);
  expect(f.positions.size).toBe(0);
  expect(() => {
    Reflect.apply(f.reader, undefined, ['OTHER', signal()]);
  }).toThrow('ROOT_HELPER_INVALID');
});

it.each(['regular', 'owner', 'mode', 'links', 'cap', 'missing', 'symlink'])(
  'rejects unsafe %s before reading while still settling the fixed metadata set',
  (kind) => {
    const f = fileFixture(),
      stat = f.ports.fstat;
    const changes: Partial<VerificationFileIdentity> =
      kind === 'regular'
        ? { regular: false }
        : kind === 'owner'
          ? { uid: 1002n }
          : kind === 'mode'
            ? { mode: 0o100644n }
            : kind === 'links'
              ? { nlink: 2n }
              : kind === 'cap'
                ? { size: 32769n }
                : {};
    f.ports.fstat = (fd) => (fd === 1 ? { ...stat(fd), ...changes } : stat(fd));
    if (kind === 'missing')
      f.entries.delete(join(ROOT_RUNTIME_DIRECTORY, f.names[0] ?? ''));
    if (kind === 'symlink')
      f.ports.realpath = (p) =>
        p.endsWith('/execution-profile.json') ? p + '/elsewhere' : p;
    const values = f.reader('METADATA', signal());
    expect(values[0]?.status).toBe('rejected');
    expect(values[1]?.status).toBe('fulfilled');
    expect(vi.mocked(f.ports.read).mock.calls.every(([fd]) => fd !== 1)).toBe(
      true,
    );
    expect(f.positions.size).toBe(0);
  },
);

it.each([
  'short',
  'growth',
  'after-stat',
  'path-identity',
  'path-replaced',
  'read-error',
  'close-error',
])(
  'rejects %s and retains primary errors with all owned descriptors closed',
  (kind) => {
    const f = fileFixture(),
      read = f.ports.read,
      stat = f.ports.fstat,
      close = f.ports.close;
    const primary = Error('SYNTHETIC_READ'),
      closing = Error('SYNTHETIC_CLOSE');
    let stats = 0,
      paths = 0;
    if (kind === 'short')
      f.ports.read = (fd, ...args) => (fd === 1 ? 0 : read(fd, ...args));
    if (kind === 'growth')
      f.ports.read = (fd, buffer, offset, length) =>
        fd === 1 ? length : read(fd, buffer, offset, length);
    if (kind === 'after-stat')
      f.ports.fstat = (fd) =>
        fd === 1 && ++stats === 2 ? { ...stat(fd), mtimeNs: 2n } : stat(fd);
    if (kind === 'path-identity')
      f.ports.lstat = (p) =>
        p.endsWith('/execution-profile.json')
          ? { ...stat(1), ino: 99n }
          : stat(2);
    if (kind === 'path-replaced')
      f.ports.realpath = (p) =>
        p.endsWith('/execution-profile.json') && ++paths === 2
          ? p + '/different'
          : p;
    if (kind === 'read-error')
      f.ports.read = (fd, ...args) => {
        if (fd === 1) throw primary;
        return read(fd, ...args);
      };
    if (kind === 'read-error' || kind === 'close-error')
      f.ports.close = (fd) => {
        close(fd);
        if (fd === 1) throw closing;
      };
    const values = f.reader('METADATA', signal());
    expect(values[0]?.status).toBe('rejected');
    expect(values[1]?.status).toBe('fulfilled');
    if (kind === 'read-error' || kind === 'close-error')
      expect(values[0]).toEqual({
        status: 'rejected',
        reason: kind === 'read-error' ? primary : closing,
      });
    expect(f.positions.size).toBe(0);
    expect(close).toHaveBeenCalledTimes(2);
  },
);

it('handles bounded partial reads and observes abort between synchronous operations, never promising timer preemption', () => {
  const f = fileFixture(),
    read = f.ports.read;
  f.ports.read = (fd, buffer, offset, length) =>
    read(fd, buffer, offset, Math.min(length, 1));
  expect(
    f.reader('METADATA', signal()).every((r) => r.status === 'fulfilled'),
  ).toBe(true);
  const controller = new AbortController();
  controller.abort();
  const aborted = fileFixture();
  expect(() => aborted.reader('METADATA', controller.signal)).toThrow(
    'ROOT_HELPER_INVALID',
  );
  expect(aborted.ports.open).not.toHaveBeenCalled();
  const mid = fileFixture(),
    midController = new AbortController(),
    midRead = mid.ports.read;
  mid.ports.read = (...args) => {
    const result = midRead(...args);
    midController.abort();
    return result;
  };
  expect(
    mid
      .reader('METADATA', midController.signal)
      .every((r) => r.status === 'rejected'),
  ).toBe(true);
  expect(mid.ports.open).toHaveBeenCalledTimes(1);
  expect(mid.ports.close).toHaveBeenCalledTimes(1);
  expect(mid.positions.size).toBe(0);
});

it('actual capacity default wires only this closed capability and never supplements custom IO', async () => {
  const failure = Error('SYNTHETIC_CONFIG_STOP');
  const mock = vi
    .spyOn(configModule, 'loadCapacityConfiguration')
    .mockRejectedValue(failure);
  try {
    await expect(loadCapacityRuntime('synthetic', signal())).rejects.toThrow();
    expect(mock.mock.calls[0]?.[1].readVerificationBatch).toBe(
      readProfileVerificationBatch,
    );
    const custom: CapacityRuntimeIo = {
      read: () => Promise.reject(failure),
      directory: () => Promise.reject(failure),
      git: () => Promise.reject(failure),
      execute: () => Promise.reject(failure),
    };
    await expect(
      loadCapacityRuntime('synthetic', signal(), custom),
    ).rejects.toThrow();
    expect(mock.mock.calls[1]?.[1]).toBe(custom);
    expect(mock.mock.calls[1]?.[1].readVerificationBatch).toBeUndefined();
  } finally {
    mock.mockRestore();
  }
});

it.each(['ordered-errors', 'abort', 'malformed'] as const)(
  'actual batch caller fails closed for %s without replacing ordered errors',
  async (kind) => {
    const f = syntheticLinuxRuntime(),
      controller = new AbortController();
    const primary = Error('SYNTHETIC_PROFILE'),
      secondary = Error('SYNTHETIC_CLOSURE');
    let broken = false;
    const batch: import('../../scripts/concurrency/execution-profile-verification-files').VerificationBatchReader =
      (stage) => {
        if (broken && stage === 'METADATA' && kind === 'ordered-errors')
          return [
            { status: 'rejected', reason: primary },
            { status: 'rejected', reason: secondary },
          ];
        if (broken && kind === 'malformed') return [];
        if (broken && stage === 'HELPERS' && kind === 'abort')
          controller.abort();
        return (
          stage === 'METADATA'
            ? [
                'execution-profile.json',
                'execution-profile-helper-closure.json',
              ]
            : linuxClosureNames
        ).map((name) => ({
          status: 'fulfilled',
          value: f.files[join(ROOT_RUNTIME_DIRECTORY, name)] ?? '',
        }));
      };
    const read = vi.fn((path: string) => Promise.resolve(f.files[path] ?? ''));
    const runtime = await loadExecutionProfileRuntime(
      {
        sourceRevision: 'a'.repeat(40),
        profileSha256: f.profileSha,
        descriptor: { helperClosureSha256: rootBytesSha256(f.closure) },
        databaseIdentitySha256: f.profile.identity.databaseIdentitySha256,
        helperHashes: f.hashes,
      },
      {
        platform: 'linux',
        read,
        readVerificationBatch: batch,
        execute: (_h, args) =>
          Promise.resolve({
            sourceRevision: args[0],
            challenge: args[2],
            observed: {
              host: f.profile.host,
              identity: f.profile.identity,
              backend: f.profile.backend,
            },
          }),
      },
      controller.signal,
    );
    if (!runtime) throw Error('EXPECTED_LINUX_PROFILE');
    broken = true;
    read.mockClear();
    if (kind === 'ordered-errors')
      await expect(runtime.verify()).rejects.toBe(primary);
    else await expect(runtime.verify()).rejects.toThrow();
    expect(read).not.toHaveBeenCalled();
  },
);
