import { Children, type FC } from 'react';

import { Select as ArkUiSelect } from '@ark-ui/react/select';

import { cn } from '../../utils/cn';
import { type TestableProps, useTestId } from '../../utils/testId';
import { SelectEmptyState } from './SelectEmptyState';

type SelectContentProps = Omit<ArkUiSelect.ContentProps, 'className'> & TestableProps;

export const SelectContent: FC<SelectContentProps> = ({
  children,
  'data-testid': testIdProp,
  ...props
}) => {
  const testId = useTestId('content', testIdProp);
  const isEmpty = Children.count(children) === 0;

  return (
    <ArkUiSelect.List
      {...props}
      data-slot='select-content'
      data-testid={testId}
      className={cn(
        'scrollbar-none flex min-h-0 scroll-fade flex-col gap-1 overflow-y-auto overscroll-contain p-8 outline-none scroll-fade-12 *:shrink-0',
      )}
      tabIndex={-1}
    >
      {isEmpty ? <SelectEmptyState /> : children}
    </ArkUiSelect.List>
  );
};

SelectContent.displayName = 'SelectContent';
