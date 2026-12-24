import {
  announce,
  bindDrag,
  bindDragPreview,
  type ChangeDetails,
  createAutoScroll,
  createChange,
  createReorder,
  createRovingFocus,
  createTransfer,
  type DragPreview,
  definePrimitive,
  dragThreshold,
  keepFocus,
  type ReorderDraft,
  slotProps,
  spatialMove,
  type TransferDraft,
  type TransferLists,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Book, GripVertical } from '../../../../icons';
import {
  badgeRecipe,
  buttonBaseRecipe,
  buttonRecipe,
  cardRecipe,
  cn,
  focusRingClasses,
  listPanelClasses,
  menuItemRecipe,
} from '../../../../recipes';

// The drags of the "createAutoScroll" page, ported from UI SDK's auto scroll examples
// (examples/behaviors/react/auto-scroll*.tsx at 64223f12) and built on our exports: a bookmark
// dragged onto a chapter, a queue, a week board wider than its frame, and a day of hours.

const sizes = { size: 'small', iconOnly: false, hasNonTextEnd: false, fullWidth: false } as const;
const hint = 'text-xs text-text-secondary tabular-nums';
const heading = 'text-sm font-medium text-text-primary';
// A dragged row stays as a dashed placeholder; its copy, at the end of the page's body, is raised.
const row = cn(
  menuItemRecipe({ variant: 'default', inset: false }),
  focusRingClasses,
  'relative shrink-0 gap-8',
  'aria-selected:not-data-dragging:outline-1 aria-selected:not-data-dragging:outline-solid',
  'aria-selected:not-data-dragging:-outline-offset-1 aria-selected:not-data-dragging:outline-border-brand',
  'aria-selected:not-data-dragging:bg-bg-light-brand!',
  'data-dragging:bg-bg-light-brand! data-dragging:text-text-secondary data-dragging:outline-1',
  'data-dragging:-outline-offset-1 data-dragging:outline-border-brand data-dragging:outline-dashed',
  'data-drag-preview:bg-bg-surface-2! data-drag-preview:text-text-primary! data-drag-preview:shadow-lg',
  'data-drag-preview:ring-1 data-drag-preview:ring-border-primary-light',
);

// ---------------------------------------------------------------------------------------------
// Bookmark: the drag "Use it" builds.

interface BookOptions {
  onBookmarkChange?: (bookmark: string | null, details: ChangeDetails) => void;
}

interface BookState {
  bookmark: string | null;
  over: string | null;
}

const book = definePrimitive({
  name: 'book',
  state: (_options: BookOptions): BookState => ({ bookmark: null, over: null }),
  api: ctx => {
    const { store } = ctx;
    const change = createChange(ctx);
    let stop: (() => void) | undefined;
    ctx.onConnect(() => () => stop?.());
    return {
      pointerdown(event: PointerEvent, el: HTMLElement) {
        if (event.button !== 0) return;
        let preview: DragPreview | undefined;
        let pointer = { x: event.clientX, y: event.clientY };
        const findChapter = () => {
          const hit = document
            .elementFromPoint(pointer.x, pointer.y)
            ?.closest<HTMLElement>('[data-chapter]');
          store.set({ over: hit?.dataset.chapter ?? null });
        };
        const scroll = createAutoScroll({
          edge: 48,
          speed: 16,
          ignore: () => preview?.el,
          onScroll: findChapter,
        });
        stop?.();
        const release = bindDrag(el, event, {
          threshold: dragThreshold,
          cancelOnEscape: true,
          onStart: () => {
            preview = bindDragPreview(el, pointer);
          },
          onMove: ({ x, y }) => {
            pointer = { x, y };
            preview?.move(x, y);
            scroll.update(x, y);
            findChapter();
          },
          onEnd: (end, canceled) => {
            const { over } = store.get();
            stop?.();
            store.set({ over: null });
            if (preview && over && !canceled) {
              change('bookmark', over, { reason: 'drag', event: end });
            }
          },
        });
        stop = () => {
          release();
          scroll.stop();
          preview?.remove();
          stop = undefined;
        };
      },
    };
  },
  slots: {
    root: {},
    bookmark: {
      role: 'button',
      focus: 'native',
      attrs: () => ({ type: 'button', style: { touchAction: 'none', userSelect: 'none' } }),
      on: { pointerdown: (event, ctx) => ctx.api.pointerdown(event, ctx.el) },
    },
    chapters: { role: 'list' },
    chapter: {
      role: 'listitem',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => ({
        'data-chapter': view.key,
        'data-over': state.over === view.key || undefined,
        'data-bookmarked': state.bookmark === view.key || undefined,
      }),
    },
  },
});

const BookParts = createParts(book, {
  root: 'div',
  bookmark: 'button',
  chapters: 'div',
  chapter: 'div',
});

const CHAPTERS = Array.from({ length: 24 }, (_, index) => `Chapter ${index + 1}`);

const bookmarkButton = cn(
  buttonBaseRecipe(sizes),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
  'cursor-grab self-start data-drag-preview:-rotate-2 data-drag-preview:shadow-lg',
);
const chapterList = cn(listPanelClasses, 'flex h-[220px] flex-col gap-1 overflow-y-auto p-6');
const chapterRow = cn(
  menuItemRecipe({ variant: 'default', inset: false }),
  'shrink-0 cursor-default',
  'data-over:bg-bg-light-brand! data-over:outline-1 data-over:outline-border-brand data-over:outline-dashed',
  "data-bookmarked:after:ms-auto data-bookmarked:after:text-xs data-bookmarked:after:text-text-brand data-bookmarked:after:content-['Bookmarked']",
);

// ---------------------------------------------------------------------------------------------
// Queue: a reorder with a copy and a gentle scroll, dragged by its grip.

const EPISODES: Record<string, { title: string; length: string }> = {
  bread: { title: 'Bread for beginners', length: '42 min' },
  maps: { title: 'How maps get made', length: '38 min' },
  tea: { title: 'A short history of tea', length: '51 min' },
  cats: { title: 'Why cats purr', length: '24 min' },
  sky: { title: 'The night sky in winter', length: '47 min' },
  balcony: { title: 'Gardening on a balcony', length: '33 min' },
  whistle: { title: 'Learning to whistle', length: '19 min' },
  bicycle: { title: 'The story of the bicycle', length: '56 min' },
  soup: { title: 'Soup season', length: '28 min' },
  bridges: { title: 'How bridges stay up', length: '44 min' },
  birds: { title: 'Birds you hear at dawn', length: '36 min' },
  chair: { title: 'Fixing a wobbly chair', length: '22 min' },
};

interface UpNextState {
  value: string[];
  focused: string | null;
  moving: ReorderDraft | null;
}

const upNext = definePrimitive({
  name: 'up-next',
  state: (): UpNextState => ({ value: Object.keys(EPISODES), focused: null, moving: null }),
  api: ctx => {
    const change = createChange(ctx);
    const element = (key: string | null) =>
      [...ctx.parts()].find(part => part.slot === 'episode' && part.key === key)?.el;
    return {
      // Keeps the focused episode in view after a key moves it or focus.
      reveal() {
        requestAnimationFrame(() =>
          element(ctx.store.get().focused)?.scrollIntoView({ block: 'nearest' }),
        );
      },
      roving: createRovingFocus(ctx, { key: 'focused' }),
      reorder: createReorder<UpNextState>(ctx, {
        slot: 'episode',
        key: 'value',
        draft: 'moving',
        set: (value, details) => change('value', value, details),
        preview: true,
        createAutoScroll: { edge: 40, speed: 8 },
        label: key => EPISODES[key]?.title,
      }),
    };
  },
  slots: {
    root: {},
    list: { role: 'listbox', attrs: () => ({ 'aria-roledescription': 'sortable list' }) },
    episode: {
      role: 'option',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => {
        const key = String(view.key);
        return {
          'aria-roledescription': 'sortable item',
          'aria-selected': view.api.reorder.moving(state, key),
          tabIndex: view.api.roving.tabIndex(state.focused, key),
          'data-dragging': view.api.reorder.dragging(state, key) || undefined,
          style: { userSelect: 'none' },
        };
      },
      on: {
        keydown: (event, ctx) => {
          if (ctx.api.reorder.keydown(event, String(ctx.key)) || ctx.api.roving.keydown(event)) {
            ctx.api.reveal();
          }
        },
      },
      bind: (el, ctx) => {
        const cleanups = [
          ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
          ctx.api.reorder.bind(el, ctx),
        ];
        return () => cleanups.forEach(cleanup => cleanup());
      },
    },
    handle: {
      props: slotProps<{ value: string }>({ value: true }),
      attrs: () => ({ 'aria-hidden': true, style: { touchAction: 'none' } }),
      on: {
        pointerdown: (event, ctx) => ctx.api.reorder.pointerdown(event, String(ctx.key)),
      },
    },
  },
});

const UpNext = createParts(upNext, { root: 'div', list: 'div', episode: 'div', handle: 'span' });

const queueList = cn(
  listPanelClasses,
  'flex h-[260px] scroll-py-8 flex-col gap-1 overflow-y-auto p-6',
);
const grip = 'flex shrink-0 cursor-grab text-icon-secondary [&_svg]:icon-xs';

function UpNextEpisodes() {
  const order = UpNext.useRoot((state, api) => api.reorder.order(state)) ?? [];
  return (
    <>
      {order.map(key => (
        <UpNext.Episode key={key} value={key} className={row}>
          <UpNext.Handle value={key} className={grip}>
            <GripVertical />
          </UpNext.Handle>
          {EPISODES[key]?.title}
          <span className={cn(hint, 'ms-auto')}>{EPISODES[key]?.length}</span>
        </UpNext.Episode>
      ))}
    </>
  );
}

// ---------------------------------------------------------------------------------------------
// Week: a transfer board wider than its frame.

const DAYS: Record<string, string> = {
  mon: 'Monday',
  tue: 'Tuesday',
  wed: 'Wednesday',
  thu: 'Thursday',
  fri: 'Friday',
  sat: 'Saturday',
  sun: 'Sunday',
};
const TASKS: Record<string, { title: string; kind: string }> = {
  plants: { title: 'Water the plants', kind: 'Home' },
  standup: { title: 'Team standup', kind: 'Work' },
  menu: { title: 'Plan the menu', kind: 'Home' },
  plumber: { title: 'Call the plumber', kind: 'Errand' },
  swim: { title: 'Swim practice', kind: 'Health' },
  report: { title: 'Send the report', kind: 'Work' },
  groceries: { title: 'Grocery run', kind: 'Errand' },
  piano: { title: 'Piano lesson', kind: 'Fun' },
  laundry: { title: 'Laundry', kind: 'Home' },
  dentist: { title: 'Dentist', kind: 'Health' },
  bills: { title: 'Pay the bills', kind: 'Errand' },
  kitchen: { title: 'Clean the kitchen', kind: 'Home' },
  movie: { title: 'Movie night', kind: 'Fun' },
  market: { title: 'Farmers market', kind: 'Errand' },
  ride: { title: 'Bike ride', kind: 'Health' },
  prep: { title: 'Meal prep', kind: 'Home' },
};

interface WeekState {
  lists: TransferLists;
  focused: string | null;
  moving: TransferDraft | null;
}

const week = definePrimitive({
  name: 'week-plan',
  state: (): WeekState => ({
    lists: {
      mon: ['plants', 'standup', 'menu', 'plumber', 'swim', 'report'],
      tue: ['groceries', 'piano'],
      wed: ['laundry', 'dentist'],
      thu: ['bills'],
      fri: ['kitchen', 'movie'],
      sat: ['market', 'ride'],
      sun: ['prep'],
    },
    focused: null,
    moving: null,
  }),
  api: ctx => {
    const change = createChange(ctx);
    const element = (key: string | null) =>
      [...ctx.parts()].find(part => part.slot === 'task' && part.key === key)?.el;
    return {
      roving: createRovingFocus(ctx, { key: 'focused', move: spatialMove() }),
      transfer: createTransfer<WeekState>(ctx, {
        key: 'lists',
        draft: 'moving',
        set: (value, details) => change('lists', value, details),
        order: () => Object.keys(DAYS),
        label: key => TASKS[key]?.title,
        listLabel: day => DAYS[day],
        createAutoScroll: { edge: 40, speed: 12 },
      }),
      reveal() {
        requestAnimationFrame(() =>
          element(ctx.store.get().focused)?.scrollIntoView({ block: 'nearest', inline: 'nearest' }),
        );
      },
    };
  },
  slots: {
    root: { role: 'group' },
    day: {
      role: 'listbox',
      props: slotProps<{ value: string }>({ value: true }),
      bind: (el, ctx) => ctx.api.transfer.bindList(el, String(ctx.key)),
    },
    task: {
      role: 'option',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => {
        const key = String(view.key);
        return {
          'aria-selected': view.api.transfer.moving(state, key),
          tabIndex: view.api.roving.tabIndex(state.focused, key),
          'data-dragging': view.api.transfer.dragging(state, key) || undefined,
          style: { touchAction: 'none', userSelect: 'none' },
        };
      },
      on: {
        keydown: (event, ctx) => {
          if (ctx.api.transfer.keydown(event, String(ctx.key)) || ctx.api.roving.keydown(event)) {
            ctx.api.reveal();
          }
        },
        pointerdown: (event, ctx) => ctx.api.transfer.pointerdown(event, String(ctx.key)),
      },
      bind: (el, ctx) => {
        const cleanups = [
          ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
          ctx.api.transfer.bindItem(el, String(ctx.key)),
        ];
        return () => cleanups.forEach(cleanup => cleanup());
      },
    },
  },
});

const Week = createParts(week, { root: 'div', day: 'div', task: 'div' });

const weekFrame = cn(listPanelClasses, 'flex w-[520px] max-w-full gap-8 overflow-x-auto p-8');
const dayColumn = 'flex w-[160px] shrink-0 flex-col gap-6';
const dayHead = 'flex items-center justify-between px-4 text-xs font-medium text-text-secondary';
const dayList = cn(
  cardRecipe({ color: 'secondary', interactive: false, disabled: false }),
  'h-[200px] flex-col items-stretch justify-start gap-1 overflow-y-auto p-4',
);
const taskRow = cn(row, 'h-auto cursor-grab flex-col items-start gap-2 py-6');
const kind = badgeRecipe({ color: 'neutral', size: 'small' });

function WeekDays() {
  const lists = Week.useRoot((state, api) => api.transfer.lists(state)) ?? {};
  return (
    <>
      {Object.keys(DAYS).map(day => (
        <div key={day} className={dayColumn}>
          <span className={dayHead}>
            {DAYS[day]}
            <span className='tabular-nums'>{lists[day]?.length}</span>
          </span>
          <Week.Day value={day} aria-label={DAYS[day]} className={dayList}>
            {lists[day]?.map(task => (
              <Week.Task key={task} value={task} className={taskRow}>
                {TASKS[task]?.title}
                <span className={kind}>{TASKS[task]?.kind}</span>
              </Week.Task>
            ))}
          </Week.Day>
        </div>
      ))}
    </>
  );
}

// ---------------------------------------------------------------------------------------------
// Day: a schedule with a drag written by hand.

const HOURS = Array.from({ length: 14 }, (_, index) => index + 7);
const EVENTS: Record<string, { title: string; hour: number }> = {
  run: { title: 'Morning run', hour: 7 },
  standup: { title: 'Team standup', hour: 9 },
  review: { title: 'Design review', hour: 10 },
  lunch: { title: 'Lunch with Sam', hour: 12 },
  dentist: { title: 'Dentist', hour: 15 },
  groceries: { title: 'Pick up groceries', hour: 17 },
  dinner: { title: 'Dinner at home', hour: 19 },
};
const clock = (hour: number) => `${hour % 12 || 12} ${hour < 12 ? 'AM' : 'PM'}`;

interface DayOptions {
  onPlanChange?: (plan: Record<string, number>, details: ChangeDetails) => void;
}

interface DayState {
  plan: Record<string, number>;
  focused: string | null;
  dragging: string | null;
  over: number | null;
}

const dayPlan = definePrimitive({
  name: 'day-plan',
  state: (_options: DayOptions): DayState => ({
    plan: Object.fromEntries(Object.entries(EVENTS).map(([key, entry]) => [key, entry.hour])),
    focused: null,
    dragging: null,
    over: null,
  }),
  api: ctx => {
    const { store } = ctx;
    const change = createChange(ctx);
    const element = (key: string | null) =>
      [...ctx.parts()].find(part => part.slot === 'event' && part.key === key)?.el;
    let stop: (() => void) | undefined;
    ctx.onConnect(() => () => stop?.());
    const free = (hour: number, key: string) =>
      Object.entries(store.get().plan).every(([other, at]) => other === key || at !== hour);
    const moveTo = (
      key: string,
      hour: number,
      details: { reason: 'drag' | 'move-key'; event: Event },
    ) => {
      const { plan } = store.get();
      if (plan[key] !== hour && change('plan', { ...plan, [key]: hour }, details)) {
        announce(`${EVENTS[key]?.title} moved to ${clock(hour)}.`);
        // The event renders in another hour: put focus back on it.
        keepFocus(() => element(key));
      }
    };
    return {
      roving: createRovingFocus(ctx, { key: 'focused' }),
      reveal() {
        requestAnimationFrame(() =>
          element(store.get().focused)?.scrollIntoView({ block: 'nearest' }),
        );
      },
      keydown(event: KeyboardEvent, key: string) {
        const step = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
        if (!event.altKey || !step) return false;
        event.preventDefault();
        let hour = (store.get().plan[key] ?? 0) + step;
        while (HOURS.includes(hour) && !free(hour, key)) hour += step;
        if (HOURS.includes(hour)) moveTo(key, hour, { reason: 'move-key', event });
        return true;
      },
      pointerdown(event: PointerEvent, key: string, el: HTMLElement) {
        if (event.button !== 0) return;
        let preview: DragPreview | undefined;
        let pointer = { x: event.clientX, y: event.clientY };
        const findHour = () => {
          const slot = document
            .elementsFromPoint(pointer.x, pointer.y)
            .find(hit => hit.matches('[data-hour]'));
          const hour = Number(slot?.getAttribute('data-hour'));
          store.set({ over: slot && free(hour, key) ? hour : null });
        };
        const scroll = createAutoScroll({
          edge: 40,
          speed: 6,
          ignore: () => preview?.el,
          onScroll: findHour,
        });
        stop?.();
        const release = bindDrag(el, event, {
          threshold: dragThreshold,
          cancelOnEscape: true,
          onStart: () => {
            preview = bindDragPreview(el, pointer);
            store.set({ dragging: key });
          },
          onMove: ({ x, y }) => {
            pointer = { x, y };
            preview?.move(x, y);
            scroll.update(x, y);
            findHour();
          },
          onEnd: (end, canceled) => {
            const { over } = store.get();
            stop?.();
            if (over !== null && !canceled) moveTo(key, over, { reason: 'drag', event: end });
          },
        });
        stop = () => {
          release();
          scroll.stop();
          preview?.remove();
          stop = undefined;
          store.set({ dragging: null, over: null });
        };
      },
    };
  },
  slots: {
    root: {},
    hours: { role: 'list' },
    hour: {
      role: 'listitem',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => ({
        'data-hour': view.key,
        'data-over': state.over === Number(view.key) || undefined,
      }),
    },
    event: {
      role: 'group',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => {
        const key = String(view.key);
        return {
          'aria-roledescription': 'event',
          'aria-label': `${EVENTS[key]?.title}, ${clock(state.plan[key] ?? 0)}`,
          'aria-keyshortcuts': 'Alt+ArrowUp Alt+ArrowDown',
          tabIndex: view.api.roving.tabIndex(state.focused, key),
          'data-dragging': state.dragging === key || undefined,
          style: { touchAction: 'none', userSelect: 'none' },
        };
      },
      on: {
        keydown: (event, ctx) => {
          if (ctx.api.keydown(event, String(ctx.key)) || ctx.api.roving.keydown(event)) {
            ctx.api.reveal();
          }
        },
        pointerdown: (event, ctx) => ctx.api.pointerdown(event, String(ctx.key), ctx.el),
      },
      bind: (el, ctx) => ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
    },
  },
});

const Day = createParts(dayPlan, { root: 'div', hours: 'div', hour: 'div', event: 'div' });

const hourList = cn(listPanelClasses, 'flex h-[240px] scroll-py-8 flex-col overflow-y-auto');
const hourRow = cn(
  'flex min-h-40 shrink-0 items-center gap-8 border-b border-border-primary-light px-8',
  'data-over:bg-bg-light-brand',
);
const time = 'w-40 shrink-0 text-xs text-text-secondary tabular-nums';
const eventChip = cn(
  focusRingClasses,
  'flex-1 cursor-grab rounded-6 bg-bg-light-info px-8 py-4 text-sm text-text-primary',
  'data-drag-preview:opacity-100 data-drag-preview:shadow-lg data-dragging:opacity-40',
);

function DayHours() {
  const plan = Day.useRoot(state => state.plan) ?? {};
  return (
    <>
      {HOURS.map(hour => (
        <Day.Hour key={hour} value={String(hour)} className={hourRow}>
          <span className={time}>{clock(hour)}</span>
          {Object.keys(plan)
            .filter(key => plan[key] === hour)
            .map(key => (
              <Day.Event key={key} value={key} className={eventChip}>
                {EVENTS[key]?.title}
              </Day.Event>
            ))}
        </Day.Hour>
      ))}
    </>
  );
}

const meta = {
  title: 'Behaviors/Examples/Behaviors/Drag and drop/createAutoScroll',
  component: BookParts.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof BookParts.Root>;

export default meta;

/** Drag an episode by its grip to the top or bottom edge of the queue, and hold it there to scroll. With the keyboard, focus an episode, press Space to pick it up, move it with the arrows, and press Space to drop it. */
export const Queue: StoryFn<typeof meta> = () => (
  <UpNext.Root className='flex w-[360px] max-w-full flex-col gap-8' data-testid='auto-scroll-queue'>
    <div className='flex items-baseline justify-between'>
      <h3 className={heading}>Up next</h3>
      <span className={hint}>{Object.keys(EPISODES).length} episodes</span>
    </div>
    <UpNext.List aria-label='Up next' className={queueList}>
      <UpNextEpisodes />
    </UpNext.List>
  </UpNext.Root>
);

/** Drag the bookmark near the chapter list's top or bottom edge. Keep holding it there to scroll, then release it over a chapter. */
export const Bookmark: StoryFn<typeof meta> = () => (
  <BookParts.Root
    className='flex w-[320px] max-w-full flex-col gap-8'
    data-testid='auto-scroll-bookmark'
  >
    <BookParts.Bookmark className={bookmarkButton}>
      <Book aria-hidden />
      Bookmark
    </BookParts.Bookmark>
    <BookParts.Chapters aria-label='Chapters' className={chapterList}>
      {CHAPTERS.map(chapter => (
        <BookParts.Chapter key={chapter} value={chapter} className={chapterRow}>
          {chapter}
        </BookParts.Chapter>
      ))}
    </BookParts.Chapters>
  </BookParts.Root>
);

/** Drag a task to the right edge and hold it there to reach the weekend. Hold one at the bottom of Monday to scroll that list. With the keyboard, pick a task up with Space, change days with Left and Right, and press Space to drop it. */
export const WeekPlanner: StoryFn<typeof meta> = () => (
  <Week.Root aria-label='Week plan' className={weekFrame} data-testid='auto-scroll-board'>
    <WeekDays />
  </Week.Root>
);

/** Drag an event to the bottom edge and hold it there to reach the evening, then drop it on a free hour. Focus an event and press Alt with Up or Down to move it to the next free hour. */
export const DaySchedule: StoryFn<typeof meta> = () => (
  <Day.Root className='flex w-[360px] max-w-full flex-col gap-8' data-testid='auto-scroll-day'>
    <div className='flex items-baseline justify-between'>
      <h3 className={heading}>Thursday</h3>
      <span className={hint}>{Object.keys(EVENTS).length} events</span>
    </div>
    <Day.Hours aria-label='Thursday, by the hour' className={hourList}>
      <DayHours />
    </Day.Hours>
  </Day.Root>
);
