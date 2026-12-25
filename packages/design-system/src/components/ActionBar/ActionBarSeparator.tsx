import type { ComponentPropsWithoutRef, FC, Ref } from 'react';

import { cn } from '../../utils/cn';
import { type TestableProps, useTestId } from '../../utils/testId';
import { Text } from '../Text';

export interface ActionBarSeparatorProps extends ComponentPropsWithoutRef<'span'>, TestableProps {
  ref?: Ref<HTMLSpanElement>;
}
export const ActionBarSeparator: FC<ActionBarSeparatorProps> = ({
  className,
  'data-testid': testIdProp,
  ...rest
}) => {
  const testId = useTestId('separator', testIdProp);
  return (
    <Text
      {...rest}
      asChild
      size='sm'
      color='tertiary-alt'
      weight='medium'
      aria-hidden='true'
      data-slot='action-bar-separator'
      data-testid={testId}
    >
      <span className={cn(className)}>·</span>
    </Text>
  );
};
ActionBarSeparator.displayName = 'ActionBarSeparator';
