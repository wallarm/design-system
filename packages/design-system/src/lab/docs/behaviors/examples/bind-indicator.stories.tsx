import {
  bindIndicator,
  createRovingFocus,
  definePrimitive,
  slotProps,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import {
  cn,
  segmentedControlIndicatorClasses,
  segmentedControlItemClasses,
  segmentedControlRecipe,
  tabsIndicatorRecipe,
  tabsListRecipe,
  tabsTriggerRecipe,
} from '../../../../recipes';

// The primitive of the "bindIndicator" page, as the page writes it: a single-choice list of
// options (a radio group) with an indicator that slides to the checked option.

interface SegmentsOptions {
  defaultValue?: string;
}

interface SegmentsState {
  /** The checked option. */
  value: string | null;
  /** The key of the option that holds the tab stop. */
  stop: string | null;
}

const BOX_VARS = [
  ['--left', 'left'],
  ['--top', 'top'],
  ['--width', 'width'],
  ['--height', 'height'],
] as const;

const segments = definePrimitive({
  name: 'segments',
  state: (options: SegmentsOptions): SegmentsState => ({
    value: options.defaultValue ?? null,
    stop: null,
  }),
  api: ctx => ({
    roving: createRovingFocus(ctx, {
      key: 'stop',
      orientation: () => 'horizontal',
      loop: () => true,
      preferred: state => state.value,
      remember: false,
    }),
  }),
  slots: {
    root: { role: 'radiogroup' },
    option: {
      role: 'radio',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => {
        const key = String(view.key);
        const checked = state.value === key;
        return {
          type: 'button',
          id: view.id('option', key),
          'aria-checked': checked,
          'data-state': checked ? 'checked' : 'unchecked',
          'data-selected': checked || undefined,
          tabIndex: view.api.roving.tabIndex(state.stop, key),
        };
      },
      press: ctx => ctx.store.set({ value: String(ctx.key) }),
      on: {
        keydown: (event, ctx) => {
          const moved = ctx.api.roving.keydown(event);
          if (moved !== undefined) ctx.store.set({ value: moved });
        },
      },
      bind: (el, ctx) => ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
    },
    // Put it inside the root, which positions it.
    indicator: {
      props: slotProps<{ followHover?: boolean }>({ followHover: true }),
      attrs: () => ({ 'aria-hidden': 'true' }),
      bind: (el, ctx) =>
        bindIndicator({
          list: () => el.parentElement,
          active: () => {
            const { value } = ctx.store.get();
            return value === null ? undefined : document.getElementById(ctx.id('option', value));
          },
          itemSelector: '[role="radio"]',
          subscribe: listener => ctx.store.subscribe(listener),
          followHover: () => Boolean(ctx.props.followHover),
          write: box => {
            for (const [name, side] of BOX_VARS) {
              if (box) el.style.setProperty(name, `${box[side]}px`);
              else el.style.removeProperty(name);
            }
            el.hidden = !box;
          },
        }),
    },
  },
});

const Segments = createParts(segments, {
  root: 'div',
  option: 'button',
  indicator: 'span',
});

const meta = {
  title: 'Behaviors/Examples/Behaviors/Lists/bindIndicator',
  component: Segments.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof Segments.Root>;

export default meta;

// The DS SegmentedControl look. The track positions the pill (`relative`), options sit above it
// (their recipe is `relative` too), and the pill slides.
const track = cn(segmentedControlRecipe({ fullWidth: false }), 'relative');
const pill = cn(
  'absolute transition-[left,width] duration-150 motion-reduce:transition-none',
  segmentedControlIndicatorClasses,
);
const option = cn(
  segmentedControlItemClasses,
  'data-[state=checked]:text-text-primary hover:data-[state=unchecked]:text-text-primary',
);

// The DS Tabs look: a line under the option, on the list's bottom border.
const tabList = cn(tabsListRecipe({ size: 'medium' }), 'w-fit');
const tab = tabsTriggerRecipe({ size: 'medium' });
const line = cn(
  'absolute transition-[left,width] duration-150 motion-reduce:transition-none',
  tabsIndicatorRecipe({ variant: 'default' }),
);

const VIEWS = ['List', 'Board', 'Calendar', 'Timeline'];
const RANGES = ['Last hour', 'Last 24 hours', 'Last 7 days', 'Last 30 days'];

/** Click Calendar: the pill slides from Board to it. Tab in, then press Right Arrow or Left Arrow: the next view is checked and the pill follows. Resize the window or zoom in: the pill stays on Calendar. */
export const Segmented: StoryFn<typeof meta> = () => (
  <Segments.Root aria-label='View' defaultValue='Board' className={track} data-testid='segments'>
    <Segments.Indicator className={pill} />
    {VIEWS.map(view => (
      <Segments.Option key={view} value={view} className={option}>
        {view}
      </Segments.Option>
    ))}
  </Segments.Root>
);

/** Move the mouse over the tabs: the line follows the one under the pointer, and goes back to Last 24 hours when the pointer leaves the list. Click a tab to check it. */
export const FollowHover: StoryFn<typeof meta> = () => (
  <Segments.Root
    aria-label='Time range'
    defaultValue='Last 24 hours'
    className={tabList}
    data-testid='segments-hover'
  >
    {RANGES.map(range => (
      <Segments.Option key={range} value={range} className={tab}>
        {range}
      </Segments.Option>
    ))}
    <Segments.Indicator followHover className={line} />
  </Segments.Root>
);

/** The same list with `dir="rtl"`: the pill starts on Board, now second from the right, and slides the same way the options move. */
export const RightToLeft: StoryFn<typeof meta> = () => (
  <Segments.Root
    aria-label='View'
    dir='rtl'
    defaultValue='Board'
    className={track}
    data-testid='segments-rtl'
  >
    <Segments.Indicator className={pill} />
    {VIEWS.map(view => (
      <Segments.Option key={view} value={view} className={option}>
        {view}
      </Segments.Option>
    ))}
  </Segments.Root>
);
