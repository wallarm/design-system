import type { ComponentPropsWithRef, FC } from 'react';
import { cva } from 'class-variance-authority';
import type { ChangeDetails, CheckboxGroupReason } from '@wallarm-org/behaviors';
import { CheckboxGroupRoot } from '@wallarm-org/behaviors/react';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { useFieldGroup } from '../Field/FieldContext';
import { CheckboxGroupContext, type CheckboxGroupVariant } from './CheckboxContext';

export type CheckboxGroupValueChangeReason = CheckboxGroupReason;
export type CheckboxGroupValueChangeDetails = ChangeDetails<CheckboxGroupValueChangeReason>;

export interface CheckboxGroupProps
  extends Omit<ComponentPropsWithRef<'div'>, 'defaultValue' | 'onChange'>,
    TestableProps {
  /** The checked checkboxes' values. */
  value?: string[];
  defaultValue?: string[];
  /** Called before the change; `details.cancel()` keeps the current value. */
  onValueChange?: (value: string[], details: CheckboxGroupValueChangeDetails) => void;
  /** Every checkbox's input name. */
  name?: string;
  /** Disables every checkbox. Default: a fieldset-mode Field's (R58). */
  disabled?: boolean;
  /** Marks every checkbox invalid. Default: a fieldset-mode Field's (R58). */
  invalid?: boolean;
  /** Makes every checkbox read-only: a press and Space do nothing, focus stays (Ark). */
  readOnly?: boolean;
  /**
   * What a `parent` Checkbox counts (new): `'all'` (default) every checkbox, `'enabled'` only
   * enabled ones, and the parent is disabled while none is (DS `SelectionAll`).
   */
  parentCounts?: 'all' | 'enabled';
  /** Every value a `parent` Checkbox checks; pass it to render the parent right on the server (new). */
  allValues?: string[];
  variant?: CheckboxGroupVariant;
  asChild?: boolean;
}

// components/CheckboxGroup's recipe with `[data-part=…]` selectors on the data-slots; the plain
// `[&_[data-part=root]]:…` card classes are on each Checkbox instead (see Checkbox.tsx).
const checkboxGroupVariants = cva('flex flex-col gap-8', {
  variants: {
    variant: {
      default: 'data-disabled:[&_[data-slot=checkbox]]:opacity-50',
      card: cn(
        // State ---- unchecked
        '[&_[data-slot=checkbox][data-state=unchecked]]:border-border-primary',
        '[&_[data-slot=checkbox][data-state=unchecked]:not([data-disabled])]:hover:overlay-states-primary-hover',
        '[&_[data-slot=checkbox][data-state=unchecked]:not([data-disabled])]:active:overlay-states-primary-pressed',

        // State ---- checked
        '[&_[data-slot=checkbox][data-state=checked]]:border-border-brand',
        '[&_[data-slot=checkbox][data-state=checked]:not([data-disabled])]:hover:overlay-states-brand-hover',
        '[&_[data-slot=checkbox][data-state=checked]:not([data-disabled])]:active:overlay-states-brand-pressed',

        // State ---- indeterminate
        '[&_[data-slot=checkbox][data-state=indeterminate]]:border-border-brand',
        '[&_[data-slot=checkbox][data-state=indeterminate]:not([data-disabled])]:hover:overlay-states-brand-hover',
        '[&_[data-slot=checkbox][data-state=indeterminate]:not([data-disabled])]:active:overlay-states-brand-pressed',

        // Disabled
        '[&_[data-slot=checkbox][data-disabled]]:[&_[data-slot=checkbox-label]]:opacity-50',
        '[&_[data-slot=checkbox][data-disabled]]:[&_[data-slot=checkbox-description]]:opacity-50',
        '[&_[data-slot=checkbox][data-disabled]]:[&_[data-slot=checkbox-control]]:opacity-50',
      ),
    },
  },
});

/** A `role="group"` of checkboxes over one `string[]` value; each Checkbox inside is keyed by its `value`. */
export const CheckboxGroup: FC<CheckboxGroupProps> = ({
  variant = 'default',
  className,
  'data-testid': ownTestId,
  id,
  'aria-labelledby': labelledBy,
  disabled,
  invalid,
  ref,
  ...props
}) => {
  const testId = useTestId('group', ownTestId);
  const group = useFieldGroup({ id, 'aria-labelledby': labelledBy, disabled, invalid, ref });

  return (
    <CheckboxGroupContext value={variant}>
      <CheckboxGroupRoot
        {...props}
        {...group.props}
        data-testid={testId}
        className={cn(checkboxGroupVariants({ variant }), className)}
      />
    </CheckboxGroupContext>
  );
};

CheckboxGroup.displayName = 'CheckboxGroup';

// Tag as the Field checkbox-group slot so Field renders a fieldset for it.
Object.assign(CheckboxGroup, { fieldSlot: 'checkbox-group' as const });
