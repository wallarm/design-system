import type { TourApi, TourState } from '@wallarm-org/behaviors';
import { useTourState } from '@wallarm-org/behaviors/react';

import type { TourStep } from '../types';

/**
 * The shown step as the views read it. The kernel keeps every step key (it spreads the step); its
 * type names only the ones it reads, and every other `TourStep` key is optional. `positioning` is
 * the kernel's (its placement type is wider), and the views never read it.
 */
export type ShownTourStep = Omit<TourStep, 'positioning'>;

const selectStep = (_state: TourState, api: TourApi): ShownTourStep | null => api.current();

/** The shown step, with the kernel's type and backdrop defaults applied; null when none. */
export const useTourStep = (): ShownTourStep | null => useTourState(selectStep) ?? null;

/** DS reads every non-dialog step as a tooltip. */
export const lookType = (step: ShownTourStep | null) =>
  step?.type === 'dialog' ? 'dialog' : 'tooltip';
