import { useState } from 'react';

import {
  type ChangeDetails,
  createChange,
  createFlip,
  definePrimitive,
  slotProps,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import {
  buttonBaseRecipe,
  buttonRecipe,
  cardRecipe,
  cn,
  listPanelClasses,
} from '../../../../recipes';

// The primitives of the "createFlip" page, as the page writes them: a list that a Shuffle or a
// Sort button reorders, and two lanes an item moves between. Moved items slide to their places.

interface RulesOptions {
  value?: string[];
  onValueChange?: (value: string[], details: ChangeDetails) => void;
}

interface RulesState {
  /** The item keys, in the order they show. */
  value: string[];
}

const shuffled = (order: string[]) => {
  const next = [...order];
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const a = next[i];
    const b = next[j];
    if (a === undefined || b === undefined) continue;
    next[i] = b;
    next[j] = a;
  }
  return next;
};

const rules = definePrimitive({
  name: 'rules',
  state: (options: RulesOptions): RulesState => ({ value: options.value ?? [] }),
  options: { value: 'list' },
  api: ctx => {
    const change = createChange(ctx);
    const flip = createFlip();
    const items = () =>
      [...ctx.parts()]
        .filter(part => part.slot === 'item')
        .map(part => [part.key, part.el] as const);
    const reorder = (next: string[], event?: Event) => {
      // Where each item is before the change: `play` slides it from here.
      flip.snapshot(items());
      change('value', next, { reason: 'action', event });
    };
    return {
      flip,
      items,
      shuffle(event?: Event) {
        const { value } = ctx.store.get();
        let next = shuffled(value);
        while (value.length > 1 && next.every((key, i) => key === value[i])) next = shuffled(value);
        reorder(next, event);
      },
      sort(event?: Event) {
        reorder([...ctx.store.get().value].sort(), event);
      },
    };
  },
  slots: {
    root: {
      // Re-render on a new order, so `update` runs after the commit that shows it.
      track: state => state.value,
      update: (_el, { api }) => api.flip.play(api.items()),
    },
    list: { role: 'list' },
    item: { role: 'listitem', props: slotProps<{ value: string }>({ value: true }) },
    shuffle: {
      role: 'button',
      focus: 'native',
      attrs: () => ({ type: 'button' }),
      press: ({ api }, event) => api.shuffle(event),
    },
    sort: {
      role: 'button',
      focus: 'native',
      attrs: () => ({ type: 'button' }),
      press: ({ api }, event) => api.sort(event),
    },
  },
});

const Rules = createParts(rules, {
  root: 'div',
  list: 'ul',
  item: 'li',
  shuffle: 'button',
  sort: 'button',
});

// Two lanes: each item sits in one, and a press moves it to the other one.

interface AccessOptions {
  value?: Record<string, string>;
  onValueChange?: (value: Record<string, string>, details: ChangeDetails) => void;
}

interface AccessState {
  /** The lane of each item, by item key. */
  value: Record<string, string>;
}

const access = definePrimitive({
  name: 'access',
  state: (options: AccessOptions): AccessState => ({ value: options.value ?? {} }),
  options: { value: 'value' },
  api: ctx => {
    const change = createChange(ctx);
    const flip = createFlip({ duration: 250 });
    const items = () =>
      [...ctx.parts()]
        .filter(part => part.slot === 'item')
        .map(part => [part.key, part.el] as const);
    const elOf = (item: unknown) => [...items()].find(([key]) => key === item)?.[1];
    // A moved item mounts again in its new lane, as a new element: focus it there again.
    let refocus: string | null = null;
    return {
      flip,
      items,
      move(item: string, event?: Event) {
        const { value } = ctx.store.get();
        const lane = value[item] === 'allowed' ? 'blocked' : 'allowed';
        refocus = document.activeElement === elOf(item) ? item : null;
        flip.snapshot(items());
        change('value', { ...value, [item]: lane }, { reason: 'item-press', event });
      },
      settle() {
        flip.play(items());
        const el = refocus === null ? undefined : elOf(refocus);
        refocus = null;
        if (el instanceof HTMLElement && document.activeElement !== el) el.focus();
      },
    };
  },
  slots: {
    root: {
      track: state => state.value,
      update: (_el, { api }) => api.settle(),
    },
    lane: { role: 'group' },
    item: {
      role: 'button',
      focus: 'native',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: () => ({ type: 'button' }),
      press: ({ api, key }, event) => api.move(key ?? '', event),
    },
  },
});

const Access = createParts(access, { root: 'div', lane: 'div', item: 'button' });

const meta = {
  title: 'Behaviors/Examples/Behaviors/Motion/createFlip',
  component: Rules.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof Rules.Root>;

export default meta;

const column = 'flex w-320 flex-col gap-12';
const toolbar = 'flex gap-8';
const button = cn(
  buttonBaseRecipe({
    size: 'small',
    iconOnly: false,
    fullWidth: false,
    loading: false,
    hasNonTextEnd: false,
  }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const list = cn(listPanelClasses, 'flex flex-col gap-4 p-4');
const row = cn(
  cardRecipe({ color: 'primary', interactive: false, disabled: false }),
  'h-auto px-12 py-8 text-sm leading-20 text-text-primary',
);
const board = 'flex flex-wrap items-start gap-16';
const lane = cn(listPanelClasses, 'flex min-h-224 w-200 flex-col gap-4 p-8');
const laneTitle = 'px-4 py-4 text-sm leading-20 font-medium text-text-primary';
const chip = cn(
  cardRecipe({ color: 'primary', interactive: true, disabled: false }),
  'h-auto w-full px-12 py-8 text-start text-sm leading-20 text-text-primary',
);

const RULES = ['Rate limit', 'Geo block', 'Bot filter', 'IP allowlist', 'Auth check'];

/** Press Shuffle: each rule slides to its new place instead of jumping. Press Sort: they slide back into A to Z order. Press Shuffle twice fast: the second slide starts from where each rule is mid-slide. With reduced motion they move at once. */
export const Reorder: StoryFn<typeof meta> = () => {
  const [order, setOrder] = useState(RULES);
  const handleValueChange = (next: string[]) => setOrder(next);
  return (
    <Rules.Root
      value={order}
      onValueChange={handleValueChange}
      className={column}
      data-testid='create-flip-reorder'
    >
      <div className={toolbar}>
        <Rules.Shuffle className={button}>Shuffle</Rules.Shuffle>
        <Rules.Sort className={button}>Sort</Rules.Sort>
      </div>
      <Rules.List aria-label='Rules' className={list}>
        {order.map(rule => (
          <Rules.Item key={rule} value={rule} className={row}>
            {rule}
          </Rules.Item>
        ))}
      </Rules.List>
    </Rules.Root>
  );
};

const LANES = [
  { key: 'allowed', label: 'Allowed' },
  { key: 'blocked', label: 'Blocked' },
];
const SOURCES = ['Office VPN', 'CI runners', 'Scanner', 'Partner API'];

/** Press Scanner: it slides from Allowed to Blocked, and Partner API slides down to make room. Press Scanner again: both slide back. Each lane renders its own items, so the moved one is a new element under the same key. Tab to an item and press Enter: focus stays on it in its new lane. */
export const Lanes: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<Record<string, string>>({
    'Office VPN': 'allowed',
    'CI runners': 'allowed',
    Scanner: 'allowed',
    'Partner API': 'blocked',
  });
  const handleValueChange = (next: Record<string, string>) => setValue(next);
  return (
    <Access.Root
      value={value}
      onValueChange={handleValueChange}
      className={board}
      data-testid='create-flip-lanes'
    >
      {LANES.map(item => (
        <Access.Lane key={item.key} aria-label={item.label} className={lane}>
          <span className={laneTitle}>{item.label}</span>
          {SOURCES.filter(source => value[source] === item.key).map(source => (
            <Access.Item key={source} value={source} className={chip}>
              {source}
            </Access.Item>
          ))}
        </Access.Lane>
      ))}
    </Access.Root>
  );
};
