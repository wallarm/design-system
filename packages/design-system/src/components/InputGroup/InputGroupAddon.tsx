import type { ComponentProps, FC, MouseEvent } from 'react';

import type { VariantProps } from 'class-variance-authority';

import { cn } from '../../utils/cn';
import { useTestId } from '../../utils/testId';
import { inputGroupAddonVariants } from './classes';

export const InputGroupAddon: FC<
  ComponentProps<'div'> & VariantProps<typeof inputGroupAddonVariants>
> = ({ align = 'inline-start', variant = 'ghost', ...props }) => {
  const testId = useTestId('addon');

  const handleClick = (event: MouseEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('button')) {
      return;
    }

    event.currentTarget.parentElement?.querySelector<HTMLElement>('input, textarea')?.focus();
  };

  return (
    <div
      {...props}
      role='group'
      data-slot='input-group-addon'
      data-testid={testId}
      data-align={align}
      className={cn(inputGroupAddonVariants({ align, variant }))}
      onClick={handleClick}
    />
  );
};

InputGroupAddon.displayName = 'InputGroupAddon';
