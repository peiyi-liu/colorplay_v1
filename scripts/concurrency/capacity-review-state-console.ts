import { performance } from 'node:perf_hooks';
import type { ConsoleMessage, Frame, Page } from '@playwright/test';
import type { z } from 'zod';
import {
  REVIEW_STATE_CONSOLE_PREFIX,
  reviewStateConsoleEventSchema,
  type reviewReadinessSchema,
} from '../../src/features/learning/lib/review-readiness-diagnostics';
import type { PrivateJournal } from './private-journal';

type State = z.infer<typeof reviewReadinessSchema>;
interface Observation {
  generation: number;
  sequence: number;
  atNodeMs: number;
  state: State;
}
interface Actor {
  generation: number;
  sequence: number;
  navigationPending: boolean;
  accepted: number;
  malformed: number;
  overflow: boolean;
  latest: Observation | null;
  detach(): void;
}

// Captures already-emitted closed diagnostic values. It never evaluates a page,
// changes cancellation, waits for a renderer, or becomes capacity authority.
export const createCapacityReviewStateConsole = (
  appUrl: string,
  signal: AbortSignal,
) => {
  const actors = new Map<number, Actor>();
  let accepting = !signal.aborted;
  let offered = 0;
  let overflow = false;
  let fault = false;
  let written = false;
  let failure: {
    actorIndex: number;
    atNodeMs: number;
    latest: Observation | null;
  } | null = null;
  const stop = () => {
    accepting = false;
  };
  signal.addEventListener('abort', stop, { once: true });
  const register = ({
    actorIndex,
    page,
  }: {
    actorIndex: number;
    page: Page;
  }) => {
    if (!accepting) return;
    if (
      !Number.isInteger(actorIndex) ||
      actorIndex < 0 ||
      actorIndex > 59 ||
      actors.has(actorIndex)
    ) {
      fault = true;
      return;
    }
    const actor: Actor = {
      generation: 0,
      sequence: 0,
      navigationPending: true,
      accepted: 0,
      malformed: 0,
      overflow: false,
      latest: null,
      detach: () => undefined,
    };
    const navigated = (frame?: Frame) => {
      if (!accepting || (frame && frame !== page.mainFrame())) return;
      actor.generation++;
      actor.navigationPending = true;
      actor.latest = null;
    };
    const consoleEvent = (message: ConsoleMessage) => {
      if (!accepting) return;
      try {
        const text = message.text();
        if (!text.startsWith(REVIEW_STATE_CONSOLE_PREFIX)) return;
        if (offered >= 8192) {
          overflow = true;
          return;
        }
        offered++;
        if (
          message.type() !== 'debug' ||
          new URL(page.url()).origin !== appUrl ||
          Buffer.byteLength(text) > 4096
        ) {
          actor.malformed++;
          return;
        }
        const parsed = reviewStateConsoleEventSchema.safeParse(
          JSON.parse(text.slice(REVIEW_STATE_CONSOLE_PREFIX.length)),
        );
        if (
          !parsed.success ||
          (parsed.data.sequence !== actor.sequence + 1 &&
            !(actor.navigationPending && parsed.data.sequence === 1))
        ) {
          actor.malformed++;
          return;
        }
        const event = parsed.data;
        actor.sequence = event.sequence;
        actor.navigationPending = false;
        if (event.kind === 'OVERFLOW') {
          actor.overflow = true;
          return;
        }
        if (
          event.state.chapter &&
          event.state.chapter.epoch !== event.state.epoch
        ) {
          actor.malformed++;
          return;
        }
        actor.accepted++;
        actor.latest = {
          generation: actor.generation,
          sequence: event.sequence,
          atNodeMs: performance.now(),
          state: event.state,
        };
      } catch {
        actor.malformed++;
      }
    };
    actor.detach = () => {
      page.off('console', consoleEvent);
      page.off('framenavigated', navigated);
    };
    actors.set(actorIndex, actor);
    try {
      page.on('console', consoleEvent);
      page.on('framenavigated', navigated);
    } catch {
      fault = true;
      try {
        actor.detach();
      } catch {
        /* Original close still owns all browser resources. */
      }
    }
  };
  const captureFailure = (actorIndex: number) => {
    if (!accepting || failure) return;
    failure = {
      actorIndex,
      atNodeMs: performance.now(),
      latest: structuredClone(actors.get(actorIndex)?.latest ?? null),
    };
  };
  const snapshot = (closed: boolean) => ({
    schemaVersion: 1,
    authority: 'NON_AUTHORITY',
    executionAuthority: 'NONE',
    clock: 'NODE_MONOTONIC',
    collection: fault
      ? 'UNAVAILABLE'
      : !closed ||
          overflow ||
          [...actors.values()].some((a) => a.malformed || a.overflow)
        ? 'PARTIAL'
        : [...actors.values()].some((a) => a.accepted)
          ? 'OBSERVED'
          : 'UNOBSERVED',
    closed,
    offered,
    overflow,
    failure: structuredClone(failure),
    actors: [...actors].map(([actorIndex, actor]) => ({
      actorIndex,
      generation: actor.generation,
      accepted: actor.accepted,
      malformed: actor.malformed,
      overflow: actor.overflow,
      latest: structuredClone(actor.latest),
    })),
    qualification:
      'Last closed state emitted by an opted-in page and received before cancellation; not failure-time DOM, fresh UI evaluation, HTTP evidence, or capacity authority.',
  });
  const finish = async (journal: PrivateJournal, closed: boolean) => {
    if (written) return;
    written = true;
    stop();
    signal.removeEventListener('abort', stop);
    for (const actor of actors.values()) actor.detach();
    const report = snapshot(closed);
    if (Buffer.byteLength(JSON.stringify(report)) > 192 * 1024) {
      report.collection = 'UNAVAILABLE';
      report.actors = [];
      report.failure = null;
    }
    await journal.write('student-review-ui-state-stream', report);
  };
  return { register, captureFailure, snapshot, finish };
};
