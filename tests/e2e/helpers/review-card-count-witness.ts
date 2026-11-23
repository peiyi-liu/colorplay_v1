import { types } from 'node:util';
import type { ReviewCountWitness } from '../../../src/features/learning/lib/review-readiness-diagnostics';

// PW 1.65.1 toEqual returns {name, actual: received.value, expected, pass}.
// Never enumerate/read the error's message, stack, log, locator or payload.
const own = (value: unknown, key: string): unknown => {
  if (!value || typeof value !== 'object' || types.isProxy(value))
    throw Error('UNSAFE_SHAPE');
  const descriptor = Object.getOwnPropertyDescriptor(value, key);
  if (descriptor && !('value' in descriptor)) throw Error('UNSAFE_SHAPE');
  return descriptor?.value;
};
export function reviewCardCountWitness(error: unknown): ReviewCountWitness {
  const unavailable = (
    reason:
      'NO_MATCHER_RESULT' | 'UNSAFE_SHAPE' | 'WRONG_MATCHER' | 'INVALID_COUNT',
  ): ReviewCountWitness => ({
    collection: 'UNOBSERVED',
    actual: null,
    expected: null,
    kind: null,
    reason,
  });
  try {
    const result = own(error, 'matcherResult');
    if (result === undefined) return unavailable('NO_MATCHER_RESULT');
    if (own(result, 'name') !== 'toHaveCount' || own(result, 'pass') !== false)
      return unavailable('WRONG_MATCHER');
    const actual = own(result, 'actual'),
      expected = own(result, 'expected');
    if (
      typeof actual !== 'number' ||
      !Number.isSafeInteger(actual) ||
      actual < 0 ||
      actual > 65535 ||
      expected !== 1
    )
      return unavailable('INVALID_COUNT');
    return {
      collection: 'OBSERVED',
      kind: 'TO_HAVE_COUNT',
      actual,
      expected: 1,
      reason: 'NONE',
    };
  } catch {
    return unavailable('UNSAFE_SHAPE');
  }
}
