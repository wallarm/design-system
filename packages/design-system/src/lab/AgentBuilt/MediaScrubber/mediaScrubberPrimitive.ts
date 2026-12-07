import {
  type ChangeDetails,
  createChange,
  createDragSession,
  definePrimitive,
  slotProps,
} from '@wallarm-org/behaviors';

// 'chapter-key' isn't a shared reason.
export type MediaScrubberReason =
  | 'step-key'
  | 'chapter-key'
  | 'track-press'
  | 'drag'
  | 'imperative';

export interface MediaScrubberChapterInfo {
  /** Where the chapter starts, in seconds. */
  start: number;
  label: string;
}

export interface MediaScrubberOptions {
  /** The current time, in seconds. */
  value?: number | undefined;
  defaultValue?: number | undefined;
  onValueChange?:
    | ((value: number, details: ChangeDetails<MediaScrubberReason>) => void)
    | undefined;
  /** The media's length, in seconds. */
  duration: number;
  /** What the arrow keys move by, in seconds. Defaults to 5. */
  step?: number | undefined;
  /** What Page Up and Page Down move by, in seconds. Defaults to 30. */
  largeStep?: number | undefined;
  disabled?: boolean | undefined;
}

export interface MediaScrubberState {
  value: number;
  duration: number;
  step: number;
  largeStep: number;
  disabled: boolean;
  /** The time under the pointer, or null when it isn't over the bar. */
  hover: number | null;
  dragging: boolean;
  /** Sorted by start, as the chapter parts register. */
  chapters: MediaScrubberChapterInfo[];
}

/** `65` → `1:05`, `3725` → `1:02:05`. */
export function formatTime(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

export const chapterAt = (chapters: readonly MediaScrubberChapterInfo[], time: number) =>
  [...chapters].reverse().find(chapter => chapter.start <= time);

const percent = (time: number, duration: number) =>
  `${duration > 0 ? (Math.min(Math.max(time, 0), duration) / duration) * 100 : 0}%`;

/** A media seek bar: an APG slider over the current time, with chapter marks and a hover preview. LTR only. */
export const mediaScrubber = definePrimitive({
  name: 'media-scrubber',
  state: (options: MediaScrubberOptions): MediaScrubberState => ({
    value: options.value ?? options.defaultValue ?? 0,
    duration: options.duration,
    step: options.step ?? 5,
    largeStep: options.largeStep ?? 30,
    disabled: options.disabled ?? false,
    hover: null,
    dragging: false,
    chapters: [],
  }),
  sync: options => ({
    duration: options.duration,
    step: options.step ?? 5,
    largeStep: options.largeStep ?? 30,
    disabled: options.disabled ?? false,
  }),
  options: {
    value: 'number',
    duration: 'number',
    step: 'number',
    largeStep: 'number',
    disabled: 'boolean',
  },
  api: ctx => {
    const change = createChange(ctx);
    const drags = createDragSession(cancel => ctx.onConnect(() => cancel));
    const set = (value: number, reason: MediaScrubberReason, event?: Event) => {
      const { duration, disabled } = ctx.store.get();
      if (disabled || !Number.isFinite(value)) return false;
      return change('value', Math.min(Math.max(value, 0), duration), { reason, event });
    };
    // The track is the bar people aim at; the root is the fallback when none is rendered.
    const timeAt = (clientX: number) => {
      const parts = [...ctx.parts()];
      const bar = (
        parts.find(part => part.slot === 'track') ?? parts.find(part => part.slot === 'root')
      )?.el;
      if (!bar) return 0;
      const rect = bar.getBoundingClientRect();
      const ratio = rect.width > 0 ? (clientX - rect.left) / rect.width : 0;
      return Math.min(Math.max(ratio, 0), 1) * ctx.store.get().duration;
    };
    const nextChapter = (event?: Event) => {
      const { chapters, value } = ctx.store.get();
      const next = chapters.find(chapter => chapter.start > value);
      return next ? set(next.start, 'chapter-key', event) : false;
    };
    const previousChapter = (event?: Event) => {
      const { chapters, value } = ctx.store.get();
      const previous = [...chapters].reverse().find(chapter => chapter.start < value);
      return previous ? set(previous.start, 'chapter-key', event) : false;
    };
    const registerChapter = (start: number, label: string) => {
      const chapter = { start, label };
      const add = () =>
        ctx.store.set({
          chapters: [...ctx.store.get().chapters, chapter].sort((a, b) => a.start - b.start),
        });
      add();
      return () => ctx.store.set({ chapters: ctx.store.get().chapters.filter(c => c !== chapter) });
    };
    const pointerDown = (el: HTMLElement, event: PointerEvent) => {
      if (ctx.store.get().disabled || !drags.accepts(event)) return;
      event.preventDefault();
      el.focus();
      set(timeAt(event.clientX), 'track-press', event);
      ctx.store.set({ dragging: true });
      drags.start(el, event, {
        onMove: sample => {
          const time = timeAt(sample.x);
          ctx.store.set({ hover: time });
          set(time, 'drag', sample.event);
        },
        onEnd: () => ctx.store.set({ dragging: false }),
      });
    };
    return { set, nextChapter, previousChapter, registerChapter, pointerDown, timeAt };
  },
  agent: {
    actions: {
      setValue: (api, seconds: number) => api.set(seconds, 'imperative'),
      nextChapter: api => api.nextChapter(),
      previousChapter: api => api.previousChapter(),
    },
    read: state => ({
      duration: state.duration,
      chapters: state.chapters.map(chapter => ({ start: chapter.start, label: chapter.label })),
    }),
  },
  slots: {
    // The whole bar is the slider, as in most players: a press anywhere seeks, and analytics and the
    // name land on the one control. The thumb only draws the position.
    root: {
      role: 'slider',
      focus: 'tab-stop',
      attrs: state => {
        const chapter = chapterAt(state.chapters, state.value);
        return {
          tabIndex: state.disabled ? undefined : 0,
          'aria-valuemin': 0,
          'aria-valuemax': state.duration,
          'aria-valuenow': state.value,
          'aria-valuetext': `${formatTime(state.value)} of ${formatTime(state.duration)}${chapter ? `, ${chapter.label}` : ''}`,
          'aria-orientation': 'horizontal',
          'aria-disabled': state.disabled || undefined,
          'aria-keyshortcuts': state.chapters.length > 0 ? '[ ]' : undefined,
          'data-disabled': state.disabled ? '' : undefined,
          'data-dragging': state.dragging ? '' : undefined,
          'data-hovering': state.hover === null ? undefined : '',
          style: {
            '--media-scrubber-progress': percent(state.value, state.duration),
            '--media-scrubber-hover': percent(state.hover ?? 0, state.duration),
          },
        };
      },
      on: {
        pointerdown: (event, ctx) => ctx.api.pointerDown(ctx.el, event as PointerEvent),
        pointermove: (event, ctx) => {
          if (!ctx.store.get().disabled)
            ctx.store.set({ hover: ctx.api.timeAt((event as PointerEvent).clientX) });
        },
        pointerleave: (_event, ctx) => {
          if (!ctx.store.get().dragging) ctx.store.set({ hover: null });
        },
        keydown: (event, ctx) => {
          const key = event as KeyboardEvent;
          const { value, step, largeStep, duration } = ctx.store.get();
          if (key.altKey || key.ctrlKey || key.metaKey) return;
          if (key.key === ']' || key.key === '[') {
            key.preventDefault();
            if (key.key === ']') ctx.api.nextChapter(key);
            else ctx.api.previousChapter(key);
            return;
          }
          const to = (
            {
              ArrowRight: value + step,
              ArrowUp: value + step,
              ArrowLeft: value - step,
              ArrowDown: value - step,
              PageUp: value + largeStep,
              PageDown: value - largeStep,
              Home: 0,
              End: duration,
            } as Record<string, number>
          )[key.key];
          if (to === undefined) return;
          key.preventDefault();
          ctx.api.set(to, 'step-key', key);
        },
      },
    },
    track: {
      attrs: state => ({ 'data-disabled': state.disabled ? '' : undefined }),
    },
    range: {
      attrs: state => ({ 'data-disabled': state.disabled ? '' : undefined }),
    },
    thumb: {
      attrs: state => ({
        'aria-hidden': true,
        'data-disabled': state.disabled ? '' : undefined,
        'data-dragging': state.dragging ? '' : undefined,
      }),
    },
    chapter: {
      role: 'presentation',
      props: slotProps<{ start: number; label: string }>({ start: 'number', label: 'string' }),
      attrs: (state, view) => ({
        'aria-hidden': true,
        'data-state': state.value >= view.props.start ? 'played' : 'unplayed',
        'data-edge': view.props.start <= 0 ? '' : undefined,
        style: { '--media-scrubber-chapter-position': percent(view.props.start, state.duration) },
      }),
      bind: (_el, ctx) => {
        const { start, label } = ctx.props as { start: number; label: string };
        return ctx.api.registerChapter(start, label);
      },
    },
    preview: {
      attrs: state => ({
        'aria-hidden': true,
        hidden: state.hover === null || undefined,
        'data-state': state.hover === null ? 'closed' : 'open',
      }),
    },
  },
});
