import { type FC, type MouseEvent, useEffect, useId } from 'react';

import type { SelectionItemProps } from '../../../components/Selection';
import { selectionItemVariants } from '../../../components/Selection/classes';
import { useSelectionContext } from '../../../components/Selection/useSelectionContext';
import { cn } from '../../../utils/cn';
import { useTestId } from '../../../utils/testId';
import { Checkbox, CheckboxIndicator } from '../Checkbox';

export type { SelectionItemProps };

/**
 * DS `SelectionItem` on the lab Checkbox. A Shift-click on the label reaches no input (the browser
 * skips the label's forwarded click with a modifier held), so the wrapper takes it, as in DS. New:
 * the checkbox is named by the item's content (`aria-labelledby` on the item); DS's has no name.
 */
export const SelectionItem: FC<SelectionItemProps> = ({
  itemId,
  disabled = false,
  className,
  children,
}) => {
  const { isSelected, toggleItem, registerDisabled } = useSelectionContext();
  const selected = isSelected(itemId);
  const testId = useTestId('item');
  const id = useId();

  useEffect(() => registerDisabled(itemId, disabled), [itemId, disabled, registerDisabled]);

  const handleClickCapture = (event: MouseEvent<HTMLDivElement>) => {
    if (disabled || !event.shiftKey || event.target instanceof HTMLInputElement) return;
    event.preventDefault();
    event.stopPropagation();
    toggleItem(itemId, { shiftKey: true });
  };
  const handleChange = () => toggleItem(itemId);

  return (
    <div
      id={id}
      data-slot='selection-item'
      data-testid={testId}
      data-selected={selected || undefined}
      className={cn(selectionItemVariants(), className)}
      onClickCapture={handleClickCapture}
    >
      <Checkbox
        checked={selected}
        disabled={disabled}
        aria-labelledby={id}
        onCheckedChange={handleChange}
      >
        <CheckboxIndicator />
      </Checkbox>
      {children}
    </div>
  );
};

SelectionItem.displayName = 'SelectionItem';
