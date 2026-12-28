import type { FC, HTMLAttributes, ReactNode, Ref } from 'react';

import { select } from '@wallarm-org/behaviors';
import { usePart } from '@wallarm-org/behaviors/react';

import {
  editableCellIcon,
  editableCellPlaceholder,
  editableCellValue,
  editableCellVariants,
} from '../../../../components/Table/EditableCell/classes';
import { ChevronDown } from '../../../../icons';
import { cn } from '../../../../utils/cn';
import { type TestableProps, useTestId } from '../../../../utils/testId';
import {
  createListCollection,
  Select,
  SelectContent,
  type SelectDataItem,
  SelectOption,
  SelectOptionIndicator,
  SelectOptionText,
  SelectPositioner,
} from '../../Select';
import { SelectControl } from '../../Select/SelectTriggerParts';

type NativeProps = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'onChange'>;

export interface EditableSelectCellProps extends NativeProps, TestableProps {
  /** Current committed value; `null` / `''` renders the placeholder. */
  value: string | null;
  /** Called with the picked value when the selection changes. */
  onCommit: (value: string) => void;
  /** Options for the dropdown. */
  items: SelectDataItem[];
  /** Read-mode rendering of the selected value (e.g. a `Badge`). */
  children?: ReactNode;
  /** Shown when nothing is selected. Defaults to `'Select'`. */
  placeholder?: ReactNode;
  ref?: Ref<HTMLDivElement>;
}

type TriggerProps = NativeProps & { children: ReactNode; ref?: Ref<HTMLDivElement> };

// The kernel's trigger slot on the cell's div, under the DS's `data-slot` (`SelectTrigger` would
// write `select-trigger`). Consumer attributes land here, the real interactive node.
const EditableSelectCellTrigger: FC<TriggerProps> = ({ children, className, ...rest }) =>
  usePart(
    select,
    'trigger',
    // DS: the trigger div has no tabindex, so Tab skips the cell (a consumer's tabIndex lands).
    { tabStop: false },
    {
      ...rest,
      className: cn(
        editableCellVariants({ state: 'idle' }),
        // The trigger carries data-state=open while the menu is open.
        'data-[state=open]:border-border-strong-brand data-[state=open]:bg-bg-surface-1 data-[state=open]:hover:bg-bg-surface-1',
        className,
      ),
      children: (
        <>
          {children}
          <ChevronDown
            className={cn(
              editableCellIcon,
              'transition-transform group-data-[state=open]/cell:rotate-180 motion-reduce:transition-none',
            )}
          />
        </>
      ),
    },
    'div',
    'editable-select-cell',
  );

/**
 * DS `EditableSelectCell` on the lab Select (the behaviors `select` primitive). The cell IS the
 * select trigger, so the read view is never swapped out — opening the menu only paints the
 * brand-orange border and drops the dropdown below. Consumer attributes land on the trigger.
 */
export const EditableSelectCell: FC<EditableSelectCellProps> = ({
  value,
  onCommit,
  items,
  children,
  placeholder = 'Select',
  className,
  ref,
  'data-testid': testIdProp,
  ...rest
}) => {
  const testId = useTestId(undefined, testIdProp);
  const collection = createListCollection({ items });
  const hasValue = value != null && value !== '';

  const handleValueChange = (next: string | object | null) => {
    if (typeof next === 'string' && next !== value) onCommit(next);
  };

  return (
    // `h-full` on the root and the control passes the row height down to the trigger.
    <Select
      className='h-full'
      collection={collection}
      value={hasValue ? value : null}
      data-testid={testId}
      // DS: `sameWidth` with the popup 16px wider; the kernel writes `width` itself under
      // `sameWidth`, so the content carries the width instead.
      positioning={{ placement: 'bottom-start', offset: { crossAxis: -8 } }}
      onValueChange={handleValueChange}
    >
      <SelectControl className='h-full'>
        <EditableSelectCellTrigger {...rest} ref={ref} className={className}>
          {hasValue ? (
            <span className={editableCellValue}>{children}</span>
          ) : (
            <span className={editableCellPlaceholder}>{placeholder}</span>
          )}
        </EditableSelectCellTrigger>
      </SelectControl>
      <SelectPositioner className='w-[calc(var(--reference-width)+16px)] max-w-[none] min-w-0'>
        <SelectContent>
          {items.map(item => (
            <SelectOption key={item.value} item={item}>
              <SelectOptionText>{item.label}</SelectOptionText>
              <SelectOptionIndicator />
            </SelectOption>
          ))}
        </SelectContent>
      </SelectPositioner>
    </Select>
  );
};

EditableSelectCell.displayName = 'EditableSelectCell';
