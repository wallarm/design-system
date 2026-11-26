import { Children, type ComponentPropsWithRef, type FC } from 'react';
import { type TestableProps, TestIdProvider, useTestId } from '../../utils/testId';
import { DropdownMenuScrollArea } from '../DropdownMenu/DropdownMenuScrollArea';
import { SelectEmptyState } from './SelectEmptyState';

type SelectContentProps = Omit<ComponentPropsWithRef<'div'>, 'className'> & TestableProps;

/**
 * The scrolling list of options (Ark's `Select.List` on the DS `ScrollArea`), drawn with the lab
 * scroll area. With no children it shows `SelectEmptyState`. Other props land on the list root, as
 * the DS forwards Ark's `ContentProps` to `Select.List`.
 */
export const SelectContent: FC<SelectContentProps> = ({
  children,
  'data-testid': testIdProp,
  ...props
}) => {
  const testId = useTestId('content', testIdProp);
  const isEmpty = Children.count(children) === 0;

  return (
    <DropdownMenuScrollArea
      {...props}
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
