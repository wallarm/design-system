import { useId } from 'react';

import {
  type ChangeDetails,
  createChange,
  createReorder,
  createRovingFocus,
  definePrimitive,
  type ReorderDraft,
  type ReorderReason,
  reorderMessage,
  slotProps,
  spatialMove,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import {
  ArrowDown,
  ArrowUp,
  AudioWaveform,
  Calendar,
  Clock,
  Cloud,
  Eye,
  File,
  Folder,
  GripVertical,
  Mail,
  MapPin,
  MessageSquare,
  NotebookPen,
  NotepadText,
  Phone,
  Settings,
  Sun,
} from '../../../../icons';
import {
  buttonBaseRecipe,
  buttonRecipe,
  checkboxClasses,
  cn,
  focusRingClasses,
  listPanelClasses,
  menuItemRecipe,
} from '../../../../recipes';
import { Switch, SwitchIndicator } from '../../../components/Switch';

// The lists of the "createReorder" page, ported from UI SDK's reorder examples
// (examples/behaviors/react/reorder*.tsx at 64223f12) and built on our exports. Each list renders
// its items from `reorder.order(state)`, read with `useRoot` in a component inside the root.

const sizes = { size: 'small', iconOnly: false, hasNonTextEnd: false, fullWidth: false } as const;

// A DS list panel of menu rows. A row picked up with the keyboard gets a brand outline; a row a
// pointer drags rides it on a raised surface, kept under the pointer by `--drag-x` and `--drag-y`.
const panel = cn(listPanelClasses, 'flex w-[360px] max-w-full flex-col gap-1 p-8');
const row = cn(
  menuItemRecipe({ variant: 'default', inset: false }),
  focusRingClasses,
  'relative cursor-grab gap-8',
  'data-moving:outline-1 data-moving:-outline-offset-1 data-moving:outline-border-brand data-moving:outline-solid',
  'data-moving:not-data-dragging:bg-bg-light-brand!',
  'data-dragging:z-10 data-dragging:cursor-grabbing data-dragging:bg-bg-surface-2! data-dragging:shadow-lg',
  'data-dragging:[translate:var(--drag-x,0)_var(--drag-y,0)]',
);
const hintText = 'text-xs text-text-secondary';
const index = 'w-16 text-xs text-text-secondary tabular-nums';
const end = 'ms-auto text-xs text-text-secondary tabular-nums';
const srOnly = 'sr-only';
const title = 'text-sm font-medium text-text-primary';
const cover = 'flex size-32 shrink-0 items-center justify-center rounded-8 [&_svg]:size-16';
const action = cn(buttonBaseRecipe(sizes), buttonRecipe({ variant: 'outline', color: 'neutral' }));
const ghost = cn(buttonBaseRecipe(sizes), buttonRecipe({ variant: 'ghost', color: 'neutral' }));

// ---------------------------------------------------------------------------------------------
// Seasons: the list "Use it" builds.

interface RankingOptions {
  defaultValue?: string[];
  onValueChange?: (value: string[], details: ChangeDetails<ReorderReason>) => void;
}

interface RankingState {
  value: string[];
  focused: string | null;
  moving: ReorderDraft | null;
}

const ranking = definePrimitive({
  name: 'ranking',
  options: { defaultValue: 'list' },
  state: (options: RankingOptions): RankingState => ({
    value: options.defaultValue ?? [],
    focused: null,
    moving: null,
  }),
  api: ctx => {
    const change = createChange(ctx);
    return {
      roving: createRovingFocus(ctx, { key: 'focused' }),
      reorder: createReorder<RankingState>(ctx, {
        slot: 'item',
        key: 'value',
        draft: 'moving',
        set: (value, details) => change('value', value, details),
      }),
    };
  },
  slots: {
    root: { role: 'listbox', attrs: () => ({ 'aria-roledescription': 'sortable list' }) },
    item: {
      role: 'option',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => {
        const key = String(view.key);
        return {
          'aria-roledescription': 'sortable item',
          'aria-selected': view.api.reorder.moving(state, key),
          tabIndex: view.api.roving.tabIndex(state.focused, key),
          'data-moving': view.api.reorder.moving(state, key) || undefined,
          'data-dragging': view.api.reorder.dragging(state, key) || undefined,
          style: { touchAction: 'none', userSelect: 'none' },
        };
      },
      on: {
        keydown: (event, ctx) => {
          if (!ctx.api.reorder.keydown(event, String(ctx.key))) ctx.api.roving.keydown(event);
        },
        pointerdown: (event, ctx) => ctx.api.reorder.pointerdown(event, String(ctx.key)),
      },
      bind: (el, ctx) => {
        const cleanups = [
          ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
          ctx.api.reorder.bind(el, ctx),
        ];
        return () => cleanups.forEach(cleanup => cleanup());
      },
    },
  },
});

const Ranking = createParts(ranking, { root: 'div', item: 'div' });

function SeasonItems() {
  const order = Ranking.useRoot((state, api) => api.reorder.order(state)) ?? [];
  return (
    <>
      {order.map((season, at) => (
        <Ranking.Item key={season} value={season} className={row}>
          <span className={index}>{at + 1}</span>
          {season}
        </Ranking.Item>
      ))}
    </>
  );
}

// ---------------------------------------------------------------------------------------------
// Queue: the play queue at the top of the page.

const SONGS: Record<string, { title: string; artist: string; length: string; tint: string }> = {
  boats: { title: 'Paper Boats', artist: 'Lena', length: '3:24', tint: 'bg-bg-light-info' },
  bus: { title: 'Night Bus Home', artist: 'Theo', length: '4:02', tint: 'bg-bg-light-ai' },
  honey: { title: 'Salt and Honey', artist: 'Amara', length: '2:51', tint: 'bg-bg-light-danger' },
  windows: { title: 'Open Windows', artist: 'Jonas', length: '3:37', tint: 'bg-bg-light-success' },
  kites: { title: 'Kite Weather', artist: 'Mei', length: '3:09', tint: 'bg-bg-light-warning' },
};

interface PlayQueueState {
  value: string[];
  focused: string | null;
  moving: ReorderDraft | null;
}

const playQueue = definePrimitive({
  name: 'play-queue',
  state: (): PlayQueueState => ({ value: Object.keys(SONGS), focused: null, moving: null }),
  api: ctx => {
    const change = createChange(ctx);
    return {
      roving: createRovingFocus(ctx, { key: 'focused' }),
      reorder: createReorder<PlayQueueState>(ctx, {
        slot: 'song',
        key: 'value',
        draft: 'moving',
        set: (value, details) => change('value', value, details),
        label: key => SONGS[key]?.title,
        message: message =>
          message.type === 'drop' && message.position === 1
            ? `${message.label} plays next.`
            : reorderMessage(message),
      }),
    };
  },
  slots: {
    root: {},
    list: {
      role: 'listbox',
      attrs: () => ({ 'aria-roledescription': 'sortable list' }),
    },
    song: {
      role: 'option',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => {
        const key = String(view.key);
        return {
          'aria-roledescription': 'sortable item',
          'aria-selected': view.api.reorder.moving(state, key),
          tabIndex: view.api.roving.tabIndex(state.focused, key),
          'data-moving': view.api.reorder.moving(state, key) || undefined,
          'data-dragging': view.api.reorder.dragging(state, key) || undefined,
          style: { touchAction: 'none', userSelect: 'none' },
        };
      },
      on: {
        keydown: (event, ctx) => {
          if (!ctx.api.reorder.keydown(event, String(ctx.key))) ctx.api.roving.keydown(event);
        },
        pointerdown: (event, ctx) => ctx.api.reorder.pointerdown(event, String(ctx.key)),
      },
      bind: (el, ctx) => {
        const cleanups = [
          ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
          ctx.api.reorder.bind(el, ctx),
        ];
        return () => cleanups.forEach(cleanup => cleanup());
      },
    },
  },
});

const PlayQueue = createParts(playQueue, { root: 'div', list: 'div', song: 'div' });

function QueueSongs({ hint }: { hint: string }) {
  const order = PlayQueue.useRoot((state, api) => api.reorder.order(state)) ?? [];
  return (
    <>
      {order.map(key => {
        const song = SONGS[key];
        if (!song) return null;
        return (
          <PlayQueue.Song key={key} value={key} aria-describedby={hint} className={row}>
            <span className={cn(cover, song.tint)} aria-hidden />
            <span className='flex flex-col'>
              <span>{song.title}</span>
              <span className={hintText}>{song.artist}</span>
            </span>
            <span className={end}>{song.length}</span>
          </PlayQueue.Song>
        );
      })}
    </>
  );
}

// ---------------------------------------------------------------------------------------------
// Grid: photos that wrap into rows.

interface AlbumState {
  value: string[];
  focused: string | null;
  moving: ReorderDraft | null;
}

const PHOTOS = ['Dawn', 'Dune', 'Fern', 'Fjord', 'Glacier', 'Harbor', 'Mesa', 'Reef'];

const album = definePrimitive({
  name: 'album',
  state: (): AlbumState => ({ value: PHOTOS, focused: null, moving: null }),
  api: ctx => {
    const change = createChange(ctx);
    return {
      roving: createRovingFocus(ctx, { key: 'focused', move: spatialMove() }),
      reorder: createReorder<AlbumState>(ctx, {
        slot: 'photo',
        key: 'value',
        draft: 'moving',
        set: (value, details) => change('value', value, details),
        orientation: () => 'grid',
      }),
    };
  },
  slots: {
    root: { role: 'listbox', attrs: () => ({ 'aria-roledescription': 'sortable grid' }) },
    photo: {
      role: 'option',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => {
        const key = String(view.key);
        return {
          'aria-roledescription': 'sortable item',
          'aria-selected': view.api.reorder.moving(state, key),
          tabIndex: view.api.roving.tabIndex(state.focused, key),
          'data-moving': view.api.reorder.moving(state, key) || undefined,
          'data-dragging': view.api.reorder.dragging(state, key) || undefined,
          style: { touchAction: 'none', userSelect: 'none' },
        };
      },
      on: {
        keydown: (event, ctx) => {
          if (!ctx.api.reorder.keydown(event, String(ctx.key))) ctx.api.roving.keydown(event);
        },
        pointerdown: (event, ctx) => ctx.api.reorder.pointerdown(event, String(ctx.key)),
      },
      bind: (el, ctx) => {
        const cleanups = [
          ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
          ctx.api.reorder.bind(el, ctx),
        ];
        return () => cleanups.forEach(cleanup => cleanup());
      },
    },
  },
});

const Album = createParts(album, { root: 'div', photo: 'div' });

const grid = cn(listPanelClasses, 'grid w-[360px] max-w-full grid-cols-4 gap-8 p-8');
const tile = cn(
  row,
  'aspect-square h-auto flex-col items-center justify-center rounded-8 bg-bg-light-primary text-xs',
);

function AlbumPhotos() {
  const order = Album.useRoot((state, api) => api.reorder.order(state)) ?? [];
  return (
    <>
      {order.map(photo => (
        <Album.Photo key={photo} value={photo} className={tile}>
          {photo}
        </Album.Photo>
      ))}
    </>
  );
}

// ---------------------------------------------------------------------------------------------
// Group: checked tasks move together.

interface BacklogState {
  value: string[];
  selected: string[];
  focused: string | null;
  moving: ReorderDraft | null;
}

const backlog = definePrimitive({
  name: 'backlog',
  state: (): BacklogState => ({
    value: ['Login page', 'Search', 'Dark mode', 'Exports', 'Billing', 'Onboarding'],
    selected: [],
    focused: null,
    moving: null,
  }),
  api: ctx => {
    const { store } = ctx;
    const change = createChange(ctx);
    return {
      roving: createRovingFocus(ctx, { key: 'focused' }),
      reorder: createReorder<BacklogState>(ctx, {
        slot: 'task',
        key: 'value',
        draft: 'moving',
        set: (value, details) => change('value', value, details),
        group: key => {
          const { selected } = store.get();
          return selected.includes(key) ? selected : [key];
        },
      }),
      tick(key: string) {
        const { selected } = store.get();
        store.set({
          selected: selected.includes(key)
            ? selected.filter(other => other !== key)
            : [...selected, key],
        });
      },
    };
  },
  slots: {
    root: { role: 'list' },
    task: {
      role: 'listitem',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => {
        const key = String(view.key);
        return {
          tabIndex: view.api.roving.tabIndex(state.focused, key),
          'data-moving': view.api.reorder.moving(state, key) || undefined,
          'data-dragging': view.api.reorder.dragging(state, key) || undefined,
          style: { touchAction: 'none', userSelect: 'none' },
        };
      },
      on: {
        keydown: (event, ctx) => {
          if (!ctx.api.reorder.keydown(event, String(ctx.key))) ctx.api.roving.keydown(event);
        },
        pointerdown: (event, ctx) => ctx.api.reorder.pointerdown(event, String(ctx.key)),
      },
      bind: (el, ctx) => {
        const cleanups = [
          ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
          ctx.api.reorder.bind(el, ctx),
        ];
        return () => cleanups.forEach(cleanup => cleanup());
      },
    },
    tick: {
      role: 'checkbox',
      focus: { none: 'The task holds focus; Space picks it up.' },
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => ({
        type: 'button',
        tabIndex: -1,
        'aria-checked': state.selected.includes(String(view.key)),
        'aria-label': `Select ${view.key}`,
        'data-state': state.selected.includes(String(view.key)) ? 'checked' : 'unchecked',
      }),
      on: {
        // The press checks the task; it doesn't pick the task up.
        pointerdown: event => event.preventDefault(),
        click: (_event, ctx) => ctx.api.tick(String(ctx.key)),
      },
    },
  },
});

const Backlog = createParts(backlog, { root: 'div', task: 'div', tick: 'button' });

const tickBox = cn(checkboxClasses, 'shrink-0 cursor-pointer');

function BacklogTasks() {
  const order = Backlog.useRoot((state, api) => api.reorder.order(state)) ?? [];
  return (
    <>
      {order.map(task => (
        <Backlog.Task key={task} value={task} className={row}>
          <Backlog.Tick value={task} className={tickBox} />
          {task}
        </Backlog.Task>
      ))}
    </>
  );
}

// ---------------------------------------------------------------------------------------------
// Preview: a copy rides above a playlist that scrolls.

interface PlaylistState {
  value: string[];
  focused: string | null;
  moving: ReorderDraft | null;
}

const TRACKS = [
  'Morning Light',
  'Harbor Lights',
  'Paper Planes',
  'Low Tide',
  'Northern Line',
  'Glass Garden',
  'Late Train',
  'Open Road',
  'Blue Hour',
  'Snowfall',
  'Lanterns',
  'Last Call',
];

const playlist = definePrimitive({
  name: 'playlist',
  state: (): PlaylistState => ({ value: TRACKS, focused: null, moving: null }),
  api: ctx => {
    const change = createChange(ctx);
    return {
      roving: createRovingFocus(ctx, { key: 'focused' }),
      reorder: createReorder<PlaylistState>(ctx, {
        slot: 'track',
        key: 'value',
        draft: 'moving',
        set: (value, details) => change('value', value, details),
        preview: true,
        createAutoScroll: { edge: 40, speed: 12 },
      }),
    };
  },
  slots: {
    root: { role: 'listbox', attrs: () => ({ 'aria-roledescription': 'sortable list' }) },
    track: {
      role: 'option',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => {
        const key = String(view.key);
        return {
          'aria-roledescription': 'sortable item',
          'aria-selected': view.api.reorder.moving(state, key),
          tabIndex: view.api.roving.tabIndex(state.focused, key),
          'data-moving': view.api.reorder.moving(state, key) || undefined,
          'data-dragging': view.api.reorder.dragging(state, key) || undefined,
          style: { touchAction: 'none', userSelect: 'none' },
        };
      },
      on: {
        keydown: (event, ctx) => {
          if (!ctx.api.reorder.keydown(event, String(ctx.key))) ctx.api.roving.keydown(event);
        },
        pointerdown: (event, ctx) => ctx.api.reorder.pointerdown(event, String(ctx.key)),
      },
      bind: (el, ctx) => {
        const cleanups = [
          ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
          ctx.api.reorder.bind(el, ctx),
        ];
        return () => cleanups.forEach(cleanup => cleanup());
      },
    },
  },
});

const Playlist = createParts(playlist, { root: 'div', track: 'div' });

const scroller = cn(panel, 'h-[240px] scroll-py-8 overflow-y-auto');
// With a copy, the dragged row stays in the list as a dashed placeholder; the copy, at the end of
// the page's body, is a raised surface.
const placeholderRow = cn(
  menuItemRecipe({ variant: 'default', inset: false }),
  focusRingClasses,
  'relative shrink-0 cursor-grab gap-8',
  'data-moving:not-data-dragging:outline-1 data-moving:not-data-dragging:outline-solid',
  'data-moving:not-data-dragging:-outline-offset-1 data-moving:not-data-dragging:outline-border-brand',
  'data-moving:not-data-dragging:bg-bg-light-brand!',
  'data-dragging:bg-bg-light-brand! data-dragging:text-text-secondary data-dragging:outline-1',
  'data-dragging:-outline-offset-1 data-dragging:outline-border-brand data-dragging:outline-dashed',
  'data-drag-preview:bg-bg-surface-2! data-drag-preview:text-text-primary! data-drag-preview:shadow-lg',
  'data-drag-preview:ring-1 data-drag-preview:ring-border-primary-light',
);

function PlaylistTracks() {
  const order = Playlist.useRoot((state, api) => api.reorder.order(state)) ?? [];
  return (
    <>
      {order.map((track, at) => (
        <Playlist.Track key={track} value={track} className={placeholderRow}>
          <span className={index}>{at + 1}</span>
          {track}
        </Playlist.Track>
      ))}
    </>
  );
}

// ---------------------------------------------------------------------------------------------
// Buttons: a toolbar picks up, moves and drops; Top moves at once.

interface RecipeState {
  value: string[];
  focused: string | null;
  moving: ReorderDraft | null;
}

type RecipeAction = 'grab' | 'up' | 'down' | 'drop' | 'cancel';

const recipe = definePrimitive({
  name: 'recipe',
  state: (): RecipeState => ({
    value: ['Boil water', 'Add pasta', 'Make the sauce', 'Drain', 'Serve'],
    focused: 'Boil water',
    moving: null,
  }),
  api: ctx => {
    const { store } = ctx;
    const change = createChange(ctx);
    const reorder = createReorder<RecipeState>(ctx, {
      slot: 'step',
      key: 'value',
      draft: 'moving',
      set: (value, details) => change('value', value, details),
    });
    return {
      roving: createRovingFocus(ctx, { key: 'focused' }),
      reorder,
      act(action: RecipeAction) {
        const { focused, moving } = store.get();
        if (action === 'grab' && focused) {
          reorder.grab(focused);
        } else if (moving?.keys.length && (action === 'up' || action === 'down')) {
          const at = moving.order.indexOf(moving.key);
          reorder.moveTo(at + (action === 'up' ? -1 : 1));
        } else if (action === 'drop') {
          reorder.drop();
        } else if (action === 'cancel') {
          reorder.cancel();
        }
      },
    };
  },
  slots: {
    root: {},
    list: {
      role: 'listbox',
      attrs: () => ({ 'aria-roledescription': 'sortable list' }),
    },
    step: {
      role: 'option',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => {
        const key = String(view.key);
        return {
          'aria-roledescription': 'sortable item',
          'aria-selected': view.api.reorder.moving(state, key),
          tabIndex: view.api.roving.tabIndex(state.focused, key),
          'data-moving': view.api.reorder.moving(state, key) || undefined,
          'data-dragging': view.api.reorder.dragging(state, key) || undefined,
          style: { touchAction: 'none', userSelect: 'none' },
        };
      },
      on: {
        keydown: (event, ctx) => {
          if (!ctx.api.reorder.keydown(event, String(ctx.key))) ctx.api.roving.keydown(event);
        },
        pointerdown: (event, ctx) => ctx.api.reorder.pointerdown(event, String(ctx.key)),
      },
      bind: (el, ctx) => {
        const cleanups = [
          ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
          ctx.api.reorder.bind(el, ctx),
        ];
        return () => cleanups.forEach(cleanup => cleanup());
      },
    },
    toTop: {
      role: 'button',
      focus: { none: 'The step holds focus; the toolbar moves it.' },
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (_state, view) => ({
        type: 'button',
        tabIndex: -1,
        'aria-label': `Move ${view.key} to top`,
      }),
      // The button keeps focus on the step, and its press doesn't start a drag.
      on: { pointerdown: event => event.preventDefault() },
      press: ctx => ctx.api.reorder.move(String(ctx.key), 0),
    },
    action: {
      role: 'button',
      focus: 'native',
      props: slotProps<{ value: RecipeAction }>({ value: true }),
      attrs: (state, view) => ({
        type: 'button',
        disabled: (view.props.value === 'grab') === !!state.moving?.keys.length,
      }),
      on: { pointerdown: event => event.preventDefault() },
      press: ctx => ctx.api.act(ctx.props.value),
    },
  },
});

const Recipe = createParts(recipe, {
  root: 'div',
  list: 'div',
  step: 'div',
  toTop: 'button',
  action: 'button',
});

function RecipeSteps() {
  const order = Recipe.useRoot((state, api) => api.reorder.order(state)) ?? [];
  return (
    <>
      {order.map(step => (
        <Recipe.Step key={step} value={step} className={row}>
          {step}
          <Recipe.ToTop value={step} className={cn(ghost, 'ms-auto')}>
            <ArrowUp aria-hidden />
            Top
          </Recipe.ToTop>
        </Recipe.Step>
      ))}
    </>
  );
}

// ---------------------------------------------------------------------------------------------
// Messages: a pinned track and track numbers read out.

interface TracksOptions {
  pinned?: string;
}

interface TracksState {
  value: string[];
  focused: string | null;
  moving: ReorderDraft | null;
}

const TITLES: Record<string, string> = {
  intro: 'Intro',
  tides: 'Tides',
  ember: 'Ember',
  static: 'Static',
};
const LENGTHS: Record<string, string> = {
  intro: '0:48',
  tides: '3:12',
  ember: '4:05',
  static: '2:37',
};

const tracks = definePrimitive({
  name: 'tracks',
  options: { pinned: 'string' },
  state: (_options: TracksOptions): TracksState => ({
    value: ['intro', 'tides', 'ember', 'static'],
    focused: null,
    moving: null,
  }),
  api: ctx => {
    const change = createChange(ctx);
    return {
      roving: createRovingFocus(ctx, { key: 'focused' }),
      reorder: createReorder<TracksState, { value: string }>(ctx, {
        slot: 'track',
        key: 'value',
        draft: 'moving',
        set: (value, details) => change('value', value, details),
        disabled: item => item.key === ctx.options().pinned,
        label: key => TITLES[key],
        message: message =>
          message.type === 'move'
            ? `${message.label}, track ${message.position}.`
            : reorderMessage(message),
      }),
    };
  },
  slots: {
    root: { role: 'listbox', attrs: () => ({ 'aria-roledescription': 'sortable list' }) },
    track: {
      role: 'option',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => {
        const key = String(view.key);
        return {
          'aria-roledescription': 'sortable item',
          'aria-selected': view.api.reorder.moving(state, key),
          tabIndex: view.api.roving.tabIndex(state.focused, key),
          'data-moving': view.api.reorder.moving(state, key) || undefined,
          'data-dragging': view.api.reorder.dragging(state, key) || undefined,
          style: { touchAction: 'none', userSelect: 'none' },
        };
      },
      on: {
        keydown: (event, ctx) => {
          if (!ctx.api.reorder.keydown(event, String(ctx.key))) ctx.api.roving.keydown(event);
        },
        pointerdown: (event, ctx) => ctx.api.reorder.pointerdown(event, String(ctx.key)),
      },
      bind: (el, ctx) => {
        const cleanups = [
          ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
          ctx.api.reorder.bind(el, ctx),
        ];
        return () => cleanups.forEach(cleanup => cleanup());
      },
    },
  },
});

const Tracks = createParts(tracks, { root: 'div', track: 'div' });

function TrackRows() {
  const order = Tracks.useRoot((state, api) => api.reorder.order(state)) ?? [];
  return (
    <>
      {order.map(track => (
        <Tracks.Track key={track} value={track} className={row}>
          {TITLES[track]}
          <span className={end}>{track === 'intro' ? 'Pinned' : LENGTHS[track]}</span>
        </Tracks.Track>
      ))}
    </>
  );
}

// ---------------------------------------------------------------------------------------------
// Apps: a home screen grid.

const APPS: Record<string, { name: string; Icon: typeof Mail; tint: string }> = {
  mail: { name: 'Mail', Icon: Mail, tint: 'bg-bg-light-info' },
  calendar: { name: 'Calendar', Icon: Calendar, tint: 'bg-bg-light-danger' },
  photos: { name: 'Photos', Icon: Sun, tint: 'bg-bg-light-warning' },
  camera: { name: 'Camera', Icon: Eye, tint: 'bg-bg-light-primary' },
  maps: { name: 'Maps', Icon: MapPin, tint: 'bg-bg-light-success' },
  weather: { name: 'Weather', Icon: Cloud, tint: 'bg-bg-light-info' },
  clock: { name: 'Clock', Icon: Clock, tint: 'bg-bg-light-warning' },
  notes: { name: 'Notes', Icon: NotebookPen, tint: 'bg-bg-light-warning' },
  music: { name: 'Music', Icon: AudioWaveform, tint: 'bg-bg-light-danger' },
  messages: { name: 'Messages', Icon: MessageSquare, tint: 'bg-bg-light-success' },
  files: { name: 'Files', Icon: Folder, tint: 'bg-bg-light-ai' },
  settings: { name: 'Settings', Icon: Settings, tint: 'bg-bg-light-primary' },
};

interface HomeScreenState {
  value: string[];
  focused: string | null;
  moving: ReorderDraft | null;
}

const homeScreen = definePrimitive({
  name: 'home-screen',
  state: (): HomeScreenState => ({ value: Object.keys(APPS), focused: null, moving: null }),
  api: ctx => {
    const change = createChange(ctx);
    return {
      roving: createRovingFocus(ctx, { key: 'focused', move: spatialMove() }),
      reorder: createReorder<HomeScreenState>(ctx, {
        slot: 'app',
        key: 'value',
        draft: 'moving',
        set: (value, details) => change('value', value, details),
        orientation: () => 'grid',
        label: key => APPS[key]?.name,
      }),
    };
  },
  slots: {
    root: { role: 'listbox', attrs: () => ({ 'aria-roledescription': 'sortable grid' }) },
    app: {
      role: 'option',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => {
        const key = String(view.key);
        return {
          'aria-roledescription': 'sortable item',
          'aria-selected': view.api.reorder.moving(state, key),
          tabIndex: view.api.roving.tabIndex(state.focused, key),
          'data-moving': view.api.reorder.moving(state, key) || undefined,
          'data-dragging': view.api.reorder.dragging(state, key) || undefined,
          style: { touchAction: 'none', userSelect: 'none' },
        };
      },
      on: {
        keydown: (event, ctx) => {
          if (!ctx.api.reorder.keydown(event, String(ctx.key))) ctx.api.roving.keydown(event);
        },
        pointerdown: (event, ctx) => ctx.api.reorder.pointerdown(event, String(ctx.key)),
      },
      bind: (el, ctx) => {
        const cleanups = [
          ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
          ctx.api.reorder.bind(el, ctx),
        ];
        return () => cleanups.forEach(cleanup => cleanup());
      },
    },
  },
});

const HomeScreen = createParts(homeScreen, { root: 'div', app: 'div' });

const homeGrid = cn(
  listPanelClasses,
  'grid w-[360px] max-w-full grid-cols-[repeat(auto-fill,minmax(72px,1fr))] gap-8 p-12',
);
const appTile = cn(
  focusRingClasses,
  'relative flex cursor-grab flex-col items-center gap-4 rounded-8 p-4 text-xs text-text-primary',
  'data-moving:outline-1 data-moving:outline-border-brand data-moving:outline-solid',
  'data-moving:not-data-dragging:bg-bg-light-brand',
  'data-dragging:z-10 data-dragging:[translate:var(--drag-x,0)_var(--drag-y,0)] data-dragging:cursor-grabbing',
);
const appIcon = 'flex size-40 items-center justify-center rounded-12 [&_svg]:size-20';

function HomeScreenApps({ hint }: { hint: string }) {
  const order = HomeScreen.useRoot((state, api) => api.reorder.order(state)) ?? [];
  return (
    <>
      {order.map(key => {
        const app = APPS[key];
        if (!app) return null;
        const { name, Icon, tint } = app;
        return (
          <HomeScreen.App key={key} value={key} aria-describedby={hint} className={appTile}>
            <span className={cn(appIcon, tint)}>
              <Icon aria-hidden />
            </span>
            {name}
          </HomeScreen.App>
        );
      })}
    </>
  );
}

// ---------------------------------------------------------------------------------------------
// Form: a plain list dragged by a grip, with a switch on each field.

const FIELDS: Record<
  string,
  { label: string; kind: string; Icon: typeof Mail; required: boolean }
> = {
  name: { label: 'Full name', kind: 'Short text', Icon: NotepadText, required: true },
  email: { label: 'Email', kind: 'Email address', Icon: Mail, required: true },
  phone: { label: 'Phone', kind: 'Phone number', Icon: Phone, required: false },
  date: { label: 'Preferred date', kind: 'Date', Icon: Calendar, required: false },
  notes: { label: 'Notes', kind: 'Long text', Icon: File, required: false },
};

interface FormBuilderState {
  value: string[];
  moving: ReorderDraft | null;
}

const formBuilder = definePrimitive({
  name: 'form-builder',
  state: (): FormBuilderState => ({ value: Object.keys(FIELDS), moving: null }),
  api: ctx => {
    const change = createChange(ctx);
    return {
      reorder: createReorder<FormBuilderState>(ctx, {
        slot: 'field',
        key: 'value',
        draft: 'moving',
        set: (value, details) => change('value', value, details),
        label: key => FIELDS[key]?.label,
      }),
    };
  },
  slots: {
    root: { role: 'list' },
    field: {
      role: 'listitem',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => ({
        'data-moving': view.api.reorder.moving(state, String(view.key)) || undefined,
        'data-dragging': view.api.reorder.dragging(state, String(view.key)) || undefined,
      }),
      bind: (el, ctx) => ctx.api.reorder.bind(el, ctx),
    },
    handle: {
      role: 'button',
      focus: 'native',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (_state, view) => ({
        type: 'button',
        'aria-label': `Reorder ${FIELDS[String(view.key)]?.label}`,
        style: { touchAction: 'none' },
      }),
      on: {
        keydown: (event, ctx) => {
          ctx.api.reorder.keydown(event, String(ctx.key));
        },
        pointerdown: (event, ctx) => ctx.api.reorder.pointerdown(event, String(ctx.key)),
      },
    },
  },
});

const FormBuilder = createParts(formBuilder, { root: 'div', field: 'div', handle: 'button' });

const fieldRow = cn(
  'relative flex items-center gap-12 rounded-8 bg-bg-surface-2 px-8 py-6',
  'data-moving:outline-1 data-moving:-outline-offset-1 data-moving:outline-border-brand data-moving:outline-solid',
  'data-dragging:z-10 data-dragging:[translate:var(--drag-x,0)_var(--drag-y,0)] data-dragging:shadow-lg',
);
const grip = cn(ghost, 'cursor-grab px-4 text-icon-secondary');
const fieldIcon = cn(cover, 'bg-bg-light-primary text-icon-secondary');

function FormFields({ hint }: { hint: string }) {
  const order = FormBuilder.useRoot((state, api) => api.reorder.order(state)) ?? [];
  return (
    <>
      {order.map(key => {
        const field = FIELDS[key];
        if (!field) return null;
        const { label, kind, Icon, required } = field;
        return (
          <FormBuilder.Field key={key} value={key} className={fieldRow}>
            <FormBuilder.Handle value={key} aria-describedby={hint} className={grip}>
              <GripVertical aria-hidden />
            </FormBuilder.Handle>
            <span className={fieldIcon}>
              <Icon aria-hidden />
            </span>
            <span className='flex flex-col'>
              <span className={title}>{label}</span>
              <span className={hintText}>{kind}</span>
            </span>
            <span className={cn(hintText, 'ms-auto')}>Required</span>
            <Switch defaultChecked={required} aria-label={`${label} is required`}>
              <SwitchIndicator />
            </Switch>
          </FormBuilder.Field>
        );
      })}
    </>
  );
}

const meta = {
  title: 'Behaviors/Examples/Behaviors/Drag and drop/createReorder',
  component: Ranking.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof Ranking.Root>;

export default meta;

const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];

/** Drag a song to change what plays next. Or focus a song, press Space to pick it up, move it with Up and Down, and press Space again to drop it. Escape puts it back. */
export const Queue: StoryFn<typeof meta> = () => {
  const hint = useId();
  return (
    <PlayQueue.Root
      className='flex w-[360px] max-w-full flex-col gap-12'
      data-testid='reorder-queue'
    >
      <div className='flex items-center gap-12'>
        <span className={cn(cover, 'size-40 bg-bg-light-warning')}>
          <AudioWaveform aria-hidden />
        </span>
        <span className='flex flex-col'>
          <span className={hintText}>Now playing</span>
          <span className={title}>Slow Morning</span>
          <span className={hintText}>Noor</span>
        </span>
      </div>
      <h3 className={title}>Next up</h3>
      <PlayQueue.List aria-label='Next up' className={panel}>
        <QueueSongs hint={hint} />
      </PlayQueue.List>
      <span id={hint} className={srOnly}>
        Press Space to pick up a song, the arrow keys to move it, and Space to drop it.
      </span>
    </PlayQueue.Root>
  );
};

/** Drag a season to rank it. With the keyboard, focus one, press Space or Enter, move it with the arrows, then press Space or Enter to drop it. Escape cancels. */
export const Seasons: StoryFn<typeof meta> = () => (
  <Ranking.Root
    aria-label='Favorite seasons'
    defaultValue={SEASONS}
    className={panel}
    data-testid='reorder-seasons'
  >
    <SeasonItems />
  </Ranking.Root>
);

/** Drag a photo to a new position, or pick it up with Space. Left and Right move one place; Up and Down move between rows. Space drops it. */
export const Grid: StoryFn<typeof meta> = () => (
  <Album.Root aria-label='Album' className={grid} data-testid='reorder-grid'>
    <AlbumPhotos />
  </Album.Root>
);

/** Check a few tasks, then drag one of the checked tasks. You can also focus a checked task and use Space and the arrows to move the group. */
export const Group: StoryFn<typeof meta> = () => (
  <Backlog.Root aria-label='Backlog' className={panel} data-testid='reorder-group'>
    <BacklogTasks />
  </Backlog.Root>
);

/** Drag a track and hold it near the playlist's top or bottom edge to scroll. Its placeholder shows where it will drop. */
export const Preview: StoryFn<typeof meta> = () => (
  <Playlist.Root aria-label='Playlist' className={scroller} data-testid='reorder-preview'>
    <PlaylistTracks />
  </Playlist.Root>
);

/** Use Top to move a recipe step immediately. The toolbar picks up the focused step, moves it, and either drops it or cancels. */
export const Buttons: StoryFn<typeof meta> = () => (
  <Recipe.Root className='flex w-[360px] max-w-full flex-col gap-8' data-testid='reorder-buttons'>
    <div className='flex flex-wrap gap-4' role='toolbar' aria-label='Move the focused step'>
      <Recipe.Action value='grab' className={action}>
        Pick up
      </Recipe.Action>
      <Recipe.Action value='up' aria-label='Move up' className={action}>
        <ArrowUp aria-hidden />
      </Recipe.Action>
      <Recipe.Action value='down' aria-label='Move down' className={action}>
        <ArrowDown aria-hidden />
      </Recipe.Action>
      <Recipe.Action value='drop' className={action}>
        Drop
      </Recipe.Action>
      <Recipe.Action value='cancel' className={action}>
        Cancel
      </Recipe.Action>
    </div>
    <Recipe.List aria-label='Recipe' className={panel}>
      <RecipeSteps />
    </Recipe.List>
  </Recipe.Root>
);

/** Pick up an unpinned track with Space and move it with the arrows. A screen reader announces track numbers. The pinned track can't be picked up, but other tracks can move past it. */
export const Messages: StoryFn<typeof meta> = () => (
  <Tracks.Root pinned='intro' aria-label='Tracks' className={panel} data-testid='reorder-messages'>
    <TrackRows />
  </Tracks.Root>
);

/** Drag an app to a new place. Or focus an app, press Space to pick it up, move it with the arrows, and press Space to drop it. */
export const Apps: StoryFn<typeof meta> = () => {
  const hint = useId();
  return (
    <div data-testid='reorder-apps'>
      <HomeScreen.Root aria-label='Apps' className={homeGrid}>
        <HomeScreenApps hint={hint} />
      </HomeScreen.Root>
      <span id={hint} className={srOnly}>
        Press Space to pick up an app, the arrow keys to move it, and Space to drop it.
      </span>
    </div>
  );
};

/** Drag a field by its grip. Or Tab to a grip, press Space to pick up the field, move it with Up and Down, and press Space to drop it. */
export const Form: StoryFn<typeof meta> = () => {
  const hint = useId();
  return (
    <div className='flex w-[440px] max-w-full flex-col gap-8' data-testid='reorder-form'>
      <h3 className={title}>Booking request</h3>
      <FormBuilder.Root aria-label='Fields' className='flex flex-col gap-4'>
        <FormFields hint={hint} />
      </FormBuilder.Root>
      <span id={hint} className={srOnly}>
        Press Space to pick up the field, the arrow keys to move it, and Space to drop it.
      </span>
    </div>
  );
};
