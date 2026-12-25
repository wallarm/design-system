import type { ComponentPropsWithRef, FC } from 'react';

import { SwitchControl, SwitchThumb } from '@wallarm-org/behaviors/react';

import { Check, X } from '../../../icons';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';

export interface SwitchIndicatorProps extends ComponentPropsWithRef<'span'>, TestableProps {
  /** `icons`: a tick inside the track while on, a cross while off, so the state reads without colour. */
  variant?: 'default' | 'icons';
}

/** The track (`aria-hidden`) and its thumb, drawn from the switch state. */
export const SwitchIndicator: FC<SwitchIndicatorProps> = ({
  variant = 'default',
  className,
  'data-testid': ownTestId,
  ...props
}) => {
  const testId = useTestId('control', ownTestId);
  const icons = variant === 'icons';

  return (
    <SwitchControl
      {...props}
      data-testid={testId}
      className={cn(
        'relative my-2 flex items-center self-start',
        'h-20 w-34',
        'group/switch overlay overflow-hidden rounded-8 transition-[background-color,box-shadow] data-focus-visible:ring-3',
        'bg-component-switcher-bg',
        '[&[data-hover]:not([data-active]):not([data-state=checked])]:overlay-states-primary-hover',
        '[&[data-active]:not([data-state=checked])]:overlay-states-primary-pressed',
        '[&[data-focus-visible]:not([data-state=checked])]:ring-focus-primary',
        'data-[state=checked]:bg-bg-fill-brand',
        '[&[data-hover]:not([data-active])[data-state=checked]]:overlay-states-on-fill-hover',
        '[&[data-active][data-state=checked]]:overlay-states-on-fill-pressed',
        '[&[data-focus-visible][data-state=checked]]:ring-focus-brand',
        className,
      )}
    >
      {icons && (
        <>
          <X
            aria-hidden
            className={cn(
              'pointer-events-none absolute top-1/2 right-2 z-0 h-10 w-10 -translate-y-1/2 text-icon-secondary',
              'opacity-0 transition-opacity duration-fade-exit ease-out motion-reduce:transition-none',
              'group-data-[state=unchecked]/switch:opacity-100 group-data-[state=unchecked]/switch:duration-fade',
            )}
          />
          <Check
            aria-hidden
            className={cn(
              'pointer-events-none absolute top-1/2 left-2 z-0 h-10 w-10 -translate-y-1/2 text-white',
              'opacity-0 transition-opacity duration-fade-exit ease-out motion-reduce:transition-none',
              'group-data-[state=checked]/switch:opacity-100 group-data-[state=checked]/switch:duration-fade',
            )}
          />
        </>
      )}
      <SwitchThumb
        className={cn(
          'h-12 w-16',
          'relative z-[9] rounded-4 bg-icon-primary-alt shadow-sm',
          'transition-[translate] duration-base ease-out-strong motion-reduce:transition-none',
          'translate-x-4',
          'data-[state=checked]:translate-x-14',
        )}
      />
    </SwitchControl>
  );
};

SwitchIndicator.displayName = 'SwitchIndicator';
