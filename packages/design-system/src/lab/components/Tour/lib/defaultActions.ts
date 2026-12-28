import type { TourStepAction } from '../types';

/**
 * DS `getDefaultActions` on the effective count (O7: wait steps are not counted), with Skip on
 * `skip` (O3: it reports status `skipped`) and `previous` for DS `prev`.
 */
export const defaultActions = (first: boolean, last: boolean, total: number): TourStepAction[] => {
  if (total === 1) return [{ label: 'Got it', action: 'dismiss' }];
  if (first) {
    return [
      { label: 'Skip', action: 'skip' },
      { label: 'Start', action: 'next' },
    ];
  }
  if (last) {
    return [
      { label: 'Back', action: 'previous' },
      { label: 'Finish', action: 'dismiss' },
    ];
  }
  return [
    { label: 'Back', action: 'previous' },
    { label: 'Next', action: 'next' },
  ];
};
