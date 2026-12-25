import { useState } from 'react';

import { Button } from '@wallarm-org/design-system/Button';
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@wallarm-org/design-system/SegmentedControl';
import { cn } from '@wallarm-org/design-system/utils/cn';

const SURFACES = [
  {
    value: 'popover',
    label: 'Popover',
    place: 'left-1/2 top-72 w-240 -translate-x-1/2',
    recipe: 'motion-popup origin-top',
    slow: 'data-[speed=4]:[--ds-motion-enter:calc(var(--transition-duration-popup)*4)] data-[speed=4]:[--ds-motion-exit:calc(var(--transition-duration-popup-exit)*4)]',
    note: 'Fades and scales from 96 percent at its anchor. It does not slide. 150 ms in, 120 ms out.',
  },
  {
    value: 'dialog',
    label: 'Dialog',
    place: 'left-1/2 top-1/2 w-240 -translate-x-1/2 -translate-y-1/2',
    recipe: 'motion-dialog origin-center',
    slow: 'data-[speed=4]:[--ds-motion-enter:calc(var(--transition-duration-overlay)*4)] data-[speed=4]:[--ds-motion-exit:calc(var(--transition-duration-overlay-exit)*4)]',
    note: 'The backdrop fades; the panel fades and scales from 96 percent at its centre. 200 ms in, 150 ms out. The backdrop is not slowed.',
  },
  {
    value: 'drawer',
    label: 'Drawer',
    place: 'inset-y-0 right-0 w-240',
    recipe: 'motion-sheet [--motion-sheet-x:100%]',
    slow: 'data-[speed=4]:[--motion-sheet-enter:calc(var(--transition-duration-sheet)*4)] data-[speed=4]:[--motion-sheet-exit:calc(var(--transition-duration-sheet-exit)*4)]',
    note: 'Slides its full width from its edge and stays opaque. 300 ms in, 150 ms out.',
  },
  {
    value: 'action-bar',
    label: 'Action bar',
    place: 'bottom-16 left-1/2 w-320 -translate-x-1/2',
    recipe:
      'motion-sheet [--motion-sheet-opacity:0] [--motion-sheet-y:8px] [--motion-sheet-enter:var(--transition-duration-overlay)] [--motion-sheet-exit:var(--transition-duration-popup-exit)]',
    slow: 'data-[speed=4]:[--motion-sheet-enter:calc(var(--transition-duration-overlay)*4)] data-[speed=4]:[--motion-sheet-exit:calc(var(--transition-duration-popup-exit)*4)]',
    note: 'Fades and rises 8px. 200 ms in, 120 ms out.',
  },
];

const SPEEDS = [
  { value: '1', label: 'Real time' },
  { value: '4', label: 'Slowed 4x' },
];

/** The same transition recipes used by the product surfaces. */
export function BrandMotion() {
  const [surface, setSurface] = useState('popover');
  const [open, setOpen] = useState(true);
  const [speed, setSpeed] = useState('1');
  const current = SURFACES.find(item => item.value === surface);
  if (!current) return null;

  return (
    <div data-slot='brand-motion' className='rp-not-doc flex flex-col gap-12'>
      <div className='flex flex-wrap items-center gap-12'>
        <SegmentedControl
          value={surface}
          onChange={value => {
            const next = SURFACES.find(item => item.value === value);
            if (!next) return;
            setSurface(next.value);
            setOpen(true);
          }}
          aria-label='Surface'
        >
          {SURFACES.map(({ value, label }) => (
            <SegmentedControlItem key={value} value={value}>
              {label}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
        <Button
          variant='outline'
          color='neutral'
          size='medium'
          onClick={() => setOpen(value => !value)}
        >
          {open ? 'Hide' : 'Show'}
        </Button>
        <SegmentedControl value={speed} onChange={setSpeed} aria-label='Playback speed'>
          {SPEEDS.map(({ value, label }) => (
            <SegmentedControlItem key={value} value={value}>
              {label}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </div>
      <div className='doc-canvas relative h-280 overflow-hidden rounded-12 border border-border-primary-light'>
        {surface === 'popover' ? (
          <span className='absolute top-24 left-1/2 -translate-x-1/2 rounded-8 border border-border-primary bg-bg-surface-1 px-12 py-6 text-sm text-text-primary'>
            Trigger
          </span>
        ) : null}
        {surface === 'dialog' ? (
          <span
            aria-hidden='true'
            data-state={open ? 'open' : 'closed'}
            className='absolute inset-0 motion-scrim bg-component-dialog-overlay'
          />
        ) : null}
        <div
          key={surface}
          data-slot='brand-motion-surface'
          data-state={open ? 'open' : 'closed'}
          data-speed={speed}
          aria-hidden={!open}
          inert={!open}
          className={cn(
            'absolute flex flex-col gap-8 rounded-12 border border-border-primary-light bg-bg-surface-1 p-16 shadow-lg',
            current.place,
            current.recipe,
            current.slow,
          )}
        >
          <span className='h-8 w-2/3 rounded-full bg-border-primary' />
          <span className='h-8 w-full rounded-full bg-border-primary-light' />
          <span className='h-8 w-4/5 rounded-full bg-border-primary-light' />
        </div>
      </div>
      <p className='m-0 text-sm text-text-secondary'>{current.note}</p>
    </div>
  );
}

BrandMotion.displayName = 'BrandMotion';

export default BrandMotion;
