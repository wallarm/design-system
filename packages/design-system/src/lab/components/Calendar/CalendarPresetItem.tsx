import type { ButtonHTMLAttributes, FC, MouseEvent } from 'react';

import { todayDate } from '@wallarm-org/behaviors';

import { FIELD_TRANSITION } from '../../../components/Input/fieldTransition';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { useCalendarContext } from './CalendarContext';
import { applyPreset, type PresetConfig } from './presets';

export interface CalendarPresetItemProps
  extends
    Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'color' | 'type' | 'value'>,
    TestableProps {
  /** Display label for the preset */
  label: string;
  /** An ISO date, a `[start, end]` range, a named range, or `(today) => …`, read at the press. */
  value: PresetConfig['value'];
  /** Keyboard shortcut key */
  shortcut?: string;
  /** Whether to display the shortcut badge. Default true. */
  showShortcut?: boolean;
}

/**
 * One preset in the presets panel. A press sets the value with `preset-press` (clamped to min /
 * max, the view kept while it shows the start) and leaves the calendar open, then calls `onClick`.
 * Rest props, `data-*` and events land on the `<button>`.
 */
export const CalendarPresetItem: FC<CalendarPresetItemProps> = ({
  label,
  value,
  shortcut,
  showShortcut = true,
  onClick,
  className,
  disabled: consumerDisabled,
  'data-testid': testIdProp,
  ...rest
}) => {
  const { api, mode, readOnly } = useCalendarContext();
  const testId = useTestId('preset-item', testIdProp);
  const isDisabled = readOnly || consumerDisabled;
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (isDisabled) return;
    applyPreset(api, mode, value, todayDate(), 'preset-press');
    onClick?.(event);
  };

  return (
    <button
      {...rest}
      type='button'
      data-slot='calendar-preset-item'
      data-testid={testId}
      disabled={isDisabled}
      onClick={handleClick}
      className={cn(
        'flex items-center justify-between',
        'w-full rounded-6 px-8 py-6',
        'font-sans text-sm leading-sm font-normal text-text-primary',
        'select-none',
        FIELD_TRANSITION,
        'outline-none focus-visible:ring-3 focus-visible:ring-focus-primary',
        isDisabled
          ? 'cursor-default opacity-50'
          : 'cursor-pointer hover:bg-states-primary-hover active:bg-states-primary-pressed',
        className,
      )}
    >
      <span>{label}</span>
      {showShortcut && shortcut && (
        <span
          className={cn(
            'flex items-center justify-center',
            'h-20 min-w-20 px-4',
            'font-mono text-xs leading-xs font-normal',
            'rounded-4 border border-component-border-hotkey',
            'bg-bg-surface-2',
          )}
        >
          {shortcut}
        </span>
      )}
    </button>
  );
};

CalendarPresetItem.displayName = 'CalendarPresetItem';
