import { useState } from 'react';

import {
  accessibleName,
  announce,
  type ChangeDetails,
  createChange,
  createDragPreview,
  createDragSession,
  definePrimitive,
  dragThreshold,
  slotProps,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { cardRecipe, cn, focusRingClasses, listPanelClasses } from '../../../../recipes';

// The primitive of the "createDragPreview" page, as the page writes it: cards that move between
// lanes. A drag carries a copy of the card; a click or Enter sends it to the other lane.

/** The lane of each card, by card key. */
type Lanes = Record<string, string>;

interface TasksOptions {
  value?: Lanes;
  onValueChange?: (value: Lanes, details: ChangeDetails) => void;
}

interface TasksState {
  value: Lanes;
  /** The card being dragged, until its copy lands. */
  dragging: string | null;
  /** The lane under the pointer while a drag runs. */
  over: string | null;
}

// The floating copy: raised, a little larger.
const previewClasses = 'rounded-8 shadow-lg scale-[1.02]';

const tasks = definePrimitive({
  name: 'tasks',
  state: (options: TasksOptions): TasksState => ({
    value: options.value ?? {},
    dragging: null,
    over: null,
  }),
  options: { value: 'value' },
  api: ctx => {
    const change = createChange(ctx);
    const drags = createDragSession(cancel => ctx.onConnect(() => cancel));
    const preview = createDragPreview({ className: previewClasses });
    // Unmounting mid-drop removes the copy.
    ctx.onConnect(() => preview.stop);
    // Which drop is the latest: an older one landing late leaves a new drag alone.
    let drops = 0;

    const elOf = (slot: string, key: string) =>
      [...ctx.parts()].find(part => part.slot === slot && part.key === key)?.el;
    const laneAt = (x: number, y: number) =>
      [...ctx.parts()].find(part => {
        if (part.slot !== 'lane') return false;
        const box = part.el.getBoundingClientRect();
        return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
      })?.key ?? null;

    const moveTo = (card: string, lane: string, details: { reason: string; event?: Event }) => {
      const { value } = ctx.store.get();
      if (value[card] === lane) return;
      if (!change('value', { ...value, [card]: lane }, details)) return;
      const cardEl = elOf('card', card);
      const laneEl = elOf('lane', lane);
      announce(
        `${(cardEl && accessibleName(cardEl)) || card} moved to ${(laneEl && accessibleName(laneEl)) || lane}`,
      );
    };

    return {
      pointerdown(event: PointerEvent, card: string, el: HTMLElement) {
        if (!drags.accepts(event)) return;
        let started = false;
        drags.start(el, event, {
          threshold: dragThreshold,
          cancelOnEscape: true,
          onStart: () => {
            // Copy the card before it turns into its placeholder.
            preview.start(el, event.clientX, event.clientY);
            started = true;
            drops++;
            ctx.store.set({ dragging: card });
          },
          onMove: ({ x, y }) => {
            preview.move(x, y);
            ctx.store.set({ over: laneAt(x, y) });
          },
          onEnd: (end, canceled) => {
            // A press that never passed the threshold: its click comes next.
            if (!started) return;
            const { over } = ctx.store.get();
            ctx.store.set({ over: null });
            if (over && !canceled) moveTo(card, over, { reason: 'drag', event: end });
            const drop = ++drops;
            // The card may have moved to another lane: fly to wherever it is now.
            void preview
              .drop(() => elOf('card', card))
              .then(() => {
                if (drop === drops) ctx.store.set({ dragging: null });
              });
          },
        });
      },
      /** A click, Enter or Space: the card goes to the other lane. */
      press(card: string, event?: Event) {
        const lanes = [...ctx.parts()].filter(part => part.slot === 'lane').map(part => part.key);
        const other = lanes.find(lane => lane !== ctx.store.get().value[card]);
        if (other) moveTo(card, other, { reason: 'item-press', event });
      },
    };
  },
  slots: {
    root: { role: 'group' },
    lane: {
      role: 'group',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, { key }) => ({
        'data-over': state.dragging && state.over === key ? '' : undefined,
      }),
    },
    card: {
      role: 'button',
      focus: 'native',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, { key }) => ({
        type: 'button',
        'data-dragging': state.dragging === key ? '' : undefined,
      }),
      press: ({ api, key }, event) => api.press(key ?? '', event),
      on: {
        pointerdown: (event, { api, key, el }) => api.pointerdown(event, key ?? '', el),
      },
    },
  },
});

const Tasks = createParts(tasks, { root: 'div', lane: 'div', card: 'button' });

const meta = {
  title: 'Behaviors/Examples/Behaviors/Drag and drop/createDragPreview',
  component: Tasks.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof Tasks.Root>;

export default meta;

const board = 'flex flex-wrap items-start gap-16';
const lane = cn(
  listPanelClasses,
  'flex min-h-160 w-240 flex-col gap-8 p-8 transition-colors',
  // The lane a drop would land in.
  'data-over:border-border-strong-brand data-over:bg-bg-light-primary',
);
const laneTitle = 'px-4 py-4 text-sm leading-20 font-medium text-text-primary';
const card = cn(
  cardRecipe({ color: 'primary', interactive: true, disabled: false }),
  focusRingClasses,
  'h-auto w-full min-w-0 cursor-grab touch-none p-12 text-start text-sm leading-20 text-text-primary select-none',
  // The source stays in the page as the placeholder while its copy floats.
  'data-dragging:border-dashed data-dragging:border-border-brand data-dragging:bg-bg-light-brand data-dragging:text-text-secondary data-dragging:shadow-none',
);

const CARDS = [
  { key: 'keys', label: 'Rotate API keys' },
  { key: 'rules', label: 'Review blocked requests' },
  { key: 'limits', label: 'Update rate limits' },
];
const LANES = [
  { key: 'todo', label: 'To do' },
  { key: 'done', label: 'Done' },
];

/** Drag Rotate API keys onto Done and let go: a raised copy follows the pointer while the card stays behind as a dashed placeholder, then the copy flies to the card's new place. Press Escape before you let go: the copy flies back. Click a card, or focus it and press Enter, to send it to the other lane without a drag. */
export const Cards: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<Lanes>({ keys: 'todo', rules: 'todo', limits: 'done' });
  const handleValueChange = (next: Lanes) => setValue(next);
  return (
    <Tasks.Root
      aria-label='Tasks'
      value={value}
      onValueChange={handleValueChange}
      className={board}
      data-testid='create-drag-preview-cards'
    >
      {LANES.map(item => (
        <Tasks.Lane key={item.key} value={item.key} aria-label={item.label} className={lane}>
          <span className={laneTitle}>{item.label}</span>
          {CARDS.filter(task => value[task.key] === item.key).map(task => (
            <Tasks.Card key={task.key} value={task.key} className={card}>
              {task.label}
            </Tasks.Card>
          ))}
        </Tasks.Lane>
      ))}
    </Tasks.Root>
  );
};
