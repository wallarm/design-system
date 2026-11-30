import { Children, type ComponentPropsWithRef, type FC, type ReactNode, type Ref } from 'react';
import { useSelectState } from '@wallarm-org/behaviors/react';
import { cn } from '../../utils/cn';
import { type TestableProps, TestIdProvider, useTestId } from '../../utils/testId';
import { DropdownMenuScrollArea } from '../DropdownMenu/DropdownMenuScrollArea';
import type { SelectDataItem } from './collection';
import { useSelectContext } from './SelectContext';
import { SelectEmptyState } from './SelectEmptyState';

type SelectContentProps = Omit<ComponentPropsWithRef<'div'>, 'className' | 'children'> &
  TestableProps & {
    /**
     * The options, or UI SDK's render function: `items` are the list's visible items in order (the
     * filtered ones while a search runs), so a window renders only some, each with its `index`.
     */
    children?: ReactNode | ((state: { items: SelectDataItem[] }) => ReactNode);
    /** The scroller: a virtualizer's `connect` binds here. */
    viewportRef?: Ref<HTMLDivElement>;
    /** Merged over the options' column (`flex flex-col gap-1`); a window passes `h-auto min-h-full`. */
    contentClassName?: string;
  };

const NO_ROWS: readonly { value: string }[] = [];

/**
 * The scrolling list of options (Ark's `Select.List` on the DS `ScrollArea`), drawn with the lab
 * scroll area. With no children (or, for a render function, no items) it shows `SelectEmptyState`. Other props land on the list root, as
 * the DS forwards Ark's `ContentProps` to `Select.List`.
 */
export const SelectContent: FC<SelectContentProps> = ({
  children,
  viewportRef,
  contentClassName,
  'data-testid': testIdProp,
  ...props
}) => {
  const testId = useTestId('content', testIdProp);
  const { itemOf } = useSelectContext();
  // The kernel's visible list (R86: the search results while one runs), as the lab's items.
  const rows = useSelectState((_state, api) => api.rows(undefined)) ?? NO_ROWS;
  let content: ReactNode;
  let isEmpty: boolean;
  if (typeof children === 'function') {
    const items = rows.flatMap(row => {
      const item = itemOf(row.value);
      return item ? [item] : [];
    });
    content = children({ items });
    // A window always returns its sizer, so emptiness is the list's, not the returned nodes'.
    isEmpty = items.length === 0;
  } else {
    content = children;
    isEmpty = Children.count(content) === 0;
  }

  return (
    <DropdownMenuScrollArea
      {...props}
      slot='select-list'
      data-testid={testId}
      className='flex flex-col p-8 overflow-hidden outline-none'
      // The positioner's `[&_[data-part=viewport]]:overscroll-none`, on the viewport itself.
      viewportClassName='overscroll-none'
      viewportRef={viewportRef}
      contentClassName={cn('flex flex-col gap-1', contentClassName)}
    >
      <TestIdProvider value={testId}>{isEmpty ? <SelectEmptyState /> : content}</TestIdProvider>
    </DropdownMenuScrollArea>
  );
};

SelectContent.displayName = 'SelectContent';
