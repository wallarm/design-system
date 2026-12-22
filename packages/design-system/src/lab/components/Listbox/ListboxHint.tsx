import type { ComponentPropsWithRef, FC, ReactElement } from 'react';
import { Slot } from '@wallarm-org/behaviors/react';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';

export interface ListboxHintProps extends ComponentPropsWithRef<'span'>, TestableProps {
  asChild?: boolean;
}

/**
 * Secondary text at the right end of an option, such as a count (SelectOptionHint). The option
 * stops wrapping while a hint is present, so the hint keeps its place on the first line.
 */
export const ListboxHint: FC<ListboxHintProps> = ({
  asChild = false,
  className,
  children,
  'data-testid': ownTestId,
  ...props
}) => {
  const testId = useTestId('option-hint', ownTestId);
  const hint = {
    ...props,
    'data-slot': 'listbox-item-hint',
    'data-testid': testId,
    className: cn(
      'ml-auto shrink-0 self-start font-sans text-sm text-text-secondary tabular-nums',
      className,
    ),
  };

  return asChild ? (
    <Slot {...hint}>{children as ReactElement}</Slot>
  ) : (
    <span {...hint}>{children}</span>
  );
};

ListboxHint.displayName = 'ListboxHint';
