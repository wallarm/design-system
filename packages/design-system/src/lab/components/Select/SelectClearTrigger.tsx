import type { ComponentPropsWithRef, FC } from 'react';

import { SelectClearTrigger as ClearTriggerPart } from '@wallarm-org/behaviors/react';
import type { VariantProps } from 'class-variance-authority';

import { linkVariants } from '../../../components/Link/classes';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';

export type SelectClearTriggerProps = Omit<
  ComponentPropsWithRef<'button'>,
  'className' | 'type' | 'id' | 'value'
> &
  VariantProps<typeof linkVariants> &
  TestableProps;

/** A link-styled button that clears the value; `hidden` while there is none (Ark's). */
export const SelectClearTrigger: FC<SelectClearTriggerProps> = ({
  type = 'default',
  size = 'sm',
  weight = 'medium',
  'data-testid': testIdProp,
  ...props
}) => {
  const testId = useTestId('clear-trigger', testIdProp);

  return (
    <ClearTriggerPart
      {...props}
      data-testid={testId}
      className={cn(linkVariants({ type, size, weight }))}
    />
  );
};

SelectClearTrigger.displayName = 'SelectClearTrigger';
