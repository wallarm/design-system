import type { TourApi, TourState } from '@wallarm-org/behaviors';
import { useTourState } from '@wallarm-org/behaviors/react';
import type { TourStep } from '../types';

// The kernel keeps every step key (it spreads the step); its type names only the ones it reads.
const selectStep = (_state: TourState, api: TourApi) => api.current() as TourStep | null;

/** The shown step, with the kernel's type and backdrop defaults applied; null when none. */
export const useTourStep = (): TourStep | null => useTourState(selectStep) ?? null;

/** DS reads every non-dialog step as a tooltip. */
export const lookType = (step: TourStep | null) => (step?.type === 'dialog' ? 'dialog' : 'tooltip');
