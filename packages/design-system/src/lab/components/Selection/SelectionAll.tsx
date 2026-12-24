import type { FC } from 'react';

import type { SelectionAllProps } from '../../../components/Selection';
import { useSelectionContext } from '../../../components/Selection/useSelectionContext';
import { useTestId } from '../../../utils/testId';
import { Checkbox, CheckboxIndicator } from '../Checkbox';

export type { SelectionAllProps };

/** DS `SelectionAll` on the lab Checkbox: checked, mixed or clear by the enabled items. */
export const SelectionAll: FC<SelectionAllProps> = ({
  'data-testid': testIdProp,
  'aria-label': ariaLabel = 'Select all',
}) => {
  const { isAllSelected, isIndeterminate, enabledItemIds, selectAll, clear } =
    useSelectionContext();
  const fallbackTestId = useTestId('all');
  const handleChange = () => (isAllSelected ? clear() : selectAll());
  return (
    <Checkbox
      data-testid={testIdProp ?? fallbackTestId}
      data-slot='selection-all'
      aria-label={ariaLabel}
      checked={isIndeterminate ? 'indeterminate' : isAllSelected}
      disabled={enabledItemIds.length === 0}
      onCheckedChange={handleChange}
    >
      <CheckboxIndicator />
    </Checkbox>
  );
};

SelectionAll.displayName = 'SelectionAll';
