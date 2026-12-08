import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  bindDrag,
  type ChangeDetails,
  createAutoScroll,
  createChange,
  definePrimitive,
  dragThreshold,
  slotProps,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';
import { cardRecipe, cn, focusRingClasses, menuItemRecipe } from '../../../../recipes';

// The primitive of the "createAutoScroll" page, as the page writes it: a bookmark dragged onto a
// chapter of a long list, which scrolls while the bookmark is held near its top or bottom edge.

interface ChaptersOptions {
  defaultBookmark?: string;
  onBookmarkChange?: (bookmark: string, details: ChangeDetails) => void;
  /** How far in from an edge scrolling starts, in pixels. */
  edge?: number;
  /** The fastest it scrolls, in pixels per frame. */
  speed?: number;
}

interface ChaptersState {
  /** The chapter the bookmark is on. */
  bookmark: string;
  /** The chapter under the dragged bookmark, or `null`. */
  over: string | null;
  /** How far the bookmark is dragged from where it rests, or `null`. */
  offset: { x: number; y: number } | null;
}

const chapters = definePrimitive({
  name: 'chapters',
  options: { edge: 'number', speed: 'number' },
  state: (options: ChaptersOptions): ChaptersState => ({
    bookmark: options.defaultBookmark ?? '',
    over: null,
    offset: null,
  }),
  api: ctx => {
    const change = createChange(ctx);
    // Each chapter's element and key, so the chapter under the pointer can be found.
    const joined = new Map<Element, string>();
    let stop: (() => void) | undefined;
    // Unmounting mid-drag ends the drag and its scrolling.
    ctx.onConnect(() => () => stop?.());
    return {
      join(el: Element, key: string) {
        joined.set(el, key);
        return () => joined.delete(el);
      },
      pick(key: string, event?: Event) {
        change('bookmark', key, { reason: 'item-press', event });
      },
      pointerdown(event: PointerEvent, el: HTMLElement) {
        if (event.button !== 0) return;
        stop?.();
        let pointer = { x: event.clientX, y: event.clientY };
        // The chapter under the pointer, found again after every move and every scroll.
        const findChapter = () => {
          const hit = el.ownerDocument
            .elementsFromPoint(pointer.x, pointer.y)
            .find(node => joined.has(node));
          ctx.store.set({ over: hit ? (joined.get(hit) ?? null) : null });
        };
        const scroll = createAutoScroll({
          edge: ctx.options().edge,
          speed: ctx.options().speed,
          // The bookmark sits under the pointer: look for scrollers under it instead.
          ignore: () => el,
          onScroll: findChapter,
        });
        const release = bindDrag(el, event, {
          threshold: dragThreshold,
          cancelOnEscape: true,
          onMove: ({ x, y }) => {
            pointer = { x, y };
            ctx.store.set({ offset: { x: x - event.clientX, y: y - event.clientY } });
            scroll.update(x, y);
            findChapter();
          },
          onEnd: (end, canceled) => {
            scroll.stop();
            stop = undefined;
            const { over } = ctx.store.get();
            ctx.store.set({ over: null, offset: null });
            if (over && !canceled) change('bookmark', over, { reason: 'drag', event: end });
          },
        });
        stop = () => {
          release();
          scroll.stop();
        };
      },
    };
  },
  slots: {
    root: { role: 'group' },
    bookmark: {
      attrs: state => ({
        'aria-hidden': 'true',
        'data-dragging': state.offset !== null || undefined,
        style: {
          touchAction: 'none',
          ...(state.offset && { translate: `${state.offset.x}px ${state.offset.y}px` }),
        },
      }),
      on: {
        pointerdown: (event, { el, api }) => api.pointerdown(event, el),
      },
    },
    list: {},
    chapter: {
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, { props }) => ({
        type: 'button',
        'aria-pressed': state.bookmark === props.value,
        'data-highlighted': state.over === props.value || undefined,
      }),
      press: (ctx, event) => ctx.api.pick(ctx.props.value, event),
      bind: (el, { api, props }) => api.join(el, props.value),
    },
  },
});

const Chapters = createParts(chapters, {
  root: 'div',
  bookmark: 'div',
  list: 'div',
  chapter: 'button',
});

const meta = {
  title: 'Behaviors/Examples/Behaviors/Drag and drop/createAutoScroll',
  component: Chapters.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof Chapters.Root>;

export default meta;

const CHAPTERS = Array.from({ length: 30 }, (_, i) => `Chapter ${i + 1}`);

const root = 'flex items-start gap-16';
// The bookmark is a primary DS Card that lifts while it's dragged.
const bookmark = cn(
  cardRecipe({ color: 'primary', interactive: true, disabled: false }),
  'relative z-10 h-auto min-w-0 cursor-grab select-none px-12 py-8 text-sm font-medium text-text-primary',
  'data-dragging:cursor-grabbing data-dragging:border-border-brand data-dragging:shadow-md',
);
// The list is a secondary DS Card that scrolls.
const list = cn(
  cardRecipe({ color: 'secondary', interactive: false, disabled: false }),
  'h-[280px] w-[240px] max-w-full gap-2 overflow-auto p-4',
);
const chapter = cn(
  menuItemRecipe({ variant: 'default', inset: false }),
  'w-full justify-between text-start',
  'aria-pressed:font-medium aria-pressed:text-text-brand',
  focusRingClasses,
);
const mark = 'text-xs text-text-secondary';

/** Drag Bookmark onto the list and hold it near the list's bottom edge: the chapters scroll, faster the closer you get. The chapter under the bookmark lights up as it scrolls past. Let go over a chapter to move the bookmark there, or press Escape first to cancel. You can also click a chapter, or Tab to it and press Enter. */
export const Basic: StoryFn<typeof meta> = () => {
  const [bookmarked, setBookmarked] = useState('Chapter 1');
  const handleBookmarkChange = (next: string) => setBookmarked(next);
  return (
    <Chapters.Root
      aria-label='Chapters'
      defaultBookmark='Chapter 1'
      onBookmarkChange={handleBookmarkChange}
      className={root}
      data-testid='create-auto-scroll-basic'
    >
      <Chapters.Bookmark className={bookmark}>Bookmark</Chapters.Bookmark>
      <Chapters.List className={list}>
        {CHAPTERS.map(title => (
          <Chapters.Chapter key={title} value={title} className={chapter}>
            {title}
            {bookmarked === title && <span className={mark}>Bookmarked</span>}
          </Chapters.Chapter>
        ))}
      </Chapters.List>
    </Chapters.Root>
  );
};

/** The same list with edge 80 and speed 4. Scrolling starts further from the edge and stays slow, so it's easy to stop on the chapter you want. */
export const Gentle: StoryFn<typeof meta> = () => {
  const [bookmarked, setBookmarked] = useState('Chapter 1');
  const handleBookmarkChange = (next: string) => setBookmarked(next);
  return (
    <Chapters.Root
      aria-label='Chapters'
      defaultBookmark='Chapter 1'
      edge={80}
      speed={4}
      onBookmarkChange={handleBookmarkChange}
      className={root}
      data-testid='create-auto-scroll-gentle'
    >
      <Chapters.Bookmark className={bookmark}>Bookmark</Chapters.Bookmark>
      <Chapters.List className={list}>
        {CHAPTERS.map(title => (
          <Chapters.Chapter key={title} value={title} className={chapter}>
            {title}
            {bookmarked === title && <span className={mark}>Bookmarked</span>}
          </Chapters.Chapter>
        ))}
      </Chapters.List>
    </Chapters.Root>
  );
};
