import type { FC, Ref } from 'react';

import { ToggleGroup as ArkToggleGroup } from '@ark-ui/react/toggle-group';
import { cva } from 'class-variance-authority';

import { cn } from '../../utils/cn';
import { type TestableProps, TestIdProvider } from '../../utils/testId';
import { ToggleGroupContext, type ToggleGroupLook } from './ToggleGroupContext';

const toggleGroupVariants = cva('isolate items-stretch', {
  variants: {
    fullWidth: { true: 'flex w-full', false: 'inline-flex' },
    orientation: { horizontal: '', vertical: 'flex-col' },
    spacing: { joined: 'gap-0', spaced: 'gap-8', ghost: 'gap-2' },
  },
});

export interface ToggleGroupProps
  extends
    Omit<
      ArkToggleGroup.RootProps,
      'asChild' | 'rovingFocus' | 'multiple' | 'deselectable' | 'orientation' | 'color'
    >,
    Partial<ToggleGroupLook>,
    TestableProps {
  ref?: Ref<HTMLDivElement>;
}

/** A named group of independent pressed options with one keyboard entry point. */
export const ToggleGroup: FC<ToggleGroupProps> = ({
  variant = 'outline',
  color = 'brand',
  size = 'large',
  attached = true,
  fullWidth = false,
  orientation = 'horizontal',
  className,
  children,
  ref,
  'data-testid': testId,
  ...props
}) => (
  <TestIdProvider value={testId}>
    <ToggleGroupContext value={{ variant, color, size, attached, fullWidth, orientation }}>
      <ArkToggleGroup.Root
        {...props}
        ref={ref}
        multiple
        rovingFocus
        orientation={orientation}
        data-slot='toggle-group'
        data-testid={testId}
        className={cn(
          toggleGroupVariants({
            fullWidth,
            orientation,
            spacing: variant === 'ghost' ? 'ghost' : attached ? 'joined' : 'spaced',
          }),
          className,
        )}
      >
        {children}
      </ArkToggleGroup.Root>
    </ToggleGroupContext>
  </TestIdProvider>
);

ToggleGroup.displayName = 'ToggleGroup';
