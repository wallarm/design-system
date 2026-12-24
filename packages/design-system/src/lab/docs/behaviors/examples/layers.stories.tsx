import { useSyncExternalStore } from 'react';

import {
  activeLayers,
  definePrimitive,
  pushLayer,
  subscribeLayers,
  topLayer,
} from '@wallarm-org/behaviors';
import {
  createParts,
  PopoverContent,
  PopoverPositioner,
  PopoverRoot,
  PopoverTrigger,
} from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { buttonBaseRecipe, buttonRecipe, cn, surfaceClasses } from '../../../../recipes';

// The primitive of the "pushLayer" page, as the page writes it: a flyout panel that joins the
// layer stack while it's open, so Escape and outside presses reach the top layer only.

interface FlyoutState {
  open: boolean;
}

const flyout = definePrimitive({
  name: 'flyout',
  state: (): FlyoutState => ({ open: false }),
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
      bindContent(el: HTMLElement) {
        const layer = pushLayer({
          preset: 'popover',
          owner: 'flyout',
          element: el,
          // A press on the trigger is inside, so the trigger's own press toggles it.
          inside: () => (trigger ? [trigger] : []),
          onDismiss: () => ctx.store.set({ open: false }),
        });
        return () => {
          // Return focus is the caller's job.
          if (el.contains(document.activeElement)) trigger?.focus();
          layer.remove();
        };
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
    content: {
      role: 'group',
      present: state => state.open,
      attrs: (_state, view) => ({ id: view.id('content') }),
      bind: (el, ctx) => ctx.api.bindContent(el),
    },
  },
});

const Flyout = createParts(flyout, {
  root: 'div',
  trigger: 'button',
  content: 'div',
});

const meta = {
  title: 'Behaviors/Examples/Behaviors/Popups and layers/pushLayer',
  component: Flyout.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof Flyout.Root>;

export default meta;

const base = { size: 'medium', iconOnly: false, hasNonTextEnd: false, fullWidth: false } as const;
const secondary = cn(
  buttonBaseRecipe(base),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const small = cn(
  buttonBaseRecipe({ ...base, size: 'small' }),
  buttonRecipe({ variant: 'secondary', color: 'neutral' }),
);
// Room below the trigger for the panels, which float out of the flow.
const stage = 'flex items-start gap-24 pb-160';
const anchor = 'relative';
const below = cn(surfaceClasses, 'absolute start-0 top-full z-10 mt-8 flex w-256 flex-col gap-12');
const nested = cn(surfaceClasses, 'absolute start-0 top-full z-20 mt-8 flex w-224 flex-col gap-8');
const popover = cn(surfaceClasses, 'flex w-224 flex-col gap-8');
// The DS Popover's placement: below the trigger, 12px away.
const positioning = { offset: { mainAxis: 12 } } as const;
const text = 'text-sm text-text-secondary';
const readout = 'flex w-160 flex-col gap-4 text-sm text-text-primary';
const label = 'text-xs text-text-secondary';

/** Press Share, then Change access: a second panel opens over the first. Press Can edit: both stay open. Press Escape once: Access closes and focus goes to Change access. Press it again: Share closes. Open both again and press the page: both close at once. */
export const NestedPanels: StoryFn<typeof meta> = () => (
  <div className={stage} data-testid='layers-nested'>
    <Flyout.Root className={anchor}>
      <Flyout.Trigger className={secondary}>Share</Flyout.Trigger>
      <Flyout.Content aria-label='Share' className={below}>
        <p className={text}>Billing API is shared with 3 people.</p>
        <Flyout.Root className={anchor}>
          <Flyout.Trigger className={small}>Change access</Flyout.Trigger>
          <Flyout.Content aria-label='Access' className={nested}>
            <button type='button' className={small}>
              Can view
            </button>
            <button type='button' className={small}>
              Can edit
            </button>
          </Flyout.Content>
        </Flyout.Root>
      </Flyout.Content>
    </Flyout.Root>
  </div>
);

const readStack = () =>
  activeLayers()
    .map(layer => layer.owner ?? 'layer')
    .join(' › ') || 'none';
const readTop = () => topLayer()?.owner ?? 'none';

/** Press Share, then Options: the readout shows flyout › popover, with popover on top. Press Escape: the popover closes first, then the flyout. The flyout is this page's primitive; the popover is the behaviors Popover. They share one stack. */
export const OneStack: StoryFn<typeof meta> = () => {
  const stack = useSyncExternalStore(subscribeLayers, readStack, readStack);
  const top = useSyncExternalStore(subscribeLayers, readTop, readTop);
  return (
    <div className={stage} data-testid='layers-one-stack'>
      <div className={readout} aria-live='polite'>
        <span className={label}>activeLayers()</span>
        <span>{stack}</span>
        <span className={label}>topLayer()</span>
        <span>{top}</span>
      </div>
      <Flyout.Root className={anchor}>
        <Flyout.Trigger className={secondary}>Share</Flyout.Trigger>
        <Flyout.Content aria-label='Share' className={below}>
          <p className={text}>Billing API is shared with 3 people.</p>
          <PopoverRoot positioning={positioning}>
            <PopoverTrigger className={small}>Options</PopoverTrigger>
            <PopoverPositioner>
              <PopoverContent aria-label='Options' className={popover}>
                <button type='button' className={small}>
                  Copy link
                </button>
              </PopoverContent>
            </PopoverPositioner>
          </PopoverRoot>
        </Flyout.Content>
      </Flyout.Root>
    </div>
  );
};
