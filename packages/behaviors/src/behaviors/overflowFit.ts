// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// The items of a row that fit, the rest folded into "+N" or "…".
// Tags in a cell, a path's middle segments, a combobox's chips. Widths come from a
// ResizeObserver, which reports them after layout, so nothing is measured by forcing layout,
// and an item that's hidden keeps the width it last had. Decisions are a pure function of
// those widths.
// Ours: lifted out of combobox-chips.ts (`chipsThatFit`, `bindChipsOverflow`) so any row can
// use it; adds the side items fold from (`end`, `start`, `middle`), a minimum, a tolerance, and
// in `middle` the rule that folding never makes the row wider (DS ParameterPath, AS-1205); `keep`
// (elements that always stay, measured), and a hidden row (no width) keeps its last decision.

/**
 * Which items fold into the overflow part: the last ones (`end`), the first ones (`start`), or
 * the ones between the first and the last (`middle`).
 * @experimental
 */
export type OverflowFrom = 'end' | 'start' | 'middle';

/**
 * What `itemsThatFit` decides from.
 * @experimental
 */
export interface ItemsThatFitInput {
  /** The row's content width, in pixels. */
  available: number;
  /** The gap between the row's children, in pixels. */
  gap: number;
  /** Each item's width in order, or undefined when it has never been measured. */
  widths: readonly (number | undefined)[];
  /** The overflow part's width. */
  overflow: number;
  /** Something else that stays in the row, like a combobox's input: its minimum width. */
  reserve?: number;
  /** Which items fold. Defaults to `end`. */
  from?: OverflowFrom;
  /** How many items stay however narrow the row gets. Defaults to 0, or 2 in `middle`. */
  min?: number;
  /** Pixels a row may be over and still fit, so sub-pixel rounding can't flip it. Defaults to 0. */
  tolerance?: number;
}

const sum = (widths: readonly (number | undefined)[]) =>
  widths.reduce<number>((total, width) => total + (width ?? 0), 0);

/**
 * The indices of the items that show, in order: all of them when everything fits. An item never
 * measured, like one just added while others are folded, shows when everything before it fits,
 * so it can be measured (`end` only; the other sides fold measured rows).
 * @experimental
 */
export function itemsThatFit({
  available,
  gap,
  widths,
  overflow,
  reserve,
  from = 'end',
  min = from === 'middle' ? 2 : 0,
  tolerance = 0,
}: ItemsThatFitInput): number[] {
  const all = widths.map((_, index) => index);
  // The row's width with these items and, when `folded`, the overflow part.
  const width = (shown: readonly (number | undefined)[], folded: boolean) => {
    const children = shown.length + (folded ? 1 : 0) + (reserve === undefined ? 0 : 1);
    return sum(shown) + (folded ? overflow : 0) + (reserve ?? 0) + gap * Math.max(children - 1, 0);
  };
  const fits = (shown: readonly (number | undefined)[], folded: boolean) =>
    width(shown, folded) <= available + tolerance;
  const floor = Math.min(min, widths.length);

  if (from === 'middle') {
    if (widths.length <= floor || fits(widths, false)) return all;
    const head = Math.ceil(floor / 2);
    let kept = [...all];
    // Drop the middle item nearest the center until the rest fit, keeping `floor` items.
    while (
      kept.length > floor &&
      !fits(
        kept.map(index => widths[index]),
        true,
      )
    ) {
      const middle = kept.slice(head, kept.length - (floor - head));
      if (!middle.length) break;
      const drop = middle[Math.floor((middle.length - 1) / 2)];
      kept = kept.filter(index => index !== drop);
    }
    // Folding that doesn't make the row narrower can't help: keep the whole row.
    const folded = width(
      kept.map(index => widths[index]),
      true,
    );
    return folded + tolerance >= width(widths, false) ? all : kept;
  }

  const ordered = from === 'start' ? [...widths].reverse() : widths;
  const unknown = ordered.indexOf(undefined);
  const measured = unknown === -1 ? ordered.length : unknown;
  let count = 0;
  if (unknown === -1 && fits(ordered, false)) {
    count = ordered.length;
  } else {
    while (count < measured && fits(ordered.slice(0, count + 1), true)) count++;
    if (unknown !== -1 && count === measured) count = measured + 1;
    count = Math.max(count, floor);
  }
  return from === 'start' ? all.slice(all.length - count) : all.slice(0, count);
}

/**
 * How `bindOverflowFit` watches a row.
 * @experimental
 */
export interface BindOverflowFitOptions {
  /** The items, in order. Hidden items keep the width they last had. */
  items: () => readonly Element[];
  /** The overflow part. Measure it at its widest ("+99"), so the space it needs never undershoots. */
  overflow?: () => Element | null | undefined;
  /** The minimum width of something else that stays in the row, read as it decides. */
  reserve?: () => number | undefined;
  /** Elements that always stay in the row, like a method badge: measured, and added to `reserve`. */
  keep?: () => readonly Element[];
  /** Which items fold. Defaults to `end`. */
  from?: OverflowFrom;
  /** How many items stay however narrow the row gets. */
  min?: number;
  /** Pixels a row may be over and still fit. */
  tolerance?: number;
  /** Called with the indices that show, or `null` when all of them fit. */
  report: (visible: number[] | null) => void;
  /** Runs `listener` when the items may have changed; returns its cleanup. */
  subscribe?: (listener: () => void) => () => void;
}

/**
 * Watches a row and reports which items fit, after each layout that changes a width. Observe a
 * box whose width doesn't follow its content (`width: 100%`), or folding feeds back into the
 * width it decides from. Returns its cleanup.
 * @experimental
 */
export function bindOverflowFit(container: Element, options: BindOverflowFitOptions) {
  if (typeof ResizeObserver === 'undefined') {
    return () => undefined;
  }
  const widths = new WeakMap<Element, number>();
  const observed = new Set<Element>();
  let available = 0;
  let frame = 0;

  // Decides in the next frame, after this one's layout, and writes nothing here.
  const schedule = () => {
    if (!frame) {
      frame = requestAnimationFrame(decide);
    }
  };
  const observer = new ResizeObserver(entries => {
    for (const entry of entries) {
      if (entry.target === container) {
        available = entry.contentBoxSize?.[0]?.inlineSize ?? entry.contentRect.width;
        continue;
      }
      const width = entry.borderBoxSize?.[0]?.inlineSize ?? entry.contentRect.width;
      // A hidden item reports nothing, and keeps the width it had.
      if (width > 0) {
        widths.set(entry.target, width);
      }
    }
    schedule();
  });

  function observe() {
    const overflow = options.overflow?.();
    const current = new Set<Element>([
      container,
      ...(overflow ? [overflow] : []),
      ...(options.keep?.() ?? []),
      ...options.items(),
    ]);
    for (const el of current) {
      if (!observed.has(el)) {
        observer.observe(el, { box: 'border-box' });
      }
    }
    for (const el of observed) {
      if (!current.has(el)) {
        observer.unobserve(el);
      }
    }
    observed.clear();
    for (const el of current) {
      observed.add(el);
    }
  }

  function decide() {
    frame = 0;
    // A row that's hidden (no width) keeps its last decision until it shows again.
    if (available <= 0) return;
    const list = options.items();
    const overflow = options.overflow?.();
    const kept = options.keep?.();
    const reserve = options.reserve?.();
    const visible = itemsThatFit({
      available,
      gap: parseFloat(getComputedStyle(container).columnGap) || 0,
      widths: list.map(el => widths.get(el)),
      overflow: (overflow && widths.get(overflow)) ?? 0,
      reserve:
        kept?.length || reserve !== undefined
          ? (reserve ?? 0) + (kept ?? []).reduce((total, el) => total + (widths.get(el) ?? 0), 0)
          : undefined,
      from: options.from,
      min: options.min,
      tolerance: options.tolerance,
    });
    options.report(visible.length >= list.length ? null : visible);
  }

  observe();
  // Items come and go with the value.
  let seen = options.items();
  const unsubscribe = options.subscribe?.(() => {
    const next = options.items();
    if (next.length === seen.length && next.every((el, index) => el === seen[index])) {
      return;
    }
    seen = next;
    observe();
    schedule();
  });
  return () => {
    unsubscribe?.();
    observer.disconnect();
    cancelAnimationFrame(frame);
  };
}
