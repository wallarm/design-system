import type { ComponentPropsWithRef, FC } from 'react';
import { ToolbarInput as InputPart } from '@wallarm-org/behaviors/react';
import { inputVariants } from '../../../components/Input/classes';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';

export interface ToolbarInputProps
  extends Omit<ComponentPropsWithRef<'input'>, 'size' | 'value'>,
    TestableProps {
  /** Input's sizes; defaults to `medium`, which lines up with a `medium` item. */
  size?: 'default' | 'medium' | 'small';
  /** The text, controlled (a native `<input>`'s `value`). */
  value?: string;
  asChild?: boolean;
}

/**
 * A text field in the toolbar, drawn like `Input`: arrows move its caret and leave it only from
 * the end they point at, Home/End stay with it. Disabled, it is natively disabled and skipped, as
 * every lab toolbar item.
 */
export const ToolbarInput: FC<ToolbarInputProps> = ({
  size = 'medium',
  className,
  'data-testid': ownTestId,
  ...props
}) => {
  const testId = useTestId('input', ownTestId);
  return (
    <InputPart
      {...props}
      data-testid={testId}
      className={cn(inputVariants({ error: false, size }), 'w-auto', className)}
    />
  );
};

ToolbarInput.displayName = 'ToolbarInput';
