import { useState } from 'react';

import {
  bindDrag,
  type ChangeDetails,
  createChange,
  createDragSession,
  definePrimitive,
  dragThreshold,
  slotProps,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import {
  AudioWaveform,
  ChevronsLeftRight,
  File,
  FileText,
  Folder,
  Mail,
  MessageSquare,
  PanelLeft,
} from '../../../../icons';
import {
  badgeRecipe,
  buttonBaseRecipe,
  buttonRecipe,
  cardRecipe,
  cn,
  focusRingClasses,
  menuItemRecipe,
} from '../../../../recipes';

// The drags of the "bindDrag" page, ported from UI SDK's bindDrag examples
// (examples/behaviors/react/bind-drag*.tsx at 64223f12) and built on our exports: a sidebar that
// collapses, a splitter, a scrub label with pointer lock, a before and after slider, and a dial.

const sizes = { size: 'small', iconOnly: false, hasNonTextEnd: false, fullWidth: false } as const;
const surface = cn(
  cardRecipe({ color: 'secondary', interactive: false, disabled: false }),
  'h-auto w-[520px] max-w-full items-stretch overflow-hidden p-0',
);
const hint = 'text-xs text-text-secondary tabular-nums';
const heading = 'text-sm font-medium text-text-primary';
// A thin divider with a wider hit area, in the DS border tokens.
const divider = cn(
  focusRingClasses,
  'relative w-4 shrink-0 cursor-col-resize bg-border-primary-light',
  'before:absolute before:-inset-x-6 before:inset-y-0 hover:bg-border-brand data-dragging:bg-border-brand',
);

// ---------------------------------------------------------------------------------------------
// Workspace: a mail sidebar that resizes, and collapses to icons past a threshold.

const FOLDERS: Record<string, { name: string; Icon: typeof Mail; messages: [string, string][] }> = {
  inbox: {
    name: 'Inbox',
    Icon: Mail,
    messages: [
      ['Maya', 'Lunch on Friday?'],
      ['Leo', 'Photos from the trip'],
      ['Ana', 'Book club pick for May'],
      ['Sam', 'Weekend hike'],
    ],
  },
  drafts: { name: 'Drafts', Icon: FileText, messages: [['Ivy', 'Birthday plans']] },
  sent: {
    name: 'Sent',
    Icon: MessageSquare,
    messages: [
      ['Tom', 'Moving day checklist'],
      ['Zoe', 'The recipe you asked for'],
    ],
  },
  archive: {
    name: 'Archive',
    Icon: Folder,
    messages: [
      ['Kai', 'Concert tickets'],
      ['Uma', 'Garden photos'],
      ['Raj', 'Thanks for dinner'],
    ],
  },
};

const RAIL = 48;
const MIN_WIDTH = 128;
const MAX_WIDTH = 280;
const COLLAPSE_AT = (RAIL + MIN_WIDTH) / 2;
const MAIN_WIDTH = 96;

interface WorkspaceOptions {
  onSizeChange?: (size: number, details: ChangeDetails) => void;
}

interface WorkspaceState {
  folder: string;
  /** The sidebar's width; 0 is collapsed to icons. */
  size: number;
  /** The width it opens to again. */
  opened: number;
  draft: number | null;
}

const workspace = definePrimitive({
  name: 'workspace',
  state: (_options: WorkspaceOptions): WorkspaceState => ({
    folder: 'inbox',
    size: 160,
    opened: 160,
    draft: null,
  }),
  api: ctx => {
    const { store } = ctx;
    const change = createChange(ctx);
    let root: HTMLElement | undefined;
    const limit = () => Math.min(MAX_WIDTH, (root?.clientWidth ?? MAX_WIDTH) - MAIN_WIDTH);
    const resize = (size: number, reason: string, event?: Event) => {
      if (size) store.set({ opened: size });
      change('size', size, { reason, event });
    };
    let stop: (() => void) | undefined;
    ctx.onConnect(() => () => stop?.());
    return {
      bindRoot(el: HTMLElement) {
        root = el;
      },
      open: (folder: string) => store.set({ folder }),
      toggle(event?: Event) {
        const { size, opened } = store.get();
        resize(size ? 0 : Math.min(opened, limit()), 'press', event);
      },
      pointerdown(event: PointerEvent, el: HTMLElement) {
        const sidebar = el.previousElementSibling;
        if (event.button !== 0 || !(sidebar instanceof HTMLElement)) return;
        // Where the pointer took hold of the divider, from the sidebar's edge.
        const grab = event.clientX - sidebar.offsetWidth;
        stop?.();
        stop = bindDrag(el, event, {
          threshold: dragThreshold,
          cancelOnEscape: true,
          onMove: ({ x }) => {
            const pointer = Math.round(x - grab);
            const width = Math.min(limit(), Math.max(MIN_WIDTH, pointer));
            store.set({ draft: pointer < COLLAPSE_AT ? 0 : width });
          },
          onEnd: (end, canceled) => {
            const { draft } = store.get();
            stop = undefined;
            store.set({ draft: null });
            if (!canceled && draft !== null) resize(draft, 'drag', end);
          },
        });
      },
      keydown(event: KeyboardEvent) {
        const widest = limit();
        const size = Math.min(store.get().size, widest);
        const next = {
          ArrowLeft: size - 16 < MIN_WIDTH ? 0 : size - 16,
          ArrowRight: size ? Math.min(widest, size + 16) : MIN_WIDTH,
          Home: MIN_WIDTH,
          End: widest,
          Enter: size ? 0 : Math.min(store.get().opened, widest),
        }[event.key];
        if (next === undefined) return;
        event.preventDefault();
        resize(next, 'keyboard', event);
      },
    };
  },
  slots: {
    root: {
      attrs: state => {
        const size = state.draft ?? state.size;
        return {
          style: { '--sidebar': `${size || RAIL}px` },
          'data-collapsed': !size || undefined,
          'data-dragging': state.draft !== null || undefined,
        };
      },
      bind: (el, ctx) => ctx.api.bindRoot(el),
    },
    sidebar: { attrs: (_state, view) => ({ id: view.id('sidebar') }) },
    folder: {
      role: 'button',
      focus: 'native',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => ({
        type: 'button',
        'aria-current': state.folder === view.key || undefined,
      }),
      press: ctx => ctx.api.open(String(ctx.key)),
    },
    divider: {
      role: 'separator',
      focus: 'tab-stop',
      attrs: (state, view) => {
        const size = state.draft ?? state.size;
        return {
          tabIndex: 0,
          'aria-orientation': 'vertical',
          'aria-controls': view.id('sidebar'),
          'aria-valuenow': size || RAIL,
          'aria-valuemin': RAIL,
          'aria-valuemax': MAX_WIDTH,
          'aria-valuetext': size ? `${size} pixels` : 'Collapsed',
          'data-dragging': state.draft !== null || undefined,
          style: { touchAction: 'none' },
        };
      },
      on: {
        pointerdown: (event, ctx) => ctx.api.pointerdown(event, ctx.el),
        keydown: (event, ctx) => ctx.api.keydown(event),
      },
    },
    toggle: {
      role: 'button',
      focus: 'native',
      attrs: (state, view) => ({
        type: 'button',
        'aria-expanded': (state.draft ?? state.size) > 0,
        'aria-controls': view.id('sidebar'),
      }),
      press: (ctx, event) => ctx.api.toggle(event),
    },
  },
});

const Workspace = createParts(workspace, {
  root: 'div',
  sidebar: 'nav',
  folder: 'button',
  divider: 'div',
  toggle: 'button',
});

const workspaceRoot = cn(surface, 'flex h-[240px] flex-row');
const sidebar = 'flex w-(--sidebar) shrink-0 flex-col gap-1 overflow-hidden p-6';
const folderButton = cn(
  menuItemRecipe({ variant: 'default', inset: false }),
  focusRingClasses,
  'shrink-0 gap-8 text-start aria-[current]:bg-states-primary-default-alt',
  'in-data-collapsed:justify-center in-data-collapsed:px-0 [&>svg]:shrink-0',
);
const collapsedHidden = 'in-data-collapsed:sr-only';
const ghostIcon = cn(
  buttonBaseRecipe({ ...sizes, iconOnly: true }),
  buttonRecipe({ variant: 'ghost', color: 'neutral' }),
);

// Children of `Workspace.Root`: `Workspace.useRoot` reads the open folder only inside the Root.
function OpenFolderName() {
  const folder = Workspace.useRoot(state => state.folder) ?? 'inbox';
  return <h3 className={heading}>{FOLDERS[folder]?.name}</h3>;
}

function OpenFolderMessages() {
  const folder = Workspace.useRoot(state => state.folder) ?? 'inbox';
  return (
    <ul className='flex flex-col gap-6'>
      {(FOLDERS[folder]?.messages ?? []).map(([sender, subject]) => (
        <li key={subject} className='flex flex-col text-sm text-text-primary'>
          <strong className='font-medium'>{sender}</strong>
          <span className={cn(hint, 'truncate')}>{subject}</span>
        </li>
      ))}
    </ul>
  );
}

// ---------------------------------------------------------------------------------------------
// Splitter: the two panes "Use it" builds.

interface SplitOptions {
  defaultSize?: number;
  onSizeChange?: (size: number, details: ChangeDetails) => void;
}

interface SplitState {
  size: number;
  draft: number | null;
}

const clampSplit = (size: number) => Math.round(Math.min(80, Math.max(20, size)));

const split = definePrimitive({
  name: 'split',
  options: { defaultSize: 'number' },
  state: (options: SplitOptions): SplitState => ({ size: options.defaultSize ?? 50, draft: null }),
  api: ctx => {
    const { store } = ctx;
    const change = createChange(ctx);
    let stop: (() => void) | undefined;
    ctx.onConnect(() => () => stop?.());
    return {
      pointerdown(event: PointerEvent, el: HTMLElement) {
        const root = el.parentElement;
        if (event.button !== 0 || !root) return;
        stop?.();
        stop = bindDrag(el, event, {
          threshold: dragThreshold,
          cancelOnEscape: true,
          onMove: ({ x }) => {
            const box = root.getBoundingClientRect();
            store.set({ draft: clampSplit(((x - box.left) / box.width) * 100) });
          },
          onEnd: (end, canceled) => {
            const { draft } = store.get();
            stop = undefined;
            store.set({ draft: null });
            if (!canceled && draft !== null) change('size', draft, { reason: 'drag', event: end });
          },
        });
      },
      keydown(event: KeyboardEvent) {
        const steps: Record<string, number> = { ArrowLeft: -5, ArrowRight: 5 };
        const by = steps[event.key];
        if (!by) return;
        event.preventDefault();
        change('size', clampSplit(store.get().size + by), { reason: 'keyboard', event });
      },
    };
  },
  slots: {
    root: {
      attrs: state => ({
        style: { '--split': `${state.draft ?? state.size}%` },
        'data-dragging': state.draft !== null || undefined,
      }),
    },
    divider: {
      role: 'separator',
      focus: 'tab-stop',
      attrs: state => ({
        tabIndex: 0,
        'aria-orientation': 'vertical',
        'aria-valuenow': state.draft ?? state.size,
        'aria-valuemin': 20,
        'aria-valuemax': 80,
        'data-dragging': state.draft !== null || undefined,
        style: { touchAction: 'none' },
      }),
      on: {
        pointerdown: (event, ctx) => ctx.api.pointerdown(event, ctx.el),
        keydown: (event, ctx) => ctx.api.keydown(event),
      },
    },
  },
});

const Split = createParts(split, { root: 'div', divider: 'div' });

const pane = 'flex items-center justify-center text-sm text-text-secondary';

// ---------------------------------------------------------------------------------------------
// Scrub: a label that changes a number with pointer lock.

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
const clamp100 = (value: number) => Math.min(100, Math.max(0, value));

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
            exact = clamp100(exact + movementX / 2);
            change('value', Math.round(exact), { reason: 'drag', event: moved });
          },
          onEnd: () => undefined,
        });
      },
      keydown(event: KeyboardEvent) {
        const by = SCRUB_KEYS[event.key];
        if (!by) return;
        event.preventDefault();
        change('value', clamp100(ctx.store.get().value + by), { reason: 'keyboard', event });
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
        pointerdown: (event, ctx) => ctx.api.pointerdown(event, ctx.el),
        keydown: (event, ctx) => ctx.api.keydown(event),
      },
    },
  },
});

const Scrub = createParts(scrub, { root: 'div', label: 'span' });

const scrubRow = 'flex items-center gap-12';
const scrubLabel = cn(
  'cursor-ew-resize rounded-4 text-sm font-medium text-text-primary select-none',
  'underline decoration-dotted underline-offset-4',
  focusRingClasses,
);
const scrubValue = 'w-40 text-end text-sm text-text-secondary tabular-nums';
const lockButton = cn(
  buttonBaseRecipe(sizes),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
  'aria-pressed:overlay aria-pressed:bg-states-primary-active',
);

// ---------------------------------------------------------------------------------------------
// Compare: a before and after slider; the press itself moves the handle.

interface CompareOptions {
  onPositionChange?: (position: number, details: ChangeDetails) => void;
}

interface CompareState {
  position: number;
}

const COMPARE_KEYS: Record<string, number> = {
  ArrowLeft: -5,
  ArrowDown: -5,
  ArrowRight: 5,
  ArrowUp: 5,
  Home: -100,
  End: 100,
};

const compare = definePrimitive({
  name: 'compare',
  state: (_options: CompareOptions): CompareState => ({ position: 50 }),
  api: ctx => {
    const { store } = ctx;
    const change = createChange(ctx);
    let stop: (() => void) | undefined;
    ctx.onConnect(() => () => stop?.());
    return {
      pointerdown(event: PointerEvent, el: HTMLElement) {
        if (event.button !== 0) return;
        const moveTo = (pointer: PointerEvent) => {
          const box = el.getBoundingClientRect();
          const position = ((pointer.clientX - box.left) / box.width) * 100;
          change('position', clamp100(position), { reason: 'drag', event: pointer });
        };
        stop?.();
        moveTo(event);
        stop = bindDrag(el, event, {
          onMove: sample => moveTo(sample.event),
          onEnd: () => {
            stop = undefined;
          },
        });
      },
      keydown(event: KeyboardEvent) {
        const by = COMPARE_KEYS[event.key];
        if (!by) return;
        event.preventDefault();
        change('position', clamp100(Math.round(store.get().position) + by), {
          reason: 'keyboard',
          event,
        });
      },
    };
  },
  slots: {
    root: { attrs: state => ({ style: { '--position': `${state.position}%` } }) },
    slider: {
      role: 'slider',
      focus: 'tab-stop',
      attrs: state => ({
        tabIndex: 0,
        'aria-valuemin': 0,
        'aria-valuemax': 100,
        'aria-valuenow': Math.round(state.position),
        'aria-valuetext': `${Math.round(state.position)}%`,
        // A vertical swipe still scrolls the page.
        style: { touchAction: 'pan-y' },
      }),
      on: {
        pointerdown: (event, ctx) => ctx.api.pointerdown(event, ctx.el),
        keydown: (event, ctx) => ctx.api.keydown(event),
      },
    },
  },
});

const Compare = createParts(compare, { root: 'div', slider: 'div' });

// Two looks of one drawn photo, in DS tokens: a gray morning and a warm sunrise.
const LOOKS = {
  original: {
    label: 'Original photo: a sailboat below two hills on a gray morning',
    sky: 'fill-bg-light-primary',
    sun: 'fill-bg-surface-1',
    far: 'fill-bg-strong-primary',
    near: 'fill-border-strong-primary',
    sea: 'fill-border-primary',
  },
  edited: {
    label: 'Edited photo: the same sailboat and hills in a warm sunrise',
    sky: 'fill-bg-light-warning',
    sun: 'fill-bg-surface-1',
    far: 'fill-bg-fill-warning',
    near: 'fill-bg-fill-danger',
    sea: 'fill-bg-fill-info',
  },
} as const;

const compareRoot =
  'relative aspect-[16/9] w-[480px] max-w-full overflow-hidden rounded-12 select-none';
const compareBadge = cn(badgeRecipe({ color: 'neutral', size: 'small' }), 'absolute top-8');
const compareSlider = cn(
  focusRingClasses,
  'absolute inset-0 cursor-ew-resize rounded-12',
  // The handle: a line at `--position` with a round grip.
  'before:absolute before:inset-y-0 before:start-(--position) before:w-2 before:-translate-x-1/2 before:bg-bg-surface-1',
);
const grip = cn(
  'absolute start-(--position) top-1/2 flex size-32 -translate-x-1/2 -translate-y-1/2 items-center justify-center',
  'rounded-full bg-bg-surface-1 text-icon-primary shadow-md [&_svg]:size-16',
);

// ---------------------------------------------------------------------------------------------
// Dial: a volume knob that turns as the pointer circles it.

const SWEEP = 270;

interface DialOptions {
  onVolumeChange?: (volume: number, details: ChangeDetails) => void;
}

interface DialState {
  volume: number;
}

// The angle from the element's center to a point, or `null` right at the center.
const angleTo = (el: HTMLElement, x: number, y: number) => {
  const box = el.getBoundingClientRect();
  const dx = x - box.left - box.width / 2;
  const dy = y - box.top - box.height / 2;
  return Math.hypot(dx, dy) < 12 ? null : (Math.atan2(dy, dx) * 180) / Math.PI;
};

const DIAL_KEYS: Record<string, number> = {
  ArrowLeft: -1,
  ArrowDown: -1,
  ArrowRight: 1,
  ArrowUp: 1,
  PageDown: -10,
  PageUp: 10,
  Home: -100,
  End: 100,
};

const volumeDial = definePrimitive({
  name: 'volume-dial',
  state: (_options: DialOptions): DialState => ({ volume: 40 }),
  api: ctx => {
    const { store } = ctx;
    const change = createChange(ctx);
    let stop: (() => void) | undefined;
    ctx.onConnect(() => () => stop?.());
    return {
      pointerdown(event: PointerEvent, el: HTMLElement) {
        if (event.button !== 0) return;
        const from = store.get().volume;
        let level = from;
        let last = angleTo(el, event.clientX, event.clientY);
        stop?.();
        stop = bindDrag(el, event, {
          threshold: dragThreshold,
          cancelOnEscape: true,
          onMove: ({ x, y, event: moved }) => {
            const angle = angleTo(el, x, y);
            if (angle !== null && last !== null) {
              const turn = ((angle - last + 540) % 360) - 180;
              level = clamp100(level + (turn / SWEEP) * 100);
              change('volume', Math.round(level), { reason: 'drag', event: moved });
            }
            last = angle;
          },
          onEnd: (end, canceled) => {
            stop = undefined;
            if (canceled) change('volume', from, { reason: 'cancel', event: end });
          },
        });
      },
      keydown(event: KeyboardEvent) {
        const by = DIAL_KEYS[event.key];
        if (!by) return;
        event.preventDefault();
        change('volume', clamp100(store.get().volume + by), { reason: 'keyboard', event });
      },
    };
  },
  slots: {
    root: {
      role: 'slider',
      focus: 'tab-stop',
      attrs: state => ({
        tabIndex: 0,
        'aria-valuemin': 0,
        'aria-valuemax': 100,
        'aria-valuenow': state.volume,
        style: { touchAction: 'none' },
      }),
      on: {
        pointerdown: (event, ctx) => ctx.api.pointerdown(event, ctx.el),
        keydown: (event, ctx) => ctx.api.keydown(event),
      },
    },
  },
});

const VolumeDial = createParts(volumeDial, { root: 'div' });

const dial = cn(focusRingClasses, 'size-[120px] shrink-0 cursor-grab rounded-full select-none');

function DialFace() {
  const volume = VolumeDial.useRoot(state => state.volume) ?? 0;
  return (
    <svg viewBox='0 0 120 120' aria-hidden className='size-full'>
      <circle
        cx='60'
        cy='60'
        r='54'
        pathLength='360'
        strokeDasharray={`${SWEEP} 360`}
        transform='rotate(135 60 60)'
        className='fill-none stroke-border-primary-light stroke-[6]'
      />
      <circle
        cx='60'
        cy='60'
        r='54'
        pathLength='360'
        strokeDasharray={`${(volume / 100) * SWEEP} 360`}
        transform='rotate(135 60 60)'
        className='fill-none stroke-bg-fill-brand stroke-[6]'
      />
      <circle cx='60' cy='60' r='42' className='fill-bg-surface-2 stroke-border-primary-light' />
      <circle
        cx='60'
        cy='6'
        r='5'
        transform={`rotate(${(volume / 100 - 0.5) * SWEEP} 60 60)`}
        className='fill-bg-fill-brand'
      />
      <text
        x='60'
        y='60'
        textAnchor='middle'
        dominantBaseline='central'
        className='fill-text-primary text-lg font-medium tabular-nums'
      >
        {volume}
      </text>
    </svg>
  );
}

const meta = {
  title: 'Behaviors/Examples/Behaviors/Drag and drop/bindDrag',
  component: Split.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof Split.Root>;

export default meta;

/** Drag the divider to resize the sidebar. Drag it well below its smallest width and it collapses to icons. Focus the divider and press Left or Right to resize it, or Enter to collapse and reopen it. Escape during a drag puts the width back. */
export const Sidebar: StoryFn<typeof meta> = () => (
  <Workspace.Root className={workspaceRoot} data-testid='bind-drag-split'>
    <Workspace.Sidebar aria-label='Folders' className={sidebar}>
      {Object.entries(FOLDERS).map(([key, { name, Icon, messages }]) => (
        <Workspace.Folder key={key} value={key} className={folderButton}>
          <Icon aria-hidden />
          <span className={collapsedHidden}>{name}</span>
          <span className={cn(hint, 'ms-auto', collapsedHidden)}>{messages.length}</span>
        </Workspace.Folder>
      ))}
    </Workspace.Sidebar>
    <Workspace.Divider aria-label='Resize sidebar' className={divider} />
    <div className='flex min-w-0 flex-1 flex-col gap-8 p-12'>
      <div className='flex items-center gap-8'>
        <Workspace.Toggle aria-label='Sidebar' className={ghostIcon}>
          <PanelLeft aria-hidden />
        </Workspace.Toggle>
        <OpenFolderName />
      </div>
      <OpenFolderMessages />
    </div>
  </Workspace.Root>
);

/** Drag the divider, or focus it and use Left and Right. Press Escape during a drag to restore the width. */
export const Splitter: StoryFn<typeof meta> = () => (
  <Split.Root className={cn(surface, 'flex h-[160px] flex-row')} data-testid='bind-drag-splitter'>
    <div className={cn(pane, 'w-(--split) shrink-0')}>
      <File aria-hidden className='me-6 icon-xs' />
      Files
    </div>
    <Split.Divider aria-label='Resize panes' className={divider} />
    <div className={cn(pane, 'flex-1')}>Editor</div>
  </Split.Root>
);

/** Drag the Opacity label left or right. With a mouse, the cursor hides after 3 pixels, so you can keep going past the edge of the screen. Press Locked and try again: the drag doesn't start. Focus Opacity and use the arrow keys to change it by one. */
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
      className={scrubRow}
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

/** Press anywhere on the photo and drag to wipe between the two versions. Focus the handle and press Left or Right to move it, or Home and End to show one photo. */
export const BeforeAfter: StoryFn<typeof meta> = () => (
  <Compare.Root className={compareRoot} data-testid='bind-drag-compare'>
    <div className='absolute inset-0'>
      <svg
        role='img'
        aria-label={LOOKS.edited.label}
        viewBox='0 0 320 180'
        className='block size-full'
      >
        <rect width='320' height='180' className={LOOKS.edited.sky} />
        <circle cx='232' cy='66' r='22' className={LOOKS.edited.sun} />
        <path d='M0 122 86 48l58 62 44-36 132 62v44H0z' className={LOOKS.edited.far} />
        <path d='M0 136l72-28 66 24 62-20 120 30v38H0z' className={LOOKS.edited.near} />
        <rect y='142' width='320' height='38' className={LOOKS.edited.sea} />
        <path d='M84 160h20l-4 6H88z' className='fill-bg-strong-primary' />
        <path d='M94 158v-14l8 12z' className='fill-bg-surface-1' />
      </svg>
      <span className={cn(compareBadge, 'end-8')}>Edited</span>
    </div>
    <div className='absolute inset-0 [clip-path:inset(0_calc(100%-var(--position))_0_0)] rtl:[clip-path:inset(0_0_0_calc(100%-var(--position)))]'>
      <svg
        role='img'
        aria-label={LOOKS.original.label}
        viewBox='0 0 320 180'
        className='block size-full'
      >
        <rect width='320' height='180' className={LOOKS.original.sky} />
        <circle cx='232' cy='66' r='22' className={LOOKS.original.sun} />
        <path d='M0 122 86 48l58 62 44-36 132 62v44H0z' className={LOOKS.original.far} />
        <path d='M0 136l72-28 66 24 62-20 120 30v38H0z' className={LOOKS.original.near} />
        <rect y='142' width='320' height='38' className={LOOKS.original.sea} />
        <path d='M84 160h20l-4 6H88z' className='fill-bg-strong-primary' />
        <path d='M94 158v-14l8 12z' className='fill-bg-surface-1' />
      </svg>
      <span className={cn(compareBadge, 'start-8')}>Original</span>
    </div>
    <Compare.Slider aria-label='Original shown' className={compareSlider}>
      <span className={grip}>
        <ChevronsLeftRight aria-hidden />
      </span>
    </Compare.Slider>
  </Compare.Root>
);

/** Drag around the dial to turn it. Focus it and press the arrow keys to change the volume by one, or Page Up and Page Down to change it by ten. Escape during a drag restores the volume. */
export const Dial: StoryFn<typeof meta> = () => (
  <div className={cn(surface, 'flex-row items-center gap-16 p-16')} data-testid='bind-drag-dial'>
    <span className='flex size-40 items-center justify-center rounded-8 bg-bg-light-brand text-icon-brand'>
      <AudioWaveform aria-hidden />
    </span>
    <span className='flex flex-1 flex-col'>
      <span className={heading}>Kitchen speaker</span>
      <span className={hint}>Playing Morning mix</span>
    </span>
    <VolumeDial.Root aria-label='Volume' className={dial}>
      <DialFace />
    </VolumeDial.Root>
  </div>
);
