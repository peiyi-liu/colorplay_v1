import { performance } from 'node:perf_hooks';
import type { Page } from '@playwright/test';
import type { z } from 'zod';
import {
  readReviewReadinessView,
  type reviewReadinessViewSchema,
  type reviewUiOutcomeSchema,
} from '../../src/features/learning/lib/review-readiness-diagnostics';

type View = z.infer<typeof reviewReadinessViewSchema>;
interface Ui {
  collection: 'UNOBSERVED' | 'OBSERVED' | 'UNAVAILABLE';
  outcome: z.infer<typeof reviewUiOutcomeSchema>;
  signalAborted: boolean | null;
  pageClosed: boolean | null;
  beforeNodeMs: number | null;
  afterNodeMs: number | null;
  view: View | null;
}
interface Actor {
  page: Page;
  generation: number;
  renderEpoch: number;
}
export const createReviewReadinessFailureRead = (
  signal: AbortSignal,
  tasks: Set<Promise<void>>,
  sealed: () => boolean,
  parse: (value: unknown, epoch: number) => View | null,
) => {
  let ui: Ui = {
    collection: 'UNOBSERVED',
    outcome: 'UNOBSERVED',
    signalAborted: null,
    pageClosed: null,
    beforeNodeMs: null,
    afterNodeMs: null,
    view: null,
  };
  let deadline = 0;
  const pageClosed = (page: Page): boolean | null => {
    try {
      return page.isClosed();
    } catch {
      return null;
    }
  };
  const start = (
    actor: Actor,
    getTarget: () => { sectionKey: string } | undefined,
    appUrl: string,
  ) => {
    deadline = performance.now() + 200;
    ui = {
      collection: 'UNAVAILABLE',
      outcome: 'PRECHECK_REJECTED',
      signalAborted: signal.aborted,
      pageClosed: pageClosed(actor.page),
      beforeNodeMs: performance.now(),
      afterNodeMs: null,
      view: null,
    };
    const target = getTarget();
    if (
      !target ||
      ui.pageClosed !== false ||
      new URL(actor.page.url()).origin !== appUrl
    )
      return;
    const { generation, renderEpoch } = actor;
    let read: Promise<unknown>;
    try {
      ui.outcome = 'PENDING_AT_SEAL';
      read = actor.page.evaluate(readReviewReadinessView, target.sectionKey);
    } catch {
      ui.outcome = 'SYNC_THROW';
      return;
    }
    const settled = () => {
      ui.afterNodeMs = performance.now();
      ui.signalAborted = signal.aborted;
      ui.pageClosed = pageClosed(actor.page);
    };
    const task = read.then(
      (value) => {
        if (sealed()) return;
        settled();
        if (generation !== actor.generation) {
          ui.outcome = 'GENERATION_CHANGED';
          return;
        }
        ui.outcome = 'VIEW_INVALID';
        try {
          const view = parse(value, renderEpoch);
          if (view) {
            ui.collection = 'OBSERVED';
            ui.outcome = 'OBSERVED';
            ui.view = view;
          }
        } catch {
          /* Only the optional view is unavailable. */
        }
      },
      () => {
        if (!sealed()) {
          settled();
          ui.outcome = 'ASYNC_REJECTED';
        }
      },
    );
    tasks.add(task);
    void task.then(
      () => tasks.delete(task),
      () => tasks.delete(task),
    );
  };
  const beforeClose = async () => {
    const remaining = Math.max(0, deadline - performance.now());
    if (!tasks.size || !remaining) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        Promise.allSettled([...tasks]),
        new Promise<void>((resolve) => {
          timer = setTimeout(resolve, remaining);
        }),
      ]);
    } finally {
      clearTimeout(timer);
    }
  };
  return { start, beforeClose, snapshot: () => ui };
};
