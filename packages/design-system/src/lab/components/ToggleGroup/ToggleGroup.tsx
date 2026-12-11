import type { ComponentProps, ComponentPropsWithRef, FC } from 'react';
import { cva } from 'class-variance-authority';
import type { ChangeDetails, ToggleGroupReason } from '@wallarm-org/behaviors';
import { ToggleGroupRoot } from '@wallarm-org/behaviors/react';
import { cn } from '../../../utils/cn';
import { mergeRefs } from '../../../utils/mergeRefs';
import { type TestableProps, TestIdProvider } from '../../../utils/testId';
import { useToolbarMember } from '../Toolbar/useToolbarMember';
import {
  type ToggleGroupColor,
  ToggleGroupContext,
  type ToggleGroupSize,
  type ToggleGroupVariant,
} from './ToggleGroupContext';

export type ToggleGroupValueChangeReason = ToggleGroupReason;
export type ToggleGroupValueChangeDetails = ChangeDetails<ToggleGroupValueChangeReason>;

type ToggleGroupValueProps =
  | {
      multiple?: false;
      /** The pressed item; `null` presses none. */
      value?: string | null;
      defaultValue?: string | null;
      /** Called before the change; `details.cancel()` keeps the current value. */
      onValueChange?: (value: string | null, details: ToggleGroupValueChangeDetails) => void;
      /** Whether pressing the pressed item clears it. Defaults to `true`. */
      deselectable?: boolean;
    }
  | {
      multiple: true;
      value?: string[];
      defaultValue?: string[];
      onValueChange?: (value: string[], details: ToggleGroupValueChangeDetails) => void;
      deselectable?: never;
    };

export type ToggleGroupProps = Omit<
  ComponentPropsWithRef<'div'>,
  'defaultValue' | 'onChange' | 'color'
> &
  TestableProps &
  ToggleGroupValueProps & {
    /** Disables every item. */
    disabled?: boolean;
    /** Which arrows move focus, and the layout. Defaults to horizontal. */
    orientation?: 'horizontal' | 'vertical';
    /** Whether the arrows wrap at the ends. Defaults to `true`. */
    loop?: boolean;
    variant?: ToggleGroupVariant;
    color?: ToggleGroupColor;
    size?: ToggleGroupSize;
    asChild?: boolean;
  };

const toggleGroupVariants = cva('flex gap-4', {
  variants: {
    orientation: {
      horizontal: 'items-center',
      vertical: 'flex-col items-start',
    },
  },
});

/**
 * A row (or column) of toggle buttons over one value: `string | null`, or `string[]` with
 * `multiple`. A named `role="group"` with one tab stop; arrows move focus, Enter/Space toggle.
 * Inside a lab `Toolbar` it has no tab stop of its own: its items rove with the toolbar's.
 */
export const ToggleGroup: FC<ToggleGroupProps> = ({
  variant = 'outline',
  color = 'brand',
  size = 'large',
  orientation = 'horizontal',
  className,
  ref,
  'data-testid': testId,
  ...props
}) => {
  // Inside a lab Toolbar its items join the toolbar's one tab stop and arrows.
  const member = useToolbarMember<HTMLDivElement>();
  return (
    <TestIdProvider value={testId}>
      <ToggleGroupContext value={{ variant, color, size }}>
        <ToggleGroupRoot
          key={member.key}
          // The rest keeps the value union; TS loses it through the destructuring above.
          {...(props as ComponentProps<typeof ToggleGroupRoot>)}
          ref={mergeRefs(ref, member.ref)}
          // Ark's natively disabled items (the primitive's default is UI SDK's focusable ones).
          focusableWhenDisabled={false}
          orientation={orientation}
          scope={member.scope}
          data-testid={testId}
          className={cn(toggleGroupVariants({ orientation }), className)}
        />
      </ToggleGroupContext>
    </TestIdProvider>
  );
};

ToggleGroup.displayName = 'ToggleGroup';
