// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// Every count gate's budget, with why it is what it is. The gates are in counts.test.ts. A number
// is the same at every item count, so work that grows with the count fails at the larger one; a
// `{ base, perItem, perPair }` bound is work known to grow, a gap to close. Measured in jsdom
// through `mount` on 2026-12-09: `PERF_REPORT=1 npx rstest run src/tests/perf` prints every
// count. In jsdom the testing kit's `checkVisibility` stand-in reads a computed style per
// ancestor, so `getComputedStyle` counts visibility checks too.
import type { Bound } from './counts';

type Budget = { measures: string; why: string; counts: Record<string, Bound> };

export const budgets = {
  'menu.arrow-key': {
    measures: 'Work done by 10 ArrowDown presses in an open menu.',
    why: 'Moving the highlight changes two items. Sorting every item on each key made long menus lag, and nothing inside a popup can move it, so a key wakes no positioning.',
    counts: {
      compareDocumentPosition: 0,
      requestAnimationFrame: 0,
      getBoundingClientRect: 0,
      // Visibility checks of the items a key steps past, and keeping the highlight in view.
      getComputedStyle: 130,
      getAttribute: 30,
    },
  },
  'select.arrow-key': {
    measures: 'Work done by 10 ArrowDown presses in an open select.',
    why: 'Moving the highlight changes two options. Work that grows with the options makes a long select lag on every key.',
    counts: {
      compareDocumentPosition: 0,
      requestAnimationFrame: 0,
      getBoundingClientRect: 0,
      getComputedStyle: 10,
      getAttribute: 30,
    },
  },
  'select.open': {
    measures: 'Work done when a closed select opens on Enter and settles.',
    why: 'Opening positions the popup once (the trigger and the popup boxes, a few frames) and highlights one option. Upstream reads back no option on open.',
    counts: {
      getBoundingClientRect: 12,
      offsetWidth: 3,
      offsetHeight: 3,
      requestAnimationFrame: 2,
      getComputedStyle: 53,
      labels: 1,
      // Gaps: opening orders the options (one comparison and six walk steps an option) and reads
      // two attributes back per option. 9, 78 and 112 at 10 options; 99, 618 and 292 at 100.
      compareDocumentPosition: { perItem: 1 },
      nextNode: { base: 18, perItem: 6 },
      getAttribute: { base: 92, perItem: 2 },
    },
  },
  'listbox.arrow-key': {
    measures: 'Work done by 10 ArrowDown presses in a listbox.',
    why: 'Moving the highlight changes two options, at any list length.',
    counts: {
      compareDocumentPosition: 0,
      requestAnimationFrame: 0,
      getBoundingClientRect: 0,
      getAttribute: 10,
      // Gap: roving focus filters every item by `checkVisibility` on each key (`reachable` in
      // behaviors/rovingFocus.ts), 46 style reads a key at 10 options and 496 at 100. In a browser
      // each check is a style read too.
      getComputedStyle: { perItem: 50 },
    },
  },
  'popover.open': {
    measures: 'Work done when a popover opens on a click and settles.',
    why: 'Opening positions the popup: the trigger and popup boxes and a few style reads, not a frame loop.',
    counts: {
      getBoundingClientRect: 13,
      offsetWidth: 3,
      offsetHeight: 3,
      requestAnimationFrame: 2,
      getComputedStyle: 41,
      getAttribute: 64,
    },
  },
  'tooltip.focus': {
    measures: 'Work done when keyboard focus opens a tooltip and it settles.',
    why: 'Moving focus along a toolbar opens a tooltip on every key, so each open positions once.',
    counts: {
      getBoundingClientRect: 12,
      offsetWidth: 3,
      offsetHeight: 3,
      requestAnimationFrame: 1,
      getComputedStyle: 41,
      getAttribute: 54,
    },
  },
  'popup.idle': {
    measures: 'Work done by an open popover or tooltip over 10 settles with nothing happening.',
    why: 'Positioning follows resizes and scrolls instead of polling frames, so an idle open popup reads no layout and asks for no frame.',
    counts: {
      requestAnimationFrame: 0,
      getBoundingClientRect: 0,
      offsetWidth: 0,
      offsetHeight: 0,
      getComputedStyle: 0,
      getAttribute: 0,
    },
  },
  'tabs.arrow-key': {
    measures: 'Work done by 10 ArrowRight presses in a tab list, after the first switch.',
    why: 'Moving the stop changes two tabs and two panels. Roving focus sorted every tab on each key, and every tab and panel heard each switch.',
    counts: {
      requestAnimationFrame: 10,
      getBoundingClientRect: 20,
      // Gaps: roving focus sorts every tab on each key (`ordered` in behaviors/rovingFocus.ts) and
      // checks each one's visibility (`reachable`), every tab and panel recomputes on a switch,
      // and something walks the list. 1170, 550, 2517 and 421 at 10 tabs; 12870, 5950, 18720 and
      // 2220 at 100. Upstream: no sort, and only the parts a switch changes.
      compareDocumentPosition: { perItem: 130 },
      getComputedStyle: { perItem: 60 },
      getAttribute: { base: 1000, perItem: 180 },
      nextNode: { base: 250, perItem: 20 },
    },
  },
  'toolbar.arrow-key': {
    measures: 'Work done by 10 ArrowRight presses in a toolbar.',
    why: 'Moving the stop changes two items. Roving focus sorted every item on each key.',
    counts: {
      requestAnimationFrame: 0,
      getBoundingClientRect: 0,
      getAttribute: 10,
      // Gaps: the sort and the visibility checks of `ordered` and `reachable` in
      // behaviors/rovingFocus.ts on each key: 27 and 47 a key at 10 items, 297 and 497 at 100.
      compareDocumentPosition: { perItem: 30 },
      getComputedStyle: { perItem: 50 },
    },
  },
  'timeline.arrow-key': {
    measures: 'Work done by 10 ArrowDown presses in a timeline.',
    why: 'A long activity feed has hundreds of events, so a key that reached every event would grow with the feed.',
    counts: {
      requestAnimationFrame: 0,
      getBoundingClientRect: 0,
      getAttribute: 10,
      // Gaps: as for a toolbar, the roving sort and visibility checks.
      compareDocumentPosition: { perItem: 30 },
      getComputedStyle: { perItem: 50 },
    },
  },
  'accordion.mount': {
    measures: 'Work done while a long accordion mounts and settles.',
    why: 'Each item put every item in order again as it mounted, so mounting grew with the square of the item count. Upstream sorts once, after the last item mounts.',
    counts: {
      nextNode: 4,
      // Gap: the items are put in order again as each one mounts, n²/2 comparisons: 64 at 10
      // items, 5059 at 100.
      compareDocumentPosition: { perItem: 2, perPair: 0.5 },
    },
  },
  'accordion.toggle': {
    measures: 'Work done by opening one item of a long accordion.',
    why: 'Opening an item changes that item. Every item hearing the panels change, or a sort of the items, makes a long accordion pay for its length on each open.',
    counts: {
      requestAnimationFrame: 0,
      getBoundingClientRect: 1,
      // Gaps: the open sorts the items for roving focus, and every item's parts recompute:
      // 27 and 264 at 10 items, 297 and 1884 at 100.
      compareDocumentPosition: { perItem: 3 },
      getAttribute: { base: 80, perItem: 19 },
    },
  },
  'tree.mount': {
    measures: 'Work done while a long tree, two files in each folder, mounts and settles.',
    why: 'Putting every item in order again as each one mounted made mounting a long tree quadratic.',
    counts: { compareDocumentPosition: 0, nextNode: 4 },
  },
  'tree.expand': {
    measures: 'Work done by expanding the last folder of a long tree.',
    why: 'Expanding changes the folder and its two items. Upstream once bumped a version every item heard, so every item wrote its position again.',
    counts: {
      compareDocumentPosition: 0,
      nextNode: 0,
      requestAnimationFrame: 0,
      getBoundingClientRect: 1,
      // Gap: every item's parts recompute on an expand: 184 at 10 folders, 1444 at 100.
      getAttribute: { base: 40, perItem: 15 },
    },
  },
} satisfies Record<string, Budget>;
