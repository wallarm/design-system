import type { ComponentPropsWithRef, FC } from 'react';

import { ListboxItemDescription } from '@wallarm-org/behaviors/react';

import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { useListboxItemContext } from './ListboxContext';

export interface ListboxDescriptionProps extends ComponentPropsWithRef<'span'>, TestableProps {
  asChild?: boolean;
}

/** A second line under the option's text (SelectOptionDescription). */
export const ListboxDescription: FC<ListboxDescriptionProps> = ({
  className,
  'data-testid': ownTestId,
  ...props
}) => {
  const { value, disabled } = useListboxItemContext();
  const testId = useTestId('option-description', ownTestId);

  return (
    <ListboxItemDescription
      {...props}
      value={value}
      disabled={disabled}
      data-testid={testId}
      className={cn('grow basis-full font-sans text-xs text-text-secondary', className)}
    />
  );
};

ListboxDescription.displayName = 'ListboxDescription';
