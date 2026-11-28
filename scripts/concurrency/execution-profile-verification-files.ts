import {
  constants,
  fstatSync,
  lstatSync,
  openSync,
  readSync,
  realpathSync,
  closeSync,
  type BigIntStats,
} from 'node:fs';
import { join, resolve } from 'node:path';
import {
  linuxClosureNames,
  ROOT_RUNTIME_DIRECTORY,
  rootHelperFailure,
} from './root-helper-contracts';

export type VerificationStage = 'METADATA' | 'HELPERS';
export type VerificationReadResult =
  | { status: 'fulfilled'; value: string }
  | { status: 'rejected'; reason: unknown };
export type VerificationBatchReader = (
  stage: VerificationStage,
  signal: AbortSignal,
) => readonly VerificationReadResult[];
export interface VerificationFileIdentity {
  regular: boolean;
  dev: bigint;
  ino: bigint;
  mode: bigint;
  uid: bigint;
  nlink: bigint;
  size: bigint;
  mtimeNs: bigint;
  ctimeNs: bigint;
}
export interface VerificationFilePorts {
  platform: string;
  uid: () => number | undefined;
  realpath: (path: string) => string;
  open: (path: string, flags: number) => number;
  fstat: (fd: number) => VerificationFileIdentity;
  lstat: (path: string) => VerificationFileIdentity;
  read: (fd: number, buffer: Buffer, offset: number, length: number) => number;
  close: (fd: number) => void;
}
const validStage = (value: unknown): value is VerificationStage =>
  value === 'METADATA' || value === 'HELPERS';

const identity = (s: BigIntStats): VerificationFileIdentity => ({
  regular: s.isFile(),
  dev: s.dev,
  ino: s.ino,
  mode: s.mode,
  uid: s.uid,
  nlink: s.nlink,
  size: s.size,
  mtimeNs: s.mtimeNs,
  ctimeNs: s.ctimeNs,
});
const nativePorts: VerificationFilePorts = {
  platform: process.platform,
  uid: () => process.getuid?.(),
  realpath: realpathSync,
  open: openSync,
  fstat: (fd) => identity(fstatSync(fd, { bigint: true })),
  lstat: (path) => identity(lstatSync(path, { bigint: true })),
  read: (fd, buffer, offset, length) =>
    readSync(fd, buffer, offset, length, null),
  close: closeSync,
};
const same = (a: VerificationFileIdentity, b: VerificationFileIdentity) =>
  (
    [
      'regular',
      'dev',
      'ino',
      'mode',
      'uid',
      'nlink',
      'size',
      'mtimeNs',
      'ctimeNs',
    ] as const
  ).every((k) => a[k] === b[k]);
const need = (v: unknown) => {
  if (!v) rootHelperFailure();
};
const metadataNames = [
  'execution-profile.json',
  'execution-profile-helper-closure.json',
] as const;
/** Only profile verification files. No path/root selector, cache or retained FD.
 * Sync syscalls cannot be interrupted by an abort timer on this same Node loop.
 * Caps bound bytes/count, not wall time. After/path checks strengthen old IO.
 */
export const createVerificationBatchReader =
  (ports: VerificationFilePorts = nativePorts): VerificationBatchReader =>
  (stage, signal) => {
    need(ports.platform === 'linux' && !signal.aborted);
    need(validStage(stage));
    const names = stage === 'METADATA' ? metadataNames : linuxClosureNames;
    const maximum = stage === 'METADATA' ? 32768 : 131072;
    const read = (name: string): string => {
      let fd: number | undefined,
        failed = false,
        error: unknown,
        value = '';
      try {
        need(!signal.aborted);
        const path = join(ROOT_RUNTIME_DIRECTORY, name);
        need(ports.realpath(path) === resolve(path));
        fd = ports.open(
          path,
          constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK,
        );
        const before = ports.fstat(fd),
          uid = ports.uid();
        need(uid !== undefined && before.regular && before.uid === BigInt(uid));
        need(
          (before.mode & 0o777n) === 0o600n &&
            before.nlink === 1n &&
            before.size >= 0n &&
            before.size <= BigInt(maximum),
        );
        const buffer = Buffer.alloc(Number(before.size) + 1);
        let bytes = 0,
          eof = false;
        while (bytes < buffer.length) {
          need(!signal.aborted);
          const count = ports.read(fd, buffer, bytes, buffer.length - bytes);
          need(
            Number.isInteger(count) &&
              count >= 0 &&
              count <= buffer.length - bytes,
          );
          if (count === 0) {
            eof = true;
            break;
          }
          bytes += count;
        }
        need(eof && bytes === Number(before.size));
        need(same(before, ports.fstat(fd)));
        need(
          ports.realpath(path) === resolve(path) &&
            same(before, ports.lstat(path)),
        );
        need(!signal.aborted);
        value = new TextDecoder('utf-8', { fatal: true }).decode(
          buffer.subarray(0, bytes),
        );
      } catch (reason) {
        failed = true;
        error = reason;
      } finally {
        if (fd !== undefined) {
          try {
            ports.close(fd);
          } catch (reason) {
            if (!failed) {
              failed = true;
              error = reason;
            }
          }
        }
      }
      if (failed) throw error;
      need(!signal.aborted);
      return value;
    };
    return names.map((name): VerificationReadResult => {
      try {
        return { status: 'fulfilled', value: read(name) };
      } catch (reason) {
        return { status: 'rejected', reason };
      }
    });
  };
export const readProfileVerificationBatch = createVerificationBatchReader();
