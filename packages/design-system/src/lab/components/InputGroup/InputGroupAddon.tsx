import type { ComponentProps, FC } from 'react';
import type { VariantProps } from 'class-variance-authority';
import { inputGroupAddonVariants } from '../../../components/InputGroup/classes';
import { cn } from '../../../utils/cn';
import { useTestId } from '../../../utils/testId';

export interface InputGroupAddonProps
  extends ComponentProps<'div'>,
    VariantProps<typeof inputGroupAddonVariants> {}

/**
 * DS InputGroupAddon: an icon, text or button beside the field. A press on it focuses the field
 * through the group (the primitive's `focusFromSurroundings`), not a handler of its own.
 */
export const InputGroupAddon: FC<InputGroupAddonProps> = ({
  align = 'inline-start',
  variant = 'ghost',
  ...props
}) => {
  const testId = useTestId('addon');
  return (
    <div
      {...props}
      role='group'
      data-slot='input-group-addon'
      data-testid={testId}
      data-align={align}
      className={cn(inputGroupAddonVariants({ align, variant }))}
    />
  );
};

InputGroupAddon.displayName = 'InputGroupAddon';
