import { useState } from 'react';

import {
  bindPanel,
  type ChangeDetails,
  createChange,
  createRovingFocus,
  definePrimitive,
  hiddenAttrs,
  slotProps,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { ChevronDown } from '../../../../icons';
import { buttonBaseRecipe, buttonRecipe, cn } from '../../../../recipes';

// The two primitives of the "Define a primitive" page, as the page writes them.

type RatingReason = 'item-press' | 'list-navigation';

interface RatingOptions {
  value?: number;
  defaultValue?: number;
  disabled?: boolean;
  onValueChange?: (value: number, details: ChangeDetails<RatingReason>) => void;
}

interface RatingState {
  value: number;
  stop: string | null;
  disabled: boolean;
}

const starOf = (value: number) => (value > 0 ? String(value) : null);

const rating = definePrimitive({
  name: 'rating',
  state: (options: RatingOptions): RatingState => {
    const value = options.value ?? options.defaultValue ?? 0;
    return { value, stop: starOf(value), disabled: false };
  },
  sync: options => ({ disabled: options.disabled ?? false }),
  options: { value: 'number', disabled: 'boolean' },
  api: ctx => {
    const change = createChange(ctx);
    const roving = createRovingFocus(ctx, {
      key: 'stop',
      orientation: () => 'both',
      loop: () => true,
      preferred: state => starOf(state.value),
      remember: false,
    });
    return {
      roving,
      set: (value: number, reason: RatingReason = 'item-press', event?: Event) =>
        roving.keys().includes(String(value)) && change('value', value, { reason, event }),
    };
  },
  agent: { actions: { setValue: (api, value: number) => api.set(value) } },
  slots: {
    root: {
      role: 'radiogroup',
      attrs: state => ({
        'aria-disabled': state.disabled || undefined,
        'data-disabled': state.disabled ? '' : undefined,
      }),
    },
    star: {
      role: 'radio',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => ({
        type: 'button',
        disabled: state.disabled || undefined,
        'aria-checked': state.value === Number(view.key),
        tabIndex: view.api.roving.tabIndex(state.stop, String(view.key), state.disabled),
        'data-state': state.value >= Number(view.key) ? 'on' : 'off',
      }),
      press: (ctx, event) => ctx.api.set(Number(ctx.key), 'item-press', event),
      on: {
        keydown: (event, ctx) => {
          const to = ctx.api.roving.keydown(event);
          if (to) ctx.api.set(Number(to), 'list-navigation', event);
        },
      },
      bind: (el, ctx) =>
        ctx.api.roving.register(String(ctx.key), el, { disabled: ctx.store.get().disabled }),
      update: (_el, ctx) =>
        ctx.api.roving.update(String(ctx.key), { disabled: ctx.store.get().disabled }),
    },
  },
});

const RatingParts = createParts(rating, { root: 'div', star: 'button' });

type MoreReason = 'trigger-press' | 'find-in-page';

interface MoreOptions {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: ChangeDetails<MoreReason>) => void;
}

const more = definePrimitive({
  name: 'more',
  state: (options: MoreOptions) => {
    const open = options.open ?? options.defaultOpen ?? false;
    return { open, shown: open };
  },
  options: { open: 'boolean' },
  api: ctx => {
    const change = createChange(ctx);
    let opening: 'mount' | 'instant' | 'animate' = 'mount';
    ctx.onConnect(() =>
      ctx.store.subscribe(() => {
        const { open, shown } = ctx.store.get();
        if (open && !shown) ctx.store.set({ shown: true });
      }),
    );
    const setOpen = (open: boolean, reason: MoreReason, event?: Event) => {
      opening = reason === 'find-in-page' ? 'instant' : 'animate';
      return change('open', open, { reason, event });
    };
    const bind = (el: HTMLElement) => {
      const cleanup = bindPanel(el, {
        size: (panel, height) => panel.style.setProperty('--more-height', height),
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

const MoreParts = createParts(more, { root: 'div', trigger: 'button', panel: 'div' });

const meta = {
  title: 'Behaviors/Examples/Core/Define a primitive',
  component: RatingParts.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof RatingParts.Root>;

export default meta;

const STARS = ['1', '2', '3', '4', '5'];

const ratingClasses = 'inline-flex items-center gap-2';
const starClasses = cn(
  buttonBaseRecipe({
    size: 'small',
    iconOnly: true,
    fullWidth: false,
    loading: false,
    hasNonTextEnd: false,
  }),
  buttonRecipe({ variant: 'ghost', color: 'neutral' }),
  "text-lg text-icon-secondary before:content-['☆']",
  "data-[state=on]:text-text-warning data-[state=on]:before:content-['★']",
);
const triggerClasses = cn(
  buttonBaseRecipe({
    size: 'medium',
    iconOnly: false,
    fullWidth: false,
    loading: false,
    hasNonTextEnd: true,
  }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const chevronClasses = cn(
  'size-16 transition-transform duration-200 motion-reduce:transition-none',
  '[[aria-expanded=true]>&]:rotate-180',
);
// bindPanel writes --more-height; the panel animates it from 0 on enter and to 0 on exit.
const panelClasses = cn(
  'h-(--more-height) overflow-hidden transition-[height] duration-200 ease-out',
  'data-ending-style:h-0 data-starting-style:h-0 motion-reduce:transition-none',
);
const panelBody = 'flex flex-col gap-4 pt-8 text-sm text-text-secondary';
const note = 'text-sm text-text-secondary';

/** Click the fourth star: four stars fill and the line reads `4, item-press, from mouse`. Focus a star and press Right Arrow: the next star is checked, and the line reads `list-navigation, from keyboard`. Tab out and Shift+Tab back: focus returns to the checked star. */
export const Rating: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState(0);
  const [last, setLast] = useState('none yet');

  const handleValueChange = (next: number, details: ChangeDetails<RatingReason>) => {
    setValue(next);
    setLast(`${next}, ${details.reason}, from ${details.source}`);
  };

  return (
    <div data-testid='define-rating' className='flex flex-col gap-12'>
      <RatingParts.Root
        aria-label='Detection accuracy'
        value={value}
        onValueChange={handleValueChange}
        className={ratingClasses}
      >
        {STARS.map(star => (
          <RatingParts.Star
            key={star}
            value={star}
            aria-label={`${star} of 5`}
            className={starClasses}
          />
        ))}
      </RatingParts.Root>
      <output data-testid='define-rating-last' className={note}>
        Last change: {last}
      </output>
    </div>
  );
};

/** Press Request details: the panel grows open and the chevron turns. Press it again: the panel shrinks, then hides. While it is closed, its text is still in the page as `hidden="until-found"`, so find in page can match `X-Request-Id` and open it. */
export const Panel: StoryFn<typeof meta> = () => (
  <MoreParts.Root data-testid='define-panel' className='flex w-360 flex-col items-start'>
    <MoreParts.Trigger className={triggerClasses}>
      Request details
      <ChevronDown className={chevronClasses} />
    </MoreParts.Trigger>
    <MoreParts.Panel className={panelClasses}>
      <div className={panelBody}>
        <span>POST /api/v2/login blocked by rule r-1042.</span>
        <span>X-Request-Id: 7f3c9a21</span>
      </div>
    </MoreParts.Panel>
  </MoreParts.Root>
);
