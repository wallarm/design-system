import { type FC, type ReactNode, useEffect } from 'react';

import { DatePicker, type UseDatePickerReturn } from '@ark-ui/react';

import { cn } from '../../utils/cn';
import { DEFAULT_RANGE_PRESETS, DEFAULT_SINGLE_PRESETS } from './Calendar';
import { useCalendarContext } from './CalendarContext';
import { CalendarPresetItem } from './CalendarPresetItem';
import type { DateRangePreset, PresetConfig } from './types';

export interface CalendarPresetsProps {
  /** Children preset items for custom presets */
  children?: ReactNode;
  /** Array of preset configurations. Defaults to DEFAULT_SINGLE_PRESETS or DEFAULT_RANGE_PRESETS based on calendar type */
  presets?: PresetConfig[];
  /** Whether to show keyboard shortcuts next to presets */
  showShortcuts?: boolean;
  /** Additional className for styling */
  className?: string;
}

/** Registers global keyboard shortcuts for preset selection */
const KeyboardShortcutHandler: FC<{
  presets: PresetConfig[];
  api: UseDatePickerReturn;
}> = ({ presets, api }) => {
  useEffect(() => {
    if (!api.open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
        return;
      }

      const key = event.key.toUpperCase();
      const preset = presets.find(p => p.shortcut?.toUpperCase() === key);

      if (preset) {
        if (typeof preset.value === 'string') {
          const rangeValue = api.getRangePresetValue(preset.value as DateRangePreset);
          api.setValue(rangeValue);
        } else {
          api.setValue(preset.value);
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [api, presets]);

  return null;
};

/**
 * Sidebar panel with quick date selection presets.
 * Can receive preset items as children or via presets prop.
 * Automatically registers keyboard shortcuts when presets have shortcut keys.
 *
 * @example
 * // Using children
 * <CalendarPresets>
 *   <CalendarPresetItem label="Today" value={[today]} shortcut="T" />
 *   <CalendarPresetItem label="Yesterday" value={[yesterday]} shortcut="Y" />
 * </CalendarPresets>
 *
 * @example
 * // Using presets prop
 * <CalendarPresets presets={presetsArray} />
 *
 * @example
 * // Using default presets (auto-selected based on calendar type)
 * <CalendarPresets />
 */
export const CalendarPresets: FC<CalendarPresetsProps> = ({
  children,
  presets: presetsProp,
  showShortcuts = true,
  className,
}) => {
  const { isRange } = useCalendarContext();
  const presets =
    presetsProp ??
    (children ? undefined : isRange ? DEFAULT_RANGE_PRESETS : DEFAULT_SINGLE_PRESETS);

  return (
    <div
      data-slot='calendar-presets'
      className={cn(
        'flex flex-col',
        'w-182 px-4 py-4',
        'border-r border-border-primary-light',
        className,
      )}
    >
      {presets && (
        <DatePicker.Context>
          {api => <KeyboardShortcutHandler presets={presets} api={api} />}
        </DatePicker.Context>
      )}
      <div
        tabIndex={-1}
        className='scrollbar-none flex min-h-0 scroll-fade flex-col gap-1 overflow-y-auto overscroll-contain px-4 py-4 scroll-fade-12 *:shrink-0'
      >
        {children ??
          presets?.map(preset => (
            <CalendarPresetItem
              key={preset.label}
              label={preset.label}
              value={preset.value}
              shortcut={preset.shortcut}
              showShortcut={showShortcuts}
            />
          ))}
      </div>
    </div>
  );
};

CalendarPresets.displayName = 'CalendarPresets';
