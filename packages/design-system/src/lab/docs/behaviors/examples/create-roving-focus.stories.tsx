import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { createRovingFocus, definePrimitive, slotProps } from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';
import { buttonBaseRecipe, buttonRecipe, cn, separatorRecipe } from '../../../../recipes';

// The primitives of the "createRovingFocus" page, as the page writes them: a formatting toolbar
// (one tab stop, a disabled item the arrows still reach) and a keypad with a `move` of its own.

interface FormatToolbarOptions {
  defaultMarks?: string[];
}

interface FormatToolbarState {
  /** The key of the item that holds the tab stop. */
  stop: string | null;
  /** The marks that are on. */
  marks: string[];
}

const CLEAR = 'clear';

const formatToolbar = definePrimitive({
  name: 'format-toolbar',
  state: (options: FormatToolbarOptions): FormatToolbarState => ({
    stop: null,
    marks: options.defaultMarks ?? [],
  }),
  api: ctx => ({
    roving: createRovingFocus(ctx, {
      key: 'stop',
      orientation: () => 'horizontal',
      loop: () => true,
      // Clear Formatting stays reachable while it's off.
      skipDisabled: false,
    }),
  }),
  slots: {
    root: { role: 'toolbar', attrs: () => ({ 'aria-orientation': 'horizontal' }) },
    mark: {
      role: 'button',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => ({
        type: 'button',
        'aria-pressed': state.marks.includes(String(view.key)),
        tabIndex: view.api.roving.tabIndex(state.stop, String(view.key)),
      }),
      press: ctx => {
        const key = String(ctx.key);
        const { marks } = ctx.store.get();
        ctx.store.set({
          marks: marks.includes(key) ? marks.filter(m => m !== key) : [...marks, key],
        });
      },
      on: {
        keydown: (event, ctx) => {
          ctx.api.roving.keydown(event);
        },
      },
      bind: (el, ctx) => ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
    },
    clear: {
      role: 'button',
      focus: 'roving',
      attrs: (state, view) => {
        const off = state.marks.length === 0;
        return {
          type: 'button',
          'aria-disabled': off || undefined,
          tabIndex: view.api.roving.tabIndex(state.stop, CLEAR, off),
        };
      },
      press: ctx => {
        if (ctx.store.get().marks.length) ctx.store.set({ marks: [] });
      },
      on: {
        keydown: (event, ctx) => {
          ctx.api.roving.keydown(event);
        },
      },
      bind: (el, ctx) =>
        ctx.api.roving.register(CLEAR, el, { disabled: ctx.store.get().marks.length === 0 }),
      update: (_el, ctx) =>
        ctx.api.roving.update(CLEAR, { disabled: ctx.store.get().marks.length === 0 }),
    },
    separator: { role: 'separator', attrs: () => ({ 'aria-orientation': 'vertical' }) },
  },
});

const FormatToolbar = createParts(formatToolbar, {
  root: 'div',
  mark: 'button',
  clear: 'button',
  separator: 'div',
});

// A keypad of nine keys: Up and Down move a row, Left and Right one key.

interface KeypadState {
  stop: string | null;
}

const COLUMNS = 3;

const keypad = definePrimitive({
  name: 'keypad',
  state: (): KeypadState => ({ stop: null }),
  api: ctx => ({
    roving: createRovingFocus(ctx, {
      key: 'stop',
      move: (event, { from, items, rtl }) => {
        if (event.ctrlKey || event.metaKey) return undefined;
        const index = items.findIndex(item => item.key === from.key);
        const by: Record<string, number> = {
          ArrowDown: COLUMNS,
          ArrowUp: -COLUMNS,
          ArrowRight: rtl ? -1 : 1,
          ArrowLeft: rtl ? 1 : -1,
        };
        const step = by[event.key];
        if (step === undefined) return undefined;
        // Past an edge, stay put: the press is still handled, so the page doesn't scroll.
        return (items[index + step] ?? from).key;
      },
    }),
  }),
  slots: {
    root: { role: 'group' },
    key: {
      role: 'button',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => ({
        type: 'button',
        tabIndex: view.api.roving.tabIndex(state.stop, String(view.key)),
      }),
      on: {
        keydown: (event, ctx) => {
          ctx.api.roving.keydown(event);
        },
      },
      bind: (el, ctx) => ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
    },
  },
});

const Keypad = createParts(keypad, { root: 'div', key: 'button' });

const meta = {
  title: 'Behaviors/Examples/Behaviors/Focus and keys/createRovingFocus',
  component: FormatToolbar.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof FormatToolbar.Root>;

export default meta;

// Items look like a ghost, neutral DS Button; a pressed mark like a pressed ToggleButton.
const item = cn(
  buttonBaseRecipe({ size: 'medium', iconOnly: false, hasNonTextEnd: false, fullWidth: false }),
  buttonRecipe({ variant: 'ghost', color: 'neutral' }),
  'aria-pressed:overlay aria-pressed:bg-states-primary-active',
  'aria-disabled:opacity-50 aria-disabled:cursor-not-allowed',
);
const row = 'flex items-center gap-4';
const across = separatorRecipe({ orientation: 'vertical' });
const pad = 'grid w-fit grid-cols-3 gap-4';
const padKey = cn(
  buttonBaseRecipe({ size: 'large', iconOnly: true, hasNonTextEnd: false, fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);

const MARKS = ['Bold', 'Italic', 'Underline', 'Strikethrough'];
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

/** Click Bold to turn it on. Tab into the toolbar and use Left, Right, Home and End to move between the buttons; Tab again leaves it. Clear Formatting is dimmed until a mark is on, and the arrows still reach it. Press it: it dims, and focus stays on it. */
export const FormattingToolbar: StoryFn<typeof meta> = () => (
  <FormatToolbar.Root aria-label='Formatting' className={row} data-testid='format-toolbar'>
    {MARKS.map(mark => (
      <FormatToolbar.Mark key={mark} value={mark} className={item}>
        {mark}
      </FormatToolbar.Mark>
    ))}
    <FormatToolbar.Separator className={across} />
    <FormatToolbar.Clear className={item}>Clear Formatting</FormatToolbar.Clear>
  </FormatToolbar.Root>
);

/** The same toolbar with `dir="rtl"`. Focus Bold and press Left Arrow: focus moves to Italic, the next button in reading order. */
export const RightToLeft: StoryFn<typeof meta> = () => (
  <FormatToolbar.Root
    aria-label='Formatting'
    dir='rtl'
    defaultMarks={['Bold']}
    className={row}
    data-testid='format-toolbar-rtl'
  >
    {MARKS.map(mark => (
      <FormatToolbar.Mark key={mark} value={mark} className={item}>
        {mark}
      </FormatToolbar.Mark>
    ))}
    <FormatToolbar.Separator className={across} />
    <FormatToolbar.Clear className={item}>Clear Formatting</FormatToolbar.Clear>
  </FormatToolbar.Root>
);

/** Focus 5. Up and Down move a row, Left and Right one key. On an edge, the arrow keeps focus where it is. */
export const KeypadMove: StoryFn<typeof meta> = () => (
  <Keypad.Root aria-label='Keypad' className={pad} data-testid='keypad'>
    {KEYS.map(key => (
      <Keypad.Key key={key} value={key} className={padKey}>
        {key}
      </Keypad.Key>
    ))}
  </Keypad.Root>
);
