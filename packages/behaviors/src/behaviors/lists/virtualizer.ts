// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// Renders only the rows a scroller shows, measuring each as it renders and estimating the rest.
// Framework-free: an adapter renders `items()`. With `findable`, rows it doesn't render stay
// findable through hidden stand-ins. Ours: the page as the scroller (`document.scrollingElement`),
// a `scrollMargin` read as it changes, and `prepend`, which keeps the rows in view still when rows
// go in above them, as a table's previous page.
import type { FindableHost, FindableRows, FindableSlot } from './findableRows';

let loading: Promise<typeof import('./findableRows')> | undefined;
const load = () => {
  loading ??= import('./findableRows');
  return loading;
};

// A smooth `scrollToIndex` stops aiming at its row once someone scrolls or the scroll ends.
// Capturing lets a row's own key handler start one.
const aimEnds = ['pointerdown', 'keydown', 'wheel', 'scrollend'] as const;

/**
 * One row to render: where it starts along the scroller, in pixels, and its size. `found` marks the
 * row find in page matched last, until the next match, until it scrolls away, or until someone
 * presses or types in the list.
 * @stable
 */
export type VirtualItem = { index: number; key: string; start: number; size: number; found?: true };

/**
 * Where `scrollToIndex` puts a row. `auto` scrolls only as far as it takes to show it.
 * @experimental
 */
export type VirtualAlign = 'auto' | 'start' | 'center' | 'end';

/**
 * How `createVirtualizer` reads the list.
 * @experimental
 */
export interface VirtualizerOptions {
  /** How many rows the list has. Read on every update, so it can grow, like a list that loads more. */
  count: () => number;
  /** The size of a row before it's measured, in pixels. A close guess keeps the scrollbar steady. */
  estimate: (index: number) => number;
  /** A stable key for each row, so a measured size follows its row when the list sorts or filters. Defaults to the index. */
  key?: (index: number) => string;
  /** How many rows to render past each edge, so a fast scroll or Tab doesn't show a gap. @defaultValue 4 */
  overscan?: number;
  /** Whether the list scrolls sideways. @defaultValue false */
  horizontal?: boolean;
  /**
   * Pixels in the scroller before the first row, like a sticky header, or the rows' offset in the
   * page when the page scrolls them. A function is read on every update, for an offset that moves.
   * @defaultValue 0
   */
  scrollMargin?: number | (() => number);
  /** Rows rendered wherever the scroller is, like the one with focus, so scrolling it away doesn't drop focus to the page. */
  keep?: () => readonly number[];
  /** Runs when the last row in view comes within `endThreshold` rows of the end (overscan not counted), to load more. Once per `count`. */
  onEnd?: () => void;
  /** How close to the end `onEnd` runs, in rows. @defaultValue 10 */
  endThreshold?: number;
  /**
   * The text the browser's find in page should find in a row, like its title, so it finds rows that
   * aren't rendered too. Keep it what the row shows. Return a list of pieces to give each its own
   * `findableText`.
   */
  findable?: (index: number) => string | readonly string[];
}

/**
 * How `connect` reads the scroller.
 * @experimental
 */
export interface VirtualizerConnectOptions {
  /** Keeps rows that aren't rendered findable, through layers around the rows. Needs the `findable` option. */
  findable?: boolean;
  /**
   * Where the layers go, at its start and end: an element that holds only the rows' box, so a
   * framework that renders more children into the scroller never puts them after the last layer.
   * @defaultValue the scroller
   */
  layers?: HTMLElement;
}

/** @experimental */
export interface Virtualizer {
  /** The rows to render now, in order. Same array until something changes. */
  items: () => readonly VirtualItem[];
  /** The height, or width when horizontal, of every row together, for the box the rows sit in. */
  size: () => number;
  /** Calls `listener` whenever `items()` or `size()` changes, until the returned function runs. */
  subscribe: (listener: () => void) => () => void;
  /**
   * Reads the scroller on every scroll and resize, until the returned function runs. The page
   * itself scrolls the rows when the scroller is `document.scrollingElement` (with `scrollMargin`
   * the rows' offset in the page, and `layers` for `findable`). Takes `null`
   * (and does nothing) so `ref={virtualizer.connect}` type-checks as a React 19 ref. With
   * `findable`, also adds the layers that keep rows that aren't rendered findable.
   */
  connect: (scroller: HTMLElement | null, options?: VirtualizerConnectOptions) => () => void;
  /** Measures a rendered row, now and whenever it resizes, until the returned function runs. Fixed-size rows can skip it. */
  measure(index: number, el: HTMLElement | null): () => void;
  /**
   * Scrolls so a row shows, and again as the rows up to it measure (a far jump lands on estimates),
   * until a scroll that isn't its own. A smooth one (by `behavior` or CSS) keeps aiming at its row
   * instead, until it arrives, someone scrolls or the scroll ends.
   */
  scrollToIndex(index: number, options?: { align?: VirtualAlign; behavior?: ScrollBehavior }): void;
  /** Reads the list again, like after its rows change without a scroll. Find in page sees the new text. */
  refresh(): void;
  /**
   * Renders a piece of a row's `findable` text into `el`, from the row's ref, until the returned
   * function runs. Render `el` empty: it holds the very text find in page searches, so the browser
   * highlights the match in the row itself. `part` picks the piece when `findable` returns several.
   */
  findableText(index: number, el: HTMLElement | null, part?: number): () => void;
  /** Forgets every measured size, like after a change that resizes every row. */
  reset(): void;
  /**
   * Call right before rows go in above the first, like a previous page: once the count grows, the
   * row in view keeps its place on screen (the scroller moves by what went in above it), on the
   * next `refresh()` or update. When the box the rows sit in hasn't grown yet, the scroller stops
   * at its end, and the next `refresh()` (after the box grows) finishes the move. Ours, not UI SDK's.
   */
  prepend(): void;
}

/**
 * Renders a long list by rendering only what's in view. Connect it to the scroller once it mounts,
 * render `items()` absolutely positioned inside a box `size()` tall, and measure each rendered row.
 * `items()` keeps its identity until something changes, so it works as a `useSyncExternalStore` snapshot.
 * @experimental
 */
export function createVirtualizer(options: VirtualizerOptions): Virtualizer {
  const keyOf = (index: number) => options.key?.(index) ?? String(index);
  const sizes = new Map<string, number>();
  const listeners = new Set<() => void>();
  let scroller: HTMLElement | undefined;
  let offset = 0;
  let viewport = 0;
  // Where each row starts, rebuilt when a count or size changes.
  let starts: number[] = [];
  let dirty = true;
  let snapshot: VirtualItem[] = [];
  let total = 0;
  let notifiedTotal = 0;
  let endedAt = -1;
  // Each measured element and the row it shows now, which changes when the list sorts.
  const measured = new Map<Element, number>();
  let resizes: ResizeObserver | undefined;
  // Rows the observer saw resize, recorded in the next frame: recording moves rows and the
  // scroller, which inside its callback WebKit reports as a loop.
  const resized = new Set<HTMLElement>();
  let resizeFrame = 0;
  // The last `scrollToIndex`, scrolled to again while the rows up to it measure, and the offset it
  // left: a scroll to anywhere else is someone else's, which ends it.
  let target: { index: number; key: string; align: VirtualAlign; at: number } | undefined;
  let retry = 0;
  const elements = new Map<number, HTMLElement>();
  const slots = new Map<number, (FindableSlot | undefined)[]>();
  let tokens = 0;
  let foundIndex = -1;
  let find: FindableRows | undefined;
  // The contiguous rows in view and the overscan, apart from `keep`.
  let windowFrom = -1;
  let windowTo = -1;
  // After a jump, like a dragged scrollbar or a restored position, no row in view was rendered
  // before, so rows measured for the first time leave the scroller where it was put instead of
  // keeping what's in view still.
  let scrolled = false;
  let landed = false;
  // Where a smooth `scrollToIndex` is headed. Until it gets there, rows above its row keep moving
  // the scroller, so the row stays aligned.
  let aimed: number | undefined;

  const margin = () => {
    const at = options.scrollMargin;
    return (typeof at === 'function' ? at() : at) ?? 0;
  };
  // The row in view when `prepend` ran, and where it started then.
  let held: { key: string; start: number; offset: number; count: number } | undefined;
  // Where `keepHeld` was headed when the scroller stopped short of it, and where it stopped: the
  // adapter renders the taller box after the refresh that moved it, so the next refresh goes on.
  let short: { to: number; at: number } | undefined;
  const sizeOf = (index: number) => sizes.get(keyOf(index)) ?? options.estimate(index);
  const startOf = (index: number) => starts[index] ?? 0;

  // ponytail: full `starts[]` rebuild per count change or reset, and a measure moves every later
  // row (O(rows after it)); Fenwick tree if 100k measured rows stutter.
  function layout() {
    if (!dirty && starts.length === options.count()) return;
    dirty = false;
    const count = options.count();
    starts = [];
    let at = 0;
    for (let i = 0; i < count; i++) {
      starts[i] = at;
      at += sizeOf(i);
    }
    total = at;
    if (held && count > held.count) keepHeld(held);
  }

  // Rows went in above the held one: the scroller moves by as much, so it stays where it was.
  function keepHeld(row: { key: string; start: number; offset: number; count: number }) {
    held = undefined;
    const added = starts.length - row.count;
    let index = -1;
    // Usually it moved down by the rows added.
    for (const at of [added, ...starts.keys()]) {
      if (at < starts.length && keyOf(at) === row.key) {
        index = at;
        break;
      }
    }
    if (index < 0 || !scroller) return;
    // Toward where the row is as far from the top as it was, from where the scroller is now.
    read();
    const change = startOf(index) - row.start - (offset - row.offset);
    if (!change) return;
    moveTo(offset + change);
  }

  // Scrolls to `to`, and remembers it when the scroller can't get that far yet.
  function moveTo(to: number) {
    if (!scroller) return;
    if (options.horizontal) scroller.scrollLeft = to;
    else scroller.scrollTop = to;
    read();
    scrolled = false;
    short = Math.abs(offset - to) > 1 ? { to, at: offset } : undefined;
  }

  // The first row whose end is past `at`, by binary search.
  function rowAt(at: number) {
    let low = 0;
    let high = starts.length - 1;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (startOf(middle) + sizeOf(middle) <= at) low = middle + 1;
      else high = middle;
    }
    return Math.max(0, low);
  }

  function compute() {
    layout();
    const count = starts.length;
    const overscan = options.overscan ?? 4;
    const indexes = new Set<number>();
    if (count) {
      const from = rowAt(Math.max(0, offset - margin()));
      let to = from;
      const end = offset - margin() + viewport;
      while (to < count - 1 && startOf(to) + sizeOf(to) < end) to++;
      if (scrolled && aimed !== undefined) {
        landed = false;
        if (Math.abs(offset - aimed) < 1) aimed = undefined;
      } else if (scrolled) {
        landed = true;
        for (let i = from; i <= to && landed; i++) landed = !sizes.has(keyOf(i));
      }
      windowFrom = Math.max(0, from - overscan);
      windowTo = Math.min(count - 1, to + overscan);
      for (let i = windowFrom; i <= windowTo; i++) indexes.add(i);
      scrolled = false;
      for (const index of options.keep?.() ?? []) {
        if (index >= 0 && index < count) indexes.add(index);
      }
      if (options.onEnd && to >= count - 1 - (options.endThreshold ?? 10) && endedAt !== count) {
        endedAt = count;
        queueMicrotask(() => options.onEnd?.());
      }
    }
    const next = [...indexes]
      .sort((a, b) => a - b)
      .map(index => ({
        index,
        key: keyOf(index),
        start: startOf(index),
        size: sizeOf(index),
        ...(index === foundIndex && { found: true as const }),
      }));
    const same =
      next.length === snapshot.length &&
      next.every((item, i) => {
        const was = snapshot[i];
        return (
          !!was &&
          item.key === was.key &&
          item.start === was.start &&
          item.size === was.size &&
          item.index === was.index &&
          item.found === was.found
        );
      });
    if (same) return false;
    snapshot = next;
    return true;
  }

  function update() {
    // A new count can leave the window as it was yet change the total size, which `size()` readers need.
    if (!compute() && total === notifiedTotal) return;
    notifiedTotal = total;
    if (foundIndex !== -1 && !snapshot.some(item => item.index === foundIndex)) foundIndex = -1;
    releaseSlots();
    find?.sync();
    for (const listener of Array.from(listeners)) listener();
  }

  function setFound(index: number) {
    if (foundIndex === index) return;
    foundIndex = index;
    if (compute()) for (const listener of Array.from(listeners)) listener();
  }

  const piecesOf = (index: number) => {
    const text = options.findable?.(index) ?? '';
    return typeof text === 'string' ? [text] : [...text];
  };

  // Slots hold the stand-ins' own text once they load, and plain text until then.
  function adopt(index: number) {
    if (find) return find.adopt(index);
    const own = slots.get(index);
    if (!own || index >= options.count()) return;
    const plain = piecesOf(index);
    own.forEach((slot, part) => {
      if (slot && slot.el.textContent !== plain[part]) slot.el.textContent = plain[part] ?? '';
    });
  }

  // Rows that left `items()` give their text back, also where a framework calls a ref with null
  // instead of running its cleanup.
  function releaseSlots() {
    if (!slots.size) return;
    const shown = new Set(snapshot.map(item => item.index));
    for (const [index, own] of slots) {
      if (shown.has(index)) continue;
      slots.delete(index);
      own.forEach((slot, part) => {
        if (slot) find?.restore(index, part, slot.el);
      });
    }
  }

  const host: FindableHost = {
    count: () => options.count(),
    pieces: piecesOf,
    horizontal: () => !!options.horizontal,
    scroller: () => scroller,
    items: () => snapshot,
    range: () => [windowFrom, windowTo],
    elements,
    slots,
    place(index) {
      layout();
      return { start: startOf(index) + margin() - offset, size: sizeOf(index) };
    },
    reveal(index) {
      foundIndex = index;
      // Our scroll keeps the row in place as the rows up to it measure (a far match lands on estimates).
      scrollTo(index, 'center', 'instant');
      // Already there, so the scroll didn't render it as found.
      if (!snapshot.some(item => item.found)) {
        foundIndex = -1;
        setFound(index);
      }
    },
  };

  function record(el: HTMLElement) {
    const index = measured.get(el);
    if (index === undefined) return;
    // The layout box, as a scale transform (an open animation) shrinks the rect but not the row.
    // jsdom has no layout, so a zero box falls back to the rect.
    const rect = el.getBoundingClientRect();
    const size = options.horizontal ? el.offsetWidth || rect.width : el.offsetHeight || rect.height;
    // A row at the size it already has (measured or estimated) moves nothing: without this, every
    // row that mounts at its estimate would rebuild the O(count) layout (UI SDK compares `sizes` only).
    if (!size) return;
    const key = keyOf(index);
    if (sizeOf(index) === size) {
      // Measured all the same, so a resize after a jump isn't taken for a first measure.
      sizes.set(key, size);
      return;
    }
    layout();
    // A row above the top that changes size would move what's in view, so the scroller moves with it.
    // Not a row measured for the first time after a jump: the jump put the scroller where it is.
    const above = !!scroller && startOf(index) + margin() < offset && !(landed && !sizes.has(key));
    const change = size - sizeOf(index);
    sizes.set(key, size);
    // Only the rows after this one move, so a measurement reads no keys.
    if (index < starts.length) {
      for (let i = index + 1; i < starts.length; i++) {
        starts[i] = (starts[i] ?? 0) + change;
      }
      total += change;
    }
    if (above && scroller) {
      if (options.horizontal) scroller.scrollLeft += change;
      else scroller.scrollTop += change;
      read();
      // Its own correction isn't a scroll, so a jump stays a jump.
      scrolled = false;
      if (target) target.at = offset;
    }
    update();
    // A row up to the target moved it (a far jump lands on estimates): scroll to it again, while
    // the index still holds its row (a search or sort ends it).
    if (target && keyOf(target.index) !== target.key) target = undefined;
    if (target && index <= target.index) scrollTo(target.index, target.align);
  }

  function scrollTo(index: number, align: VirtualAlign, behavior?: ScrollBehavior) {
    layout();
    if (!scroller || index < 0 || index >= starts.length) return;
    read();
    const start = startOf(index) + margin();
    const size = sizeOf(index);
    // The rows show below `scrollMargin`, like under a sticky header.
    let to = offset;
    if (align === 'start') to = start - margin();
    else if (align === 'end') to = start + size - viewport;
    else if (align === 'center') to = start + size / 2 - (viewport + margin()) / 2;
    else if (start < offset + margin()) to = start - margin();
    else if (start + size > offset + viewport) to = start + size - viewport;
    const end = options.horizontal
      ? scroller.scrollWidth - scroller.clientWidth
      : scroller.scrollHeight - scroller.clientHeight;
    const clamped = Math.max(0, Math.min(to, end));
    const smooth =
      behavior === 'smooth' ||
      (behavior !== 'instant' &&
        scroller.ownerDocument.defaultView?.getComputedStyle(scroller).scrollBehavior === 'smooth');
    // A smooth scroll is followed by `aimed` instead: its in-between offsets would end `target`.
    target = smooth ? undefined : { index, key: keyOf(index), align, at: offset };
    if (to === offset) return;
    scroller.scrollTo({ [options.horizontal ? 'left' : 'top']: Math.max(0, to), behavior });
    read();
    // The row it scrolled to stays where it put it as the rows above measure.
    scrolled = false;
    landed = false;
    aimed = smooth && Math.abs(offset - clamped) >= 1 ? clamped : undefined;
    if (target) target.at = offset;
    update();
    // The scroller clamped the scroll: its rows' box grows once the adapter renders `size()`.
    if (target && Math.abs(offset - Math.max(0, to)) > 1) retryWhenGrown();
  }

  // Next frame, scroll to the target again if the scroller's content grew meanwhile.
  function retryWhenGrown() {
    const view = scroller?.ownerDocument.defaultView;
    if (retry || !scroller || !view) return;
    const extent = () =>
      options.horizontal ? (scroller?.scrollWidth ?? 0) : (scroller?.scrollHeight ?? 0);
    const was = extent();
    retry = view.requestAnimationFrame(() => {
      retry = 0;
      if (target && extent() !== was) scrollTo(target.index, target.align);
    });
  }

  function read() {
    if (!scroller) return;
    const next = options.horizontal ? scroller.scrollLeft : scroller.scrollTop;
    scrolled ||= next !== offset;
    offset = next;
    // No more than the browser window shows: a popup's scroller is unbounded until it is
    // positioned, and its clientHeight would put every row in the window.
    // ponytail: a scroller taller than the browser window, scrolled by the page, shows no rows past
    // the first screen; reading the page's scroll too would lift that.
    const view = scroller.ownerDocument.defaultView;
    const screen = (options.horizontal ? view?.innerWidth : view?.innerHeight) || Infinity;
    viewport = Math.min(options.horizontal ? scroller.clientWidth : scroller.clientHeight, screen);
  }

  const api: Virtualizer = {
    items() {
      compute();
      return snapshot;
    },
    size() {
      layout();
      return total;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    connect(el, connectOptions = {}) {
      if (!el) return () => undefined;
      scroller = el;
      let connected = true;
      if (connectOptions.findable && options.findable) {
        void load().then(({ attachFindable }) => {
          if (!connected || find) return;
          find = attachFindable(host, connectOptions.layers ?? el);
          for (const index of slots.keys()) adopt(index);
        });
      }
      // Pressing or typing in the list ends the found row.
      const done = () => {
        if (foundIndex === -1) return;
        find?.release();
        setFound(-1);
      };
      el.addEventListener('pointerdown', done);
      el.addEventListener('keydown', done);
      const endAim = () => {
        aimed = undefined;
      };
      for (const type of aimEnds) {
        el.addEventListener(type, endAim, { capture: true, passive: true });
      }
      const onScroll = () => {
        read();
        if (target && Math.abs(offset - target.at) > 1) target = undefined;
        update();
      };
      // The page's scroll fires on the document, not on its scrolling element.
      const scrolls: HTMLElement | Document =
        el === el.ownerDocument.scrollingElement ? el.ownerDocument : el;
      scrolls.addEventListener('scroll', onScroll, { passive: true });
      const view = el.ownerDocument.defaultView;
      const box = view?.ResizeObserver ? new view.ResizeObserver(onScroll) : undefined;
      box?.observe(el);
      // The page's viewport is the window, which a ResizeObserver on <html> doesn't see.
      const page = scrolls !== el ? view : undefined;
      page?.addEventListener('resize', onScroll);
      onScroll();
      return () => {
        scrolls.removeEventListener('scroll', onScroll);
        page?.removeEventListener('resize', onScroll);
        el.removeEventListener('pointerdown', done);
        el.removeEventListener('keydown', done);
        for (const type of aimEnds) el.removeEventListener(type, endAim, { capture: true });
        box?.disconnect();
        connected = false;
        find?.detach();
        find = undefined;
        if (scroller !== el) return;
        if (retry) view?.cancelAnimationFrame(retry);
        retry = 0;
        target = undefined;
        scroller = undefined;
      };
    },
    measure(index, el) {
      if (!el) return () => undefined;
      const first = !measured.has(el);
      // A reused element that shows another row now.
      const before = measured.get(el);
      if (before !== undefined && before !== index && elements.get(before) === el) {
        elements.delete(before);
      }
      measured.set(el, index);
      elements.set(index, el);
      if (first) {
        const view = el.ownerDocument.defaultView;
        if (!resizes && view?.ResizeObserver) {
          resizes = new view.ResizeObserver(entries => {
            for (const entry of entries) {
              if (entry.target instanceof view.HTMLElement) resized.add(entry.target);
            }
            if (resizeFrame) return;
            resizeFrame = view.requestAnimationFrame(() => {
              resizeFrame = 0;
              const rows = [...resized];
              resized.clear();
              rows.forEach(record);
            });
          });
        }
        resizes?.observe(el);
      }
      record(el);
      return () => {
        const shown = measured.get(el);
        measured.delete(el);
        if (shown !== undefined && elements.get(shown) === el) elements.delete(shown);
        resizes?.unobserve(el);
      };
    },
    scrollToIndex(index, { align = 'auto', behavior } = {}) {
      scrollTo(index, align, behavior);
    },
    refresh() {
      dirty = true;
      read();
      // A move `prepend` couldn't finish, unless someone scrolled since.
      if (short) {
        const { to, at } = short;
        short = undefined;
        if (Math.abs(offset - at) <= 1) moveTo(to);
      }
      update();
      if (find) find.refresh();
      else for (const index of slots.keys()) adopt(index);
    },
    findableText(index, el, part = 0) {
      if (!el) return () => undefined;
      const own = slots.get(index) ?? [];
      const token = ++tokens;
      own[part] = { el, token };
      slots.set(index, own);
      adopt(index);
      return () => {
        // A ref that runs again with the same element in the same render keeps its text.
        queueMicrotask(() => {
          const list = slots.get(index);
          if (list?.[part]?.token !== token) return;
          list[part] = undefined;
          if (!list.some(Boolean)) slots.delete(index);
          find?.restore(index, part, el);
        });
      };
    },
    reset() {
      sizes.clear();
      api.refresh();
    },
    prepend() {
      const first = snapshot.find(item => item.start + item.size > offset - margin());
      if (first) held = { key: first.key, start: first.start, offset, count: starts.length };
      // The browser's own scroll anchoring would move the scroller by the rows too, after ours:
      // off until the rows are in (two frames).
      const el = scroller;
      const view = el?.ownerDocument.defaultView;
      if (!el || !view) return;
      const was = el.style.getPropertyValue('overflow-anchor');
      el.style.setProperty('overflow-anchor', 'none');
      view.requestAnimationFrame(() =>
        view.requestAnimationFrame(() => {
          if (was) el.style.setProperty('overflow-anchor', was);
          else el.style.removeProperty('overflow-anchor');
        }),
      );
    },
  };
  return api;
}
