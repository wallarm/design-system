import type { ComponentPropsWithRef, FC } from 'react';

import { RadioGroupItemControl } from '@wallarm-org/behaviors/react';

import {
  choiceControlMotionClassNames,
  choiceIndicatorVariants,
} from '../../../components/Checkmark/classes';
import { Dot } from '../../../icons';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { useRadioGroupItemContext } from './RadioGroupContext';

export interface RadioGroupIndicatorProps extends ComponentPropsWithRef<'div'>, TestableProps {
  asChild?: boolean;
}

/** The circle (`aria-hidden`), with a persistent dot that fades and scales in while its radio is checked, as in components/Radio. */
export const RadioGroupIndicator: FC<RadioGroupIndicatorProps> = ({
  children,
  className,
  'data-testid': ownTestId,
  ...props
}) => {
  const { value, disabled } = useRadioGroupItemContext();
  const testId = useTestId('indicator', ownTestId);

  return (
    <RadioGroupItemControl
      {...props}
      value={value}
      disabled={disabled}
      data-testid={testId}
      className={cn(
        choiceControlMotionClassNames,
        // Layout
        'my-2 flex items-center justify-center self-start',
        // Dimensions
        'h-16 w-16',
        // Visual
        'overlay rounded-full shadow-xs data-focus-visible:ring-3',
        // Icon
        '[&_svg]:pointer-events-none [&_svg]:icon-md [&_svg]:shrink-0 [&_svg]:stroke-6 [&_svg]:text-icon-primary-alt',
        // States ---- unchecked
        'border border-border-primary bg-bg-surface-3',
        // States ---- unchecked hover
        '[&[data-state=unchecked][data-hover]:not([data-active])]:bg-states-primary-hover',
        // States ---- unchecked active
        '[&[data-state=unchecked][data-active]]:bg-states-primary-pressed',
        // States ---- unchecked focus
        '[&[data-state=unchecked][data-focus-visible]]:ring-focus-primary',
        // States ---- checked
        'data-[state=checked]:bg-bg-fill-brand',
        'data-[state=checked]:border-bg-fill-brand',
        // States ---- checked hover
        '[&[data-state=checked][data-hover]:not([data-active])]:overlay-states-on-fill-hover',
        // States ---- checked active
        '[&[data-state=checked][data-active]]:overlay-states-on-fill-hover',
        // States ---- checked focus
        '[&[data-state=checked][data-focus-visible]]:overlay-states-on-fill-hover',
        '[&[data-state=checked][data-focus-visible]]:ring-focus-brand',
        className,
      )}
    >
      {props.asChild ? children : <Dot aria-hidden className={cn(choiceIndicatorVariants())} />}
    </RadioGroupItemControl>
  );
};

RadioGroupIndicator.displayName = 'RadioGroupIndicator';
