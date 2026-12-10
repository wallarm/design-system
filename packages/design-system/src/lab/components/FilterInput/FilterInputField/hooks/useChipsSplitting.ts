import type { FilterInputChipData } from '../../../../../components/FilterInput/types';
import { findChipSplitIndex } from '../../lib';

/**
 * Splits the chip array into "before" and "after" groups around the insert cursor.
 * Also computes gap visibility flags based on whether adjacent chips are connectors.
 */
export const useChipsSplitting = (
  chips: FilterInputChipData[],
  insertIndex: number,
  insertAfterConnector: boolean,
) => {
  const chipSplitIndex = findChipSplitIndex(chips, insertIndex, insertAfterConnector);

  const chipsBefore = chips.slice(0, chipSplitIndex);
  const chipsAfter = chips.slice(chipSplitIndex);

  const lastBefore = chipsBefore[chipsBefore.length - 1];
  const firstAfter = chipsAfter[0];
  const hideTrailingGap = lastBefore?.variant === 'and' || lastBefore?.variant === 'or';
  const hideLeadingGap = firstAfter?.variant === 'and' || firstAfter?.variant === 'or';

  return { chipsBefore, chipsAfter, hideTrailingGap, hideLeadingGap };
};
