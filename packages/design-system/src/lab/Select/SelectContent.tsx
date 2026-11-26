import { Children, type FC, type ReactNode } from 'react';
import { type TestableProps, TestIdProvider, useTestId } from '../../utils/testId';
import { DropdownMenuScrollArea } from '../DropdownMenu/DropdownMenuScrollArea';
import { SelectEmptyState } from './SelectEmptyState';

interface SelectContentProps extends TestableProps {
  children?: ReactNode;
}

/**
 * The scrolling list of options (Ark's `Select.List` on the DS `ScrollArea`), drawn with the lab
 * scroll area. With no children it shows `SelectEmptyState`.
 */
export const SelectContent: FC<SelectContentProps> = ({ children, 'data-testid': testIdProp }) => {
  const testId = useTestId('content', testIdProp);
  const isEmpty = Children.count(children) === 0;

  return (
    <DropdownMenuScrollArea
      slot='select-list'
      data-testid={testId}
      className='flex flex-col p-8 overflow-hidden outline-none'
      // The positioner's `[&_[data-part=viewport]]:overscroll-none`, on the viewport itself.
      viewportClassName='overscroll-none'
      contentClassName='flex flex-col gap-1'
    >
      <TestIdProvider value={testId}>{isEmpty ? <SelectEmptyState /> : children}</TestIdProvider>
    </DropdownMenuScrollArea>
  );
};

SelectContent.displayName = 'SelectContent';
