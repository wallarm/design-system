import type { FC } from 'react';

import { RadioGroup as ArkUiRadioGroup } from '@ark-ui/react/radio-group';

import { Dot } from '../../icons';
import { cn } from '../../utils/cn';
import { useTestId } from '../../utils/testId';
import { choiceControlMotionClassNames, choiceIndicatorVariants } from '../Checkmark/classes';

export const RadioIndicator: FC = () => {
  const testId = useTestId('indicator');

  return (
    <ArkUiRadioGroup.ItemControl
      data-slot='radio-indicator'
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
      )}
    >
      <Dot aria-hidden className={cn(choiceIndicatorVariants())} />
    </ArkUiRadioGroup.ItemControl>
  );
};

RadioIndicator.displayName = 'RadioIndicator';
