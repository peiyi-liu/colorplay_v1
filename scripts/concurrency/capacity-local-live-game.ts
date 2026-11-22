import {
  runCapacityLiveGameCore,
  type CapacityGameActor,
} from './capacity-live-game';
import type { PrivateJournal } from './private-journal';
import { capacityFailure } from './capacity-scope';
import { isLocalDiagnosticProtocolClient } from './capacity-protocol';
import { z } from 'zod';
export interface LocalDiagnosticLiveOptions {
  actors: readonly CapacityGameActor[];
  outsider: CapacityGameActor;
  classroomId: string;
  journal: PrivateJournal;
  signal: AbortSignal;
}
// NON_AUTHORITY: Root-only Local diagnostic, never a CapacityScope or receipt.
export const runLocalDiagnosticLiveGame = async (
  options: LocalDiagnosticLiveOptions,
) => {
  const keys = new Set([
    'actors',
    'outsider',
    'classroomId',
    'journal',
    'signal',
  ]);
  const { actors, outsider, classroomId, journal, signal } = options;
  if (
    Object.keys(options).length !== keys.size ||
    Object.keys(options).some((key) => !keys.has(key)) ||
    signal.aborted ||
    !z.uuid().safeParse(classroomId).success ||
    actors.length < 3 ||
    actors.length > 60 ||
    actors.some(
      (actor, index) =>
        actor.page !== undefined ||
        actor.actorIndex !== index ||
        !isLocalDiagnosticProtocolClient(actor.client, index),
    ) ||
    outsider.page !== undefined ||
    outsider.actorIndex !== 60 ||
    !isLocalDiagnosticProtocolClient(outsider.client, 60) ||
    new Set([...actors.map((actor) => actor.client), outsider.client]).size !==
      actors.length + 1
  )
    return capacityFailure();
  return runCapacityLiveGameCore(
    { planId: 'local-diagnostic-none', supabaseUrl: 'http://127.0.0.1:58321' },
    actors,
    outsider,
    classroomId,
    journal,
    signal,
  );
};
