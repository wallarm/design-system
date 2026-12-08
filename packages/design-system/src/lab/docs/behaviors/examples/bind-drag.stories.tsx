import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  bindDrag,
  type ChangeDetails,
  createChange,
  createDragSession,
  definePrimitive,
  dragThreshold,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';
import {
  buttonBaseRecipe,
  buttonRecipe,
  cardRecipe,
  cn,
  focusRingClasses,
} from '../../../../recipes';

// The primitives of the "bindDrag" page, as the page writes them: a handle that reports how far
// it was dragged, and a scrub label that changes a number with pointer lock.

interface Offset {
  x: number;
  y: number;
}

interface DragReport {
  dx: number;
  dy: number;
  status: 'idle' | 'dragging' | 'dropped' | 'canceled';
}

interface DraggableOptions {
  onOffsetChange?: (offset: Offset, details: ChangeDetails) => void;
  /** Where the drag is: how far the pointer moved since the press, and how it ended. */
  onDragReport?: (report: DragReport) => void;
  /** The handle was clicked, or pressed with Enter or Space. */
  onPress?: () => void;
}

interface DraggableState {
  /** Where the handle rests. */
  offset: Offset;
  /** Where the handle is while it's dragged, or `null`. */
  draft: Offset | null;
}

const STEP = 8;
const KEY_STEPS: Record<string, Offset> = {
  ArrowLeft: { x: -STEP, y: 0 },
  ArrowRight: { x: STEP, y: 0 },
  ArrowUp: { x: 0, y: -STEP },
  ArrowDown: { x: 0, y: STEP },
};

const draggable = definePrimitive({
  name: 'draggable',
  options: { onDragReport: 'callback', onPress: 'callback' },
  state: (_options: DraggableOptions): DraggableState => ({
    offset: { x: 0, y: 0 },
    draft: null,
  }),
  api: ctx => {
    const change = createChange(ctx);
    const report = (next: DragReport) => ctx.options().onDragReport?.(next);
    let stop: (() => void) | undefined;
    // Unmounting mid-drag stops following the pointer.
    ctx.onConnect(() => () => stop?.());
    return {
      pointerdown(event: PointerEvent, el: HTMLElement) {
        // While a drag runs, another press, like a second finger, is ignored.
        if (event.button !== 0 || stop) return;
        const from = ctx.store.get().offset;
        let last = { dx: 0, dy: 0 };
        stop = bindDrag(el, event, {
          threshold: dragThreshold,
          cancelOnEscape: true,
          onMove: ({ x, y }) => {
            last = { dx: x - event.clientX, dy: y - event.clientY };
            ctx.store.set({ draft: { x: from.x + last.dx, y: from.y + last.dy } });
            report({ ...last, status: 'dragging' });
          },
          onEnd: (end, canceled) => {
            stop = undefined;
            const { draft } = ctx.store.get();
            ctx.store.set({ draft: null });
            // A press that never passed the threshold: its click comes next.
            if (draft === null) return;
            report({ ...last, status: canceled ? 'canceled' : 'dropped' });
            if (!canceled) change('offset', draft, { reason: 'drag', event: end });
          },
        });
      },
      press: () => ctx.options().onPress?.(),
      keydown(event: KeyboardEvent) {
        const by = KEY_STEPS[event.key];
        if (!by) return;
        event.preventDefault();
        const { offset } = ctx.store.get();
        change('offset', { x: offset.x + by.x, y: offset.y + by.y }, { reason: 'keyboard', event });
      },
    };
  },
  slots: {
    root: { role: 'group' },
    handle: {
      role: 'button',
      focus: 'native',
      attrs: state => {
        const at = state.draft ?? state.offset;
        return {
          type: 'button',
          'data-dragging': state.draft !== null || undefined,
          style: { transform: `translate(${at.x}px, ${at.y}px)`, touchAction: 'none' },
        };
      },
      press: ctx => ctx.api.press(),
      on: {
        pointerdown: (event, { el, api }) => api.pointerdown(event, el),
        keydown: (event, { api }) => api.keydown(event),
      },
    },
  },
});

const Draggable = createParts(draggable, { root: 'div', handle: 'button' });

interface ScrubOptions {
  defaultValue?: number;
  onValueChange?: (value: number, details: ChangeDetails) => void;
  /** While `true`, a drag doesn't start. */
  locked?: boolean;
}

interface ScrubState {
  value: number;
}

const SCRUB_KEYS: Record<string, number> = {
  ArrowLeft: -1,
  ArrowDown: -1,
  ArrowRight: 1,
  ArrowUp: 1,
};
const clamp = (value: number) => Math.min(100, Math.max(0, value));

const scrub = definePrimitive({
  name: 'scrub',
  options: { locked: 'boolean' },
  state: (options: ScrubOptions): ScrubState => ({ value: options.defaultValue ?? 50 }),
  api: ctx => {
    const change = createChange(ctx);
    // One drag at a time; unmounting ends it as canceled.
    const drags = createDragSession(cancel => ctx.onConnect(() => cancel));
    return {
      pointerdown(event: PointerEvent, el: HTMLElement) {
        if (!drags.accepts(event)) return;
        // Movement is fractional: keep the exact value, and round only what is shown.
        let exact = ctx.store.get().value;
        drags.start(el, event, {
          threshold: dragThreshold,
          lock: true,
          onStart: () => !ctx.options().locked,
          onMove: ({ movementX, event: moved }) => {
            exact = clamp(exact + movementX / 2);
            change('value', Math.round(exact), { reason: 'drag', event: moved });
          },
          onEnd: () => undefined,
        });
      },
      keydown(event: KeyboardEvent) {
        const by = SCRUB_KEYS[event.key];
        if (!by) return;
        event.preventDefault();
        change('value', clamp(ctx.store.get().value + by), { reason: 'keyboard', event });
      },
    };
  },
  slots: {
    root: { role: 'group' },
    label: {
      role: 'slider',
      focus: 'tab-stop',
      attrs: state => ({
        tabIndex: 0,
        'aria-valuemin': 0,
        'aria-valuemax': 100,
        'aria-valuenow': state.value,
        'aria-valuetext': `${state.value}%`,
        style: { touchAction: 'none' },
      }),
      on: {
        pointerdown: (event, { el, api }) => api.pointerdown(event, el),
        keydown: (event, { api }) => api.keydown(event),
      },
    },
  },
});

const Scrub = createParts(scrub, { root: 'div', label: 'span' });

const meta = {
  title: 'Behaviors/Examples/Behaviors/Drag and drop/bindDrag',
  component: Draggable.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof Draggable.Root>;

export default meta;

// The surface is a secondary DS Card; the handle a primary, interactive one.
const surface = cn(
  cardRecipe({ color: 'secondary', interactive: false, disabled: false }),
  'relative h-[200px] w-[480px] max-w-full items-center justify-center select-none',
);
const handle = cn(
  cardRecipe({ color: 'primary', interactive: true, disabled: false }),
  'h-auto min-w-0 cursor-grab px-16 py-8 font-medium text-text-primary',
  'data-dragging:cursor-grabbing data-dragging:border-border-brand data-dragging:shadow-md',
);
const readout = 'mt-8 flex gap-16 text-sm text-text-secondary tabular-nums';
const value = 'font-medium text-text-primary';

const row = 'flex items-center gap-12';
const scrubLabel = cn(
  'cursor-ew-resize select-none rounded-4 text-sm font-medium text-text-primary',
  'underline decoration-dotted underline-offset-4',
  focusRingClasses,
);
const scrubValue = 'w-40 text-end text-sm text-text-secondary tabular-nums';
const lockButton = cn(
  buttonBaseRecipe({ size: 'small', iconOnly: false, hasNonTextEnd: false, fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
  'aria-pressed:overlay aria-pressed:bg-states-primary-active',
);

const STATUS: Record<DragReport['status'], string> = {
  idle: 'Not dragged yet',
  dragging: 'Dragging',
  dropped: 'Dropped',
  canceled: 'Canceled',
};

/** Drag the Drag me card: dx and dy count the pixels from where you pressed. Let go and it stays there. Press Escape before you let go: it jumps back and the status says Canceled. Click it without moving: Clicks goes up, while a drag never counts as a click. Focus it and use the arrow keys to move it 8 pixels. */
export const Handle: StoryFn<typeof meta> = () => {
  const [report, setReport] = useState<DragReport>({ dx: 0, dy: 0, status: 'idle' });
  const [clicks, setClicks] = useState(0);
  const handleDragReport = (next: DragReport) => setReport(next);
  const handlePress = () => setClicks(count => count + 1);
  return (
    <div data-testid='bind-drag-handle'>
      <Draggable.Root
        aria-label='Drag area'
        onDragReport={handleDragReport}
        onPress={handlePress}
        className={surface}
      >
        <Draggable.Handle className={handle}>Drag me</Draggable.Handle>
      </Draggable.Root>
      <p className={readout}>
        <span>
          dx <span className={value}>{report.dx}</span>
        </span>
        <span>
          dy <span className={value}>{report.dy}</span>
        </span>
        <span>{STATUS[report.status]}</span>
        <span>
          Clicks <span className={value}>{clicks}</span>
        </span>
      </p>
    </div>
  );
};

/** Press on Opacity and drag left or right: the value follows the distance, not the position. With a mouse, the cursor hides after 3 pixels, so you can keep going past the edge of the screen. Press Locked and try again: the drag doesn't start. Focus Opacity and use the arrow keys to change it by one. */
export const ScrubLabel: StoryFn<typeof meta> = () => {
  const [opacity, setOpacity] = useState(50);
  const [locked, setLocked] = useState(false);
  const handleValueChange = (next: number) => setOpacity(next);
  const handleLockClick = () => setLocked(on => !on);
  return (
    <Scrub.Root
      aria-label='Layer'
      locked={locked}
      onValueChange={handleValueChange}
      className={row}
      data-testid='bind-drag-scrub'
    >
      <Scrub.Label aria-label='Opacity' className={scrubLabel}>
        Opacity
      </Scrub.Label>
      <span className={scrubValue}>{opacity}%</span>
      <button type='button' aria-pressed={locked} onClick={handleLockClick} className={lockButton}>
        Locked
      </button>
    </Scrub.Root>
  );
};
