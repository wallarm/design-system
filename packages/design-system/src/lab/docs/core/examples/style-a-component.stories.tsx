import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  type ChangeDetails,
  createChange,
  definePrimitive,
  paintStyle,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';
import { buttonBaseRecipe, buttonRecipe, cn, listPanelClasses } from '../../../../recipes';

// A pin toggle and a pointer spot, written the way the page shows them: `definePrimitive`, then
// `createParts`, then recipe classes on the parts.

interface PinOptions {
  pressed?: boolean;
  defaultPressed?: boolean;
  onPressedChange?: (pressed: boolean, details: ChangeDetails<'trigger-press'>) => void;
}

interface PinState {
  pressed: boolean;
}

const pin = definePrimitive({
  name: 'pin',
  state: (options: PinOptions): PinState => ({ pressed: options.defaultPressed ?? false }),
  // `pressed` is not a default controlled key (`open`, `value`, `checked`), so name it.
  controlled: ['pressed'],
  options: { pressed: 'boolean' },
  api: ctx => {
    const change = createChange(ctx);
    return {
      toggle: (event?: Event) =>
        change('pressed', !ctx.store.get().pressed, { reason: 'trigger-press', event }),
    };
  },
  slots: {
    root: {
      role: 'button',
      focus: 'native',
      attrs: state => ({
        type: 'button',
        'aria-pressed': state.pressed,
        'data-state': state.pressed ? 'on' : 'off',
      }),
      press: (ctx, event) => ctx.api.toggle(event),
    },
  },
});

const { Root: Pin } = createParts(pin, { root: 'button' });

interface SpotState {
  x: number;
  y: number;
  inside: boolean;
}

const spot = definePrimitive({
  name: 'spot',
  state: (): SpotState => ({ x: 0, y: 0, inside: false }),
  api: () => ({}),
  slots: {
    root: {
      attrs: state => ({ 'data-inside': state.inside ? '' : undefined }),
      on: {
        pointerenter: (_event, ctx) => ctx.store.set({ inside: true }),
        pointerleave: (_event, ctx) => ctx.store.set({ inside: false }),
        pointermove: (event, ctx) => {
          const box = ctx.el.getBoundingClientRect();
          ctx.store.set({ x: event.clientX - box.left, y: event.clientY - box.top });
        },
      },
    },
    dot: {
      attrs: state => ({ 'aria-hidden': 'true', 'data-inside': state.inside ? '' : undefined }),
      // The position changes on every move; the attrs above don't read it, so no part re-renders.
      bind: (el, ctx) =>
        paintStyle(
          el,
          () => `--spot-x:${ctx.store.get().x}px;--spot-y:${ctx.store.get().y}px`,
          ctx.store.subscribe,
        ),
    },
  },
});

const { Root: Spot, Dot: SpotDot } = createParts(spot, { root: 'div', dot: 'span' });

const meta = {
  title: 'Behaviors/Examples/Core/Style a component',
  component: Pin,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof Pin>;

export default meta;

const pair = 'grid grid-cols-2 gap-24';
const column = 'flex flex-col items-start gap-8';
const caption = 'text-xs text-text-secondary';
const pinClasses = cn(
  buttonBaseRecipe({ size: 'medium', iconOnly: false, hasNonTextEnd: false, fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
  // The pressed fill, and a check mark so the state never relies on color alone.
  "data-[state=on]:bg-states-primary-pressed data-[state=on]:after:content-['✓']",
);
const area = cn(
  listPanelClasses,
  'relative h-160 w-320 overflow-hidden touch-none ps-12 pt-12 text-sm text-text-secondary',
);
// `--spot-x` and `--spot-y` are measured from the left edge, so the sides stay physical.
const dot = cn(
  'pointer-events-none absolute left-(--spot-x) top-(--spot-y) size-12 -translate-1/2 rounded-full',
  'bg-bg-fill-brand opacity-0 transition-opacity duration-150 motion-reduce:transition-none',
  'data-inside:opacity-100',
);

/** Press both buttons. Each one toggles `aria-pressed` and `data-state="on"`, but only the one with recipes shows it: a pressed fill and a check mark. Switch the theme in the toolbar: the recipe colors follow it. */
export const UnstyledAndStyled: StoryFn<typeof meta> = () => (
  <div data-testid='style-pair' className={pair}>
    <div className={column}>
      <span className={caption}>Unstyled</span>
      <Pin data-testid='style-pin-plain'>Pin rule</Pin>
    </div>
    <div className={column}>
      <span className={caption}>With recipes</span>
      <Pin data-testid='style-pin' className={pinClasses}>
        Pin rule
      </Pin>
    </div>
  </div>
);

/** Move the pointer over the panel: the dot follows it. `paintStyle` writes `--spot-x` and `--spot-y` on the dot from the store on each move, with no React render. Leave the panel and the dot fades out. */
export const PaintStyle: StoryFn<typeof meta> = () => (
  <Spot data-testid='style-spot' className={area}>
    Move the pointer here
    <SpotDot className={dot} />
  </Spot>
);
