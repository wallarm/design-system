import { type MouseEvent, useState } from 'react';

import { autoPosition, definePrimitive, type PositionOptions } from '@wallarm-org/behaviors';
import { createParts, Portal } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import {
  buttonBaseRecipe,
  buttonRecipe,
  cn,
  segmentedControlIndicatorClasses,
  segmentedControlItemClasses,
  segmentedControlRecipe,
  surfaceClasses,
} from '../../../../recipes';

// The primitive of the "autoPosition" page, as the page writes it: a popover whose panel sits next
// to its trigger, on the placement the owner passes in.

type PanelPlacement = NonNullable<PositionOptions['placement']>;

interface PlacedPopoverState {
  open: boolean;
  placement: PanelPlacement;
}

interface PlacedPopoverOptions {
  placement?: PanelPlacement;
}

const placedPopover = definePrimitive({
  name: 'placed-popover',
  controlled: ['placement'],
  options: { placement: 'string' },
  state: (options: PlacedPopoverOptions): PlacedPopoverState => ({
    open: false,
    placement: options.placement ?? 'bottom',
  }),
  api: ctx => {
    let trigger: HTMLElement | null = null;
    return {
      setOpen(open: boolean) {
        ctx.store.set({ open });
      },
      bindTrigger(el: HTMLElement) {
        trigger = el;
        return () => {
          trigger = null;
        };
      },
      bindPositioner(el: HTMLElement) {
        const reference = trigger;
        if (!reference) return;
        let { placement } = ctx.store.get();
        let stop = autoPosition(reference, el, { placement, gutter: 12 });
        // autoPosition reads its options once: place again when the placement changes.
        const unsubscribe = ctx.store.subscribe(() => {
          const next = ctx.store.get().placement;
          if (next === placement) return;
          placement = next;
          stop();
          stop = autoPosition(reference, el, { placement, gutter: 12 });
        });
        return () => {
          unsubscribe();
          stop();
        };
      },
      close() {
        ctx.store.set({ open: false });
        trigger?.focus();
      },
    };
  },
  slots: {
    root: {},
    trigger: {
      role: 'button',
      focus: 'native',
      attrs: (state, view) => ({
        type: 'button',
        'aria-expanded': state.open,
        'aria-controls': state.open ? view.id('content') : undefined,
      }),
      press: ctx => ctx.api.setOpen(!ctx.store.get().open),
      bind: (el, ctx) => ctx.api.bindTrigger(el),
    },
    positioner: {
      present: state => state.open,
      bind: (el, ctx) => ctx.api.bindPositioner(el),
    },
    content: {
      role: 'dialog',
      present: state => state.open,
      attrs: (_state, view) => ({
        id: view.id('content'),
        tabIndex: -1,
        // autoPosition copies data-side, data-align and data-placement onto this child.
        'data-floating-content': '',
      }),
      on: {
        keydown: (event, ctx) => {
          if (event.key === 'Escape') ctx.api.close();
        },
      },
    },
    close: {
      role: 'button',
      focus: 'native',
      attrs: () => ({ type: 'button' }),
      press: ctx => ctx.api.close(),
    },
  },
});

const PlacedPopover = createParts(placedPopover, {
  root: 'div',
  trigger: 'button',
  positioner: 'div',
  content: 'div',
  close: 'button',
});

const meta = {
  title: 'Behaviors/Examples/Behaviors/Popups and layers/autoPosition',
  component: PlacedPopover.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof PlacedPopover.Root>;

export default meta;

const sides = ['top', 'right', 'bottom', 'left', 'inline-end'] as const;
const aligns = ['start', 'center', 'end'] as const;
type PanelSide = (typeof sides)[number];
type PanelAlign = (typeof aligns)[number];

const toPlacement = (side: PanelSide, align: PanelAlign): PanelPlacement =>
  align === 'center' ? side : `${side}-${align}`;

// The DS SegmentedControl look for the switchers, the DS Popover look for the panel.
const picker = segmentedControlRecipe({ fullWidth: false });
const option = cn(segmentedControlItemClasses, 'hover:text-text-primary');
const chosen = cn(segmentedControlIndicatorClasses, 'text-text-primary');
const trigger = cn(
  buttonBaseRecipe({ size: 'large', fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const action = cn(
  buttonBaseRecipe({ size: 'small', fullWidth: false }),
  buttonRecipe({ variant: 'secondary', color: 'neutral' }),
);
const panel = cn(
  surfaceClasses,
  'flex max-h-[var(--available-height)] w-240 flex-col items-start gap-8 overflow-auto outline-none',
);
const column = 'flex flex-col items-center gap-12';
const stage = 'flex w-full justify-center py-96';
const text = 'text-sm text-text-primary';
const muted = 'text-sm text-text-secondary';

/**
 * Press Open: the panel opens 12px below the trigger. Pick top, left or inline-end, or an
 * alignment: the open panel moves at once, and its text names the side it got. Pick top and scroll
 * until the trigger nears the top of the screen: the panel flips below. Switch Direction to right
 * to left in the toolbar: inline-end opens on the left. Press Close, or Escape with focus in the
 * panel, to close it.
 */
export const Placements: StoryFn<typeof meta> = () => {
  const [side, setSide] = useState<PanelSide>('bottom');
  const [align, setAlign] = useState<PanelAlign>('center');
  const placement = toPlacement(side, align);

  const handleSide = (event: MouseEvent<HTMLButtonElement>) => {
    const picked = sides.find(value => value === event.currentTarget.value);
    if (picked) setSide(picked);
  };
  const handleAlign = (event: MouseEvent<HTMLButtonElement>) => {
    const picked = aligns.find(value => value === event.currentTarget.value);
    if (picked) setAlign(picked);
  };

  return (
    <div className={column} data-testid='position-placements'>
      <div role='group' aria-label='Side' className={picker}>
        {sides.map(value => (
          <button
            key={value}
            type='button'
            value={value}
            aria-pressed={side === value}
            onClick={handleSide}
            className={cn(option, side === value && chosen)}
          >
            {value}
          </button>
        ))}
      </div>
      <div role='group' aria-label='Align' className={picker}>
        {aligns.map(value => (
          <button
            key={value}
            type='button'
            value={value}
            aria-pressed={align === value}
            onClick={handleAlign}
            className={cn(option, align === value && chosen)}
          >
            {value}
          </button>
        ))}
      </div>
      <PlacedPopover.Root placement={placement} className={stage}>
        <PlacedPopover.Trigger className={trigger}>Open</PlacedPopover.Trigger>
        <Portal>
          <PlacedPopover.Positioner>
            <PlacedPopover.Content aria-label='Placement' className={cn(panel, 'group')}>
              <p className={text}>Asked for {placement}.</p>
              <p className={muted}>
                Got <span className='hidden group-data-[side=top]:inline'>top</span>
                <span className='hidden group-data-[side=right]:inline'>right</span>
                <span className='hidden group-data-[side=bottom]:inline'>bottom</span>
                <span className='hidden group-data-[side=left]:inline'>left</span>, from data-side.
              </p>
              <PlacedPopover.Close className={action}>Close</PlacedPopover.Close>
            </PlacedPopover.Content>
          </PlacedPopover.Positioner>
        </Portal>
      </PlacedPopover.Root>
    </div>
  );
};
