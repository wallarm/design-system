import { type KeyboardEvent, type MouseEvent, useEffect, useRef, useState } from 'react';

import { bindScrollPicker } from '@wallarm-org/behaviors';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { cardRecipe, cn, focusRingClasses } from '../../../../recipes';

// The example of the "bindScrollPicker" page: a wheel of hours, one disabled, where the hour at the
// center is the value.

const meta = {
  title: 'Behaviors/Examples/Behaviors/Lists/bindScrollPicker',
  tags: ['!dev', '!autodocs'],
} satisfies Meta;

export default meta;

const HOURS = Array.from({ length: 24 }, (_, hour) => `${String(hour).padStart(2, '0')}:00`);
// A maintenance window nobody may pick.
const DISABLED = new Set(['03:00']);

// 180 px tall, with 72 px of padding so the first and last hours can reach the center.
const wheel = cn(
  cardRecipe({ color: 'primary', interactive: false, disabled: false }),
  'relative block h-180 w-120 gap-0 overflow-y-auto overscroll-contain p-0 py-72',
  'snap-y snap-mandatory [scrollbar-width:none]',
  focusRingClasses,
);
// Each hour fades and shrinks with its distance from the center, `--picker-offset` in hours.
const option = cn(
  'flex h-36 snap-center items-center justify-center text-sm text-text-secondary',
  'scale-[calc(1_-_min(max(var(--picker-offset,0),_-1_*_var(--picker-offset,0)),_3)_*_0.08)]',
  '[opacity:calc(1_-_min(max(var(--picker-offset,0),_-1_*_var(--picker-offset,0)),_3)_*_0.25)]',
  'aria-selected:font-medium aria-selected:text-text-primary',
  'aria-disabled:line-through',
);
// The band that marks the center.
const band =
  'pointer-events-none absolute inset-x-8 top-72 h-36 rounded-4 border border-border-primary-light';
const note = 'mt-8 text-xs text-text-secondary';

/** Scroll the wheel, or drag it with the mouse: the hour at the center is selected, and the wheel settles on the nearest hour when it stops. 03:00 is skipped. Click an hour, or focus the wheel and press Up or Down Arrow: it scrolls there. Page Up and Page Down move by what fits in view. */
export const Basic: StoryFn = () => {
  const ref = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState('09:00');
  const [source, setSource] = useState('');
  useEffect(() => {
    if (!ref.current) return;
    return bindScrollPicker(ref.current, {
      onSelect: (index, { event }) => {
        setValue(HOURS[index] ?? '');
        setSource(event?.type ?? '');
      },
    });
  }, []);
  const step = (by: number) => {
    let index = HOURS.indexOf(value) + by;
    while (DISABLED.has(HOURS[index] ?? '')) index += by;
    const next = HOURS[index];
    if (next) setValue(next);
  };
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    step(event.key === 'ArrowDown' ? 1 : -1);
    setSource('keydown');
  };
  const handleClick = (event: MouseEvent<HTMLDivElement>) => {
    const option = event.target instanceof Element ? event.target.closest('[role="option"]') : null;
    const hour = option instanceof HTMLElement ? option.dataset.value : undefined;
    if (!hour || DISABLED.has(hour)) return;
    setValue(hour);
    setSource('click');
  };
  return (
    <div data-testid='scroll-picker-hours'>
      <div className='relative inline-block'>
        <div
          ref={ref}
          role='listbox'
          aria-label='Hour'
          tabIndex={0}
          aria-activedescendant={`hour-${value}`}
          className={wheel}
          onKeyDown={handleKeyDown}
          onClick={handleClick}
        >
          {HOURS.map(hour => (
            <div
              key={hour}
              id={`hour-${hour}`}
              role='option'
              tabIndex={-1}
              data-value={hour}
              aria-selected={hour === value}
              aria-disabled={DISABLED.has(hour) || undefined}
              className={option}
            >
              {hour}
            </div>
          ))}
        </div>
        <div className={band} aria-hidden />
      </div>
      <p className={note} aria-live='polite'>
        {value}
        {source ? ` (by ${source})` : ''}
      </p>
    </div>
  );
};
