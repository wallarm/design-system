import { useState } from 'react';

import {
  type ChangeDetails,
  createChange,
  createLasso,
  definePrimitive,
  type LassoDraft,
  slotProps,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { cardRecipe, cn, focusRingClasses } from '../../../../recipes';

// The primitives of the "createLasso" page, as the page writes them: a grid of files whose
// rectangle starts on empty space, and a seat map whose rectangle starts anywhere.

interface FilesOptions {
  onSelectedChange?: (selected: string[], details: ChangeDetails) => void;
}

interface FilesState {
  selected: string[];
  /** The rectangle being drawn, or `null`. */
  lasso: LassoDraft | null;
}

const files = definePrimitive({
  name: 'files',
  state: (_options: FilesOptions): FilesState => ({ selected: [], lasso: null }),
  api: ctx => {
    const change = createChange(ctx);
    const selected = () => ctx.store.get().selected;
    return {
      lasso: createLasso<FilesState>(ctx, {
        draft: 'lasso',
        selected,
        set: (keys, details) => change('selected', keys, details),
      }),
      toggle(key: string, event?: Event) {
        const keys = selected().includes(key)
          ? selected().filter(k => k !== key)
          : [...selected(), key];
        change('selected', keys, { reason: 'item-press', event });
      },
      clear: (event: Event) => change('selected', [], { reason: 'clear-press', event }),
    };
  },
  slots: {
    root: {
      role: 'group',
      on: {
        pointerdown: (event, { el, api }) => {
          if (event.target === el) api.lasso.pointerdown(event, el);
        },
        click: (event, { el, api }) => {
          if (event.target === el && !event.shiftKey) api.clear(event);
        },
      },
    },
    file: {
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, { props }) => ({
        type: 'button',
        'aria-pressed': state.selected.includes(props.value),
      }),
      press: (ctx, event) => ctx.api.toggle(ctx.props.value, event),
      bind: (el, { api, props }) => api.lasso.bindItem(el, props.value),
    },
    lasso: {
      attrs: () => ({ 'aria-hidden': 'true' }),
      bind: (el, { api }) => api.lasso.bindStyle(el),
    },
  },
});

const FileGrid = createParts(files, { root: 'div', file: 'button', lasso: 'div' });

interface SeatsOptions {
  /** Seats someone already booked: the rectangle passes over them. */
  taken: string[];
}

interface SeatsState {
  selected: string[];
  lasso: LassoDraft | null;
}

const seats = definePrimitive({
  name: 'seats',
  options: { taken: 'list' },
  state: (_options: SeatsOptions): SeatsState => ({ selected: [], lasso: null }),
  api: ctx => {
    const change = createChange(ctx);
    const selected = () => ctx.store.get().selected;
    return {
      lasso: createLasso<SeatsState>(ctx, {
        draft: 'lasso',
        selected,
        set: (keys, details) => change('selected', keys, details),
        selectable: key => !ctx.options().taken.includes(key),
        message: count => `${count} ${count === 1 ? 'seat' : 'seats'} selected.`,
      }),
      isTaken: (key: string) => ctx.options().taken.includes(key),
      toggle(key: string, event?: Event) {
        if (ctx.options().taken.includes(key)) return;
        const keys = selected().includes(key)
          ? selected().filter(k => k !== key)
          : [...selected(), key];
        change('selected', keys, { reason: 'item-press', event });
      },
    };
  },
  slots: {
    root: {
      role: 'group',
      on: {
        // No target check: a drag can start on a seat. A press that doesn't move is still a click.
        pointerdown: (event, { el, api }) => api.lasso.pointerdown(event, el),
      },
    },
    seat: {
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, { props, api }) => ({
        type: 'button',
        'aria-pressed': state.selected.includes(props.value),
        'aria-disabled': api.isTaken(props.value) || undefined,
      }),
      press: (ctx, event) => ctx.api.toggle(ctx.props.value, event),
      bind: (el, { api, props }) => api.lasso.bindItem(el, props.value),
    },
    lasso: {
      attrs: () => ({ 'aria-hidden': 'true' }),
      bind: (el, { api }) => api.lasso.bindStyle(el),
    },
  },
});

const Seats = createParts(seats, { root: 'div', seat: 'button', lasso: 'div' });

const meta = {
  title: 'Behaviors/Examples/Behaviors/Selection/createLasso',
  component: FileGrid.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof FileGrid.Root>;

export default meta;

// The surface is a secondary DS Card. `overflow-hidden` from the card clips the rectangle at its
// edge; `touch-none select-none` keep a drag from scrolling the page or selecting text.
const surface = cn(
  cardRecipe({ color: 'secondary', interactive: false, disabled: false }),
  'relative min-w-0 touch-none p-16 select-none',
);
const fileGrid = cn(surface, 'grid w-[480px] max-w-full grid-cols-4 gap-16');
// A file is an interactive DS Card: brand when selected, a strong border while the rectangle
// touches it.
const file = cn(
  cardRecipe({ color: 'primary', interactive: true, disabled: false }),
  'h-72 min-w-0 justify-end gap-2 px-12 py-8 text-start',
  'data-lassoed:border-border-strong-primary',
  'aria-pressed:border-border-brand aria-pressed:bg-bg-light-brand',
);
const fileName = 'truncate text-sm font-medium text-text-primary';
const fileMeta = 'text-xs text-text-secondary';
// The rectangle: `bindStyle` places it and hides it while none is drawn.
const rectangle = 'rounded-4 border border-border-brand bg-bg-light-brand/60';
const status = 'mt-8 text-sm text-text-secondary';

const hall = cn(surface, 'inline-flex flex-col items-center gap-8 p-24');
const screenBar = 'mb-8 h-4 w-full rounded-full bg-bg-strong-primary';
const row = 'flex gap-6';
const seat = cn(
  'size-28 rounded-6 border border-border-primary bg-bg-surface-1 text-xs text-text-secondary',
  focusRingClasses,
  'hover:border-border-strong-primary data-lassoed:border-border-strong-primary',
  'aria-pressed:border-border-brand aria-pressed:bg-bg-fill-brand aria-pressed:text-text-primary-alt',
  'aria-disabled:cursor-not-allowed aria-disabled:border-transparent aria-disabled:bg-bg-surface-3 aria-disabled:text-text-tertiary',
);

const FILES = [
  { name: 'Budget.xlsx', size: '24 KB' },
  { name: 'Invoice.pdf', size: '180 KB' },
  { name: 'Logo.svg', size: '6 KB' },
  { name: 'Notes.md', size: '2 KB' },
  { name: 'Photo.jpg', size: '2.4 MB' },
  { name: 'Plan.pdf', size: '96 KB' },
  { name: 'Report.docx', size: '310 KB' },
  { name: 'Roadmap.png', size: '820 KB' },
];

const ROWS = ['A', 'B', 'C', 'D'];
const SEATS_PER_ROW = 8;
const TAKEN = ['A3', 'A4', 'B6', 'C1', 'C2', 'D5'];

/** Drag from an empty spot between the files across Invoice.pdf and Plan.pdf: both are selected when you let go. Hold Shift as you start to add more, or press Escape before you let go to cancel. Click a file to add or remove it, and click empty space to clear. */
export const Files: StoryFn<typeof meta> = () => {
  const [count, setCount] = useState(0);
  const handleSelectedChange = (selected: string[]) => setCount(selected.length);
  return (
    <div data-testid='lasso-files'>
      <FileGrid.Root
        aria-label='Files'
        onSelectedChange={handleSelectedChange}
        className={fileGrid}
      >
        {FILES.map(item => (
          <FileGrid.File key={item.name} value={item.name} className={file}>
            <span className={fileName}>{item.name}</span>
            <span className={fileMeta}>{item.size}</span>
          </FileGrid.File>
        ))}
        <FileGrid.Lasso className={rectangle} />
      </FileGrid.Root>
      <p className={status}>{count} selected</p>
    </div>
  );
};

/** Press on a seat in row A and drag down across rows B and C: every free seat the rectangle touches is picked, and the gray taken seats are skipped. Click a seat to pick it alone; Tab to a seat and press Space to pick it with the keyboard. */
export const SeatMap: StoryFn<typeof meta> = () => (
  <Seats.Root aria-label='Seats' taken={TAKEN} className={hall} data-testid='lasso-seats'>
    <div aria-hidden='true' className={screenBar} />
    {ROWS.map(letter => (
      <div key={letter} className={row}>
        {Array.from({ length: SEATS_PER_ROW }, (_, index) => {
          const key = `${letter}${index + 1}`;
          return (
            <Seats.Seat key={key} value={key} aria-label={`Seat ${key}`} className={seat}>
              {index + 1}
            </Seats.Seat>
          );
        })}
      </div>
    ))}
    <Seats.Lasso className={rectangle} />
  </Seats.Root>
);
