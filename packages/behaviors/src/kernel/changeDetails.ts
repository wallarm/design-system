import type { EventOf } from './reasons';
import { changeSource, createDetails } from './source';
import type { ChangeDetails, ChangeSource } from './types';

/**
 * Cancelable change details: pass the object through as is, since a spread reads `canceled` once.
 * `source` defaults to the one the reason, the event and the running change give.
 * @stable
 */
export function changeDetails<R extends string>(
  reason: R,
  event?: EventOf<R>,
  source: ChangeSource = changeSource(reason, event),
): ChangeDetails<R> {
  return createDetails({ reason, event }, source);
}
