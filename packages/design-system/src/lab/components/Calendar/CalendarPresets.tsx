import { type FC, type HTMLAttributes, type ReactNode, useEffect } from 'react';

import { matchesKey, todayDate } from '@wallarm-org/behaviors';

import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';
import {
  ScrollArea,
  ScrollAreaContent,
  ScrollAreaScrollbar,
  ScrollAreaViewport,
} from '../ScrollArea';
import { useCalendarContext } from './CalendarContext';
import { CalendarPresetItem } from './CalendarPresetItem';
import {
  applyPreset,
  DEFAULT_RANGE_PRESETS,
  DEFAULT_SINGLE_PRESETS,
  type PresetConfig,
} from './presets';

export interface CalendarPresetsProps extends HTMLAttributes<HTMLDivElement>, TestableProps {
  /** Default: `DEFAULT_SINGLE_PRESETS` or `DEFAULT_RANGE_PRESETS` by mode, unless children are given. */
  presets?: PresetConfig[];
  /** Whether the generated items show their shortcut keys. Default true. */
  showShortcuts?: boolean;
  /** Your own `CalendarPresetItem`s (their shortcuts are not registered, as DS). */
  children?: ReactNode;
}

const EDITABLE = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])';
// The input header keeps its keys (DS stops them before its document listener), so its Clear
// buttons answer no shortcut either.
const SKIP = `${EDITABLE}, [data-slot="calendar-input-header"]`;

/**
 * The presets panel beside the grids. The `presets` list (given or the defaults) registers its
 * shortcut keys on the calendar's content (inline: its root), so they answer only while focus is
 * in this calendar, and never with a modifier, a held key or in a text field (OB-C9 fix: DS
 * listened on the document).
 */
export const CalendarPresets: FC<CalendarPresetsProps> = ({
  presets: presetsProp,
  showShortcuts = true,
  children,
  className,
  'data-testid': testIdProp,
  ...rest
}) => {
  const { api, mode, readOnly, containerRef } = useCalendarContext();
  const testId = useTestId('presets', testIdProp);
  const presets =
    presetsProp ??
    (children ? undefined : mode === 'range' ? DEFAULT_RANGE_PRESETS : DEFAULT_SINGLE_PRESETS);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !presets || readOnly) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat) return;
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      if (event.target instanceof Element && event.target.closest(SKIP)) return;
      const preset = presets.find(p => p.shortcut && matchesKey(event, p.shortcut));
      if (preset) applyPreset(api, mode, preset.value, todayDate(), 'shortcut');
    };
    container.addEventListener('keydown', handleKeyDown);
    return () => container.removeEventListener('keydown', handleKeyDown);
  }, [api, mode, readOnly, containerRef, presets]);

  return (
    <div
      {...rest}
      data-slot='calendar-presets'
      data-testid={testId}
      className={cn(
        'flex flex-col',
        'w-182 px-4 py-4',
        'border-r border-border-primary-light',
        className,
      )}
    >
      <ScrollArea>
        <ScrollAreaViewport>
          <ScrollAreaContent className='px-4 py-4'>
            <div className='flex flex-col gap-1'>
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
          </ScrollAreaContent>
        </ScrollAreaViewport>
        <ScrollAreaScrollbar />
      </ScrollArea>
    </div>
  );
};

CalendarPresets.displayName = 'CalendarPresets';
