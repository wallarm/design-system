import {
  bindPanel,
  type ChangeDetails,
  createChange,
  definePrimitive,
  hiddenAttrs,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { ChevronRight } from '../../../../icons';
import { accordionTriggerRecipe, cn } from '../../../../recipes';

// The primitive of the "bindPanel" page, as the page writes it: a section that opens and closes
// with a height transition, and that find in page can open.

type CollapsibleReason = 'trigger-press' | 'find-in-page';

interface CollapsibleOptions {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: ChangeDetails<CollapsibleReason>) => void;
}

interface CollapsibleState {
  open: boolean;
  /** Outlives `open` until the exit transition ends. */
  shown: boolean;
}

const collapsible = definePrimitive({
  name: 'collapsible',
  state: (options: CollapsibleOptions): CollapsibleState => {
    const open = options.open ?? options.defaultOpen ?? false;
    return { open, shown: open };
  },
  options: { open: 'boolean' },
  api: ctx => {
    const change = createChange(ctx);
    // Open at mount: no animation. A find in page match: at once.
    let opening: 'mount' | 'instant' | 'animate' = 'mount';
    ctx.onConnect(() =>
      ctx.store.subscribe(() => {
        const { open, shown } = ctx.store.get();
        if (open && !shown) ctx.store.set({ shown: true });
      }),
    );
    const setOpen = (open: boolean, reason: CollapsibleReason, event?: Event) => {
      opening = reason === 'find-in-page' ? 'instant' : 'animate';
      return change('open', open, { reason, event });
    };
    const bind = (el: HTMLElement) => {
      const cleanup = bindPanel(el, {
        size: (panel, height) => panel.style.setProperty('--collapsible-height', height),
        isOpen: () => ctx.store.get().open,
        isExiting: () => !ctx.store.get().open && ctx.store.get().shown,
        isFindable: () => true,
        opening: () => opening,
        reveal: event => setOpen(true, 'find-in-page', event),
        trigger: () => [...ctx.parts()].find(part => part.slot === 'trigger')?.el,
        subscribe: ctx.store.subscribe,
        settled: () => undefined,
        exited: () => ctx.store.set({ shown: false }),
      });
      opening = 'animate';
      return cleanup;
    };
    return { setOpen, bind };
  },
  agent: { actions: { setOpen: (api, open: boolean) => api.setOpen(open, 'trigger-press') } },
  slots: {
    root: {},
    trigger: {
      role: 'button',
      focus: 'native',
      attrs: (state, view) => ({
        type: 'button',
        'aria-expanded': state.open,
        'aria-controls': view.id('panel'),
      }),
      press: ({ api, store }, event) => api.setOpen(!store.get().open, 'trigger-press', event),
    },
    panel: {
      attrs: (state, view) => ({
        id: view.id('panel'),
        ...hiddenAttrs(state.open || state.shown, true),
        'data-open': state.open ? '' : undefined,
        'data-closed': state.open ? undefined : '',
      }),
      bind: (el, { api }) => api.bind(el),
    },
  },
});

const Collapsible = createParts(collapsible, { root: 'div', trigger: 'button', panel: 'div' });

const meta = {
  title: 'Behaviors/Examples/Behaviors/Motion/bindPanel',
  component: Collapsible.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof Collapsible.Root>;

export default meta;

// The DS Accordion look: `accordionTriggerRecipe` for the trigger. The chevron turns on the
// trigger's `aria-expanded`, and the panel animates its measured height, so both keep their own classes.
const root = 'flex w-440 flex-col';
const trigger = cn('group', accordionTriggerRecipe({ variant: 'primary' }));
const chevron = cn(
  'inline-flex size-24 shrink-0 items-center justify-center rounded-8 text-text-primary',
  'transition-transform duration-[220ms] ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none',
  // Points toward the text in right to left, and down once open.
  'group-aria-expanded:rotate-90 rtl:-scale-x-100 rtl:group-aria-expanded:-rotate-90',
);
// The height comes from `size`; starting and ending styles are the closed ends.
const panel = cn(
  'h-(--collapsible-height) overflow-hidden',
  'transition-[height] duration-[220ms] ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none',
  'data-[ending-style]:h-0 data-[starting-style]:h-0',
);
// Padding goes on an inner box: the panel's own height goes to 0.
const body = 'flex flex-col gap-8 px-12 pt-8 pb-12 font-sans-display text-sm text-text-secondary';

/** Click Blocking rules: the section opens to its height, then grows with its content. Click it again: it closes back to 0. Search the page for denylist (Ctrl+F or Cmd+F): in a browser that supports it, like Chrome, the closed section opens at once and shows the match. */
export const Basic: StoryFn<typeof meta> = () => (
  <Collapsible.Root className={root} data-testid='collapsible'>
    <Collapsible.Trigger className={trigger}>
      <span className={chevron}>
        <ChevronRight />
      </span>
      Blocking rules
    </Collapsible.Trigger>
    <Collapsible.Panel className={panel}>
      <div className={body}>
        <p>Requests from an address on the denylist get a 403 response.</p>
        <p>An address stays there for 24 hours, then it is checked again.</p>
      </div>
    </Collapsible.Panel>
  </Collapsible.Root>
);

/** The section is open as the page loads, with no transition. Tab to Rate limits and press Enter: it closes with the transition, and focus stays on the trigger. */
export const OpenAtFirst: StoryFn<typeof meta> = () => (
  <Collapsible.Root defaultOpen className={root} data-testid='collapsible-open'>
    <Collapsible.Trigger className={trigger}>
      <span className={chevron}>
        <ChevronRight />
      </span>
      Rate limits
    </Collapsible.Trigger>
    <Collapsible.Panel className={panel}>
      <div className={body}>
        <p>Each address may send 100 requests a minute.</p>
        <p>Requests over the limit get a 429 response.</p>
      </div>
    </Collapsible.Panel>
  </Collapsible.Root>
);
