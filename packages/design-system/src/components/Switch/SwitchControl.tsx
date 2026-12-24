import { type FC, useContext } from 'react';

import { Switch as ArkUiSwitch } from '@ark-ui/react/switch';

import { Check, X } from '../../icons';
import { cn } from '../../utils/cn';
import { useTestId } from '../../utils/testId';
import { SwitchContext } from './SwitchContext';

export const SwitchControl: FC = () => {
  const { a11yMode } = useContext(SwitchContext);
  const testId = useTestId('control');

  return (
    <ArkUiSwitch.Control
      data-slot='switch-control'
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
      )}
    >
      {a11yMode && (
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
      <ArkUiSwitch.Thumb
        className={cn(
          'h-12 w-16',
          'relative z-[9] rounded-4 bg-icon-primary-alt shadow-sm',
          'transition-[translate] duration-base ease-out-strong motion-reduce:transition-none',
          'translate-x-4',
          'data-[state=checked]:translate-x-14',
        )}
      />
    </ArkUiSwitch.Control>
  );
};

SwitchControl.displayName = 'SwitchControl';
