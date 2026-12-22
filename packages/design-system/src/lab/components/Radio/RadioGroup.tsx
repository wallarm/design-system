import type { ComponentPropsWithRef, FC } from 'react';
import { cva } from 'class-variance-authority';
import type { ChangeDetails, RadioGroupReason } from '@wallarm-org/behaviors';
import { RadioGroupRoot } from '@wallarm-org/behaviors/react';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { useFieldGroup } from '../Field/FieldContext';
import { RadioGroupContext, type RadioGroupVariant } from './RadioGroupContext';

export type RadioGroupValueChangeReason = RadioGroupReason;
export type RadioGroupValueChangeDetails = ChangeDetails<RadioGroupValueChangeReason>;

export interface RadioGroupProps
  extends Omit<ComponentPropsWithRef<'div'>, 'defaultValue' | 'onChange'>,
    TestableProps {
  /** The checked item; `null` checks none. */
  value?: string | null;
  defaultValue?: string | null;
  /** Called before the change; `details.cancel()` keeps the current value. */
  onValueChange?: (value: string | null, details: RadioGroupValueChangeDetails) => void;
  /** Every radio's input name. */
  name?: string;
  /** Disables every item. Default: a fieldset-mode Field's (R58). */
  disabled?: boolean;
  /** `aria-invalid` on every input, `data-invalid` on the parts. Default: a fieldset-mode Field's (R58). */
  invalid?: boolean;
  /** Every radio is required (native). */
  required?: boolean;
  /** Every radio disabled, so a click or an arrow changes nothing; `aria-readonly` on the group (Ark). */
  readOnly?: boolean;
  /** Every radio's input `form` (Ark). */
  form?: string;
  /** `aria-orientation` / `data-orientation`, default vertical; arrows work on both axes. */
  orientation?: 'horizontal' | 'vertical';
  variant?: RadioGroupVariant;
  asChild?: boolean;
}

// components/RadioGroup's recipe with `[data-part=…]` selectors on the data-slots; the plain
// `[&_[data-part=item]]:…` card classes are on each RadioGroupItem instead (see RadioGroupItem.tsx).
const radioGroupVariants = cva('flex flex-col gap-8', {
  variants: {
    variant: {
      default: '[&_[data-slot=radio-group-item][data-disabled]]:opacity-50',
      card: cn(
        // State ---- unchecked
        '[&_[data-slot=radio-group-item][data-state=unchecked]]:border-border-primary',
        '[&_[data-slot=radio-group-item][data-state=unchecked]:not([data-disabled])]:hover:overlay-states-primary-hover',
        '[&_[data-slot=radio-group-item][data-state=unchecked]:not([data-disabled])]:active:overlay-states-primary-pressed',

        // State ---- checked
        '[&_[data-slot=radio-group-item][data-state=checked]]:border-border-brand',
        '[&_[data-slot=radio-group-item][data-state=checked]:not([data-disabled])]:hover:overlay-states-brand-hover',
        '[&_[data-slot=radio-group-item][data-state=checked]:not([data-disabled])]:active:overlay-states-brand-pressed',

        // Disabled
        '[&_[data-slot=radio-group-item][data-disabled]]:[&_[data-slot=radio-group-item-text]]:opacity-50',
        '[&_[data-slot=radio-group-item][data-disabled]]:[&_[data-slot=radio-group-description]]:opacity-50',
        '[&_[data-slot=radio-group-item][data-disabled]]:[&_[data-slot=radio-group-item-control]]:opacity-50',
      ),
    },
  },
});

/** A `role="radiogroup"` of radios over one `string | null` value; one tab stop, arrows check. */
export const RadioGroup: FC<RadioGroupProps> = ({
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
  // Ark: the radio group is labelled by a fieldset's legend (while mounted: Ark's dangles, W4).
  const legend = labelledBy === undefined ? group.fieldset?.ariaLabelledby : undefined;

  return (
    <RadioGroupContext value={variant}>
      <RadioGroupRoot
        {...props}
        {...group.props}
        aria-labelledby={legend ?? group.props['aria-labelledby']}
        // Zag disables a read-only group's inputs (the primitive's default keeps them, as UI SDK).
        focusableWhenReadOnly={false}
        // Ark's (and UI SDK's) radio group never joins a toolbar around; only SegmentedControl does.
        scope={null}
        data-testid={testId}
        className={cn(radioGroupVariants({ variant }), className)}
      />
    </RadioGroupContext>
  );
};

RadioGroup.displayName = 'RadioGroup';
