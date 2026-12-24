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
      // 3 popup boxes + 4 viewport reads: @floating-ui/dom 1.8.1 reads `html.offsetWidth` (scrollbar
      // gutter) in `getViewportRect`, once per `detectOverflow` (flip twice, shift, size).
      offsetWidth: 7,
      offsetHeight: 3,
      requestAnimationFrame: 2,
      getComputedStyle: 53,
      labels: 1,
      // The options keep their document order (`createOrder`), so opening sorts none.
      compareDocumentPosition: 0,
      // Two of them: the content renders its list attributes once its bind knows no List is inside.
      getAttribute: 76,
      // Gap: focusing into the content (`focusIn` in primitives/select/selectPrimitive.ts) looks
      // for an `[autofocus]` element, its tab stops and its first option with selectors over the
      // whole content, which jsdom walks node by node: 66 at 10 options, 516 at 100.
      nextNode: { base: 16, perItem: 5 },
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
      // The direction, and the visibility of the option a key lands on: roving focus walks from
      // the focused item only as far as the step goes.
      getComputedStyle: 60,
    },
  },
  'popover.open': {
    measures: 'Work done when a popover opens on a click and settles.',
    why: 'Opening positions the popup: the trigger and popup boxes and a few style reads, not a frame loop.',
    counts: {
      getBoundingClientRect: 13,
      // 3 popup boxes + 4 viewport reads: @floating-ui/dom 1.8.1 reads `html.offsetWidth` (scrollbar
      // gutter) in `getViewportRect`, once per `detectOverflow` (flip twice, shift, size).
      offsetWidth: 7,
      offsetHeight: 3,
      requestAnimationFrame: 2,
      getComputedStyle: 41,
      getAttribute: 48,
    },
  },
  'tooltip.focus': {
    measures: 'Work done when keyboard focus opens a tooltip and it settles.',
    why: 'Moving focus along a toolbar opens a tooltip on every key, so each open positions once.',
    counts: {
      getBoundingClientRect: 12,
      // 3 popup boxes + 4 viewport reads: @floating-ui/dom 1.8.1 reads `html.offsetWidth` (scrollbar
      // gutter) in `getViewportRect`, once per `detectOverflow` (flip twice, shift, size).
      offsetWidth: 7,
      offsetHeight: 3,
      requestAnimationFrame: 1,
      getComputedStyle: 41,
      getAttribute: 40,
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
      compareDocumentPosition: 0,
      getComputedStyle: 70,
      // The agent registry names the changed tabs, and the panel that binds looks for its stops.
      getAttribute: 780,
      // Not ours: the panel that shows looks for focusable content with a `:not()` selector
      // (`holdsFocusable` in behaviors/tabbable.ts), which jsdom's selector engine answers by
      // walking the whole document; a browser walks the panel. 421 at 10 tabs, 2220 at 100.
      nextNode: { base: 221, perItem: 20 },
    },
  },
  'toolbar.arrow-key': {
    measures: 'Work done by 10 ArrowRight presses in a toolbar.',
    why: 'Moving the stop changes two items. Roving focus sorted every item on each key.',
    counts: {
      requestAnimationFrame: 0,
      getBoundingClientRect: 0,
      getAttribute: 10,
      // The order is kept, and a key checks only the item it lands on.
      compareDocumentPosition: 0,
      getComputedStyle: 70,
    },
  },
  'timeline.arrow-key': {
    measures: 'Work done by 10 ArrowDown presses in a timeline.',
    why: 'A long activity feed has hundreds of events, so a key that reached every event would grow with the feed.',
    counts: {
      requestAnimationFrame: 0,
      getBoundingClientRect: 0,
      getAttribute: 10,
      compareDocumentPosition: 0,
      getComputedStyle: 60,
    },
  },
  'accordion.mount': {
    measures: 'Work done while a long accordion mounts and settles.',
    why: 'Each item put every item in order again as it mounted, so mounting grew with the square of the item count. Upstream sorts once, after the last item mounts.',
    counts: {
      // Roving focus puts the items in order once, when the accordion connects: a sort of under
      // 16 items, or one walk of the items' subtree for more (34 steps at 10 items, 304 at 100),
      // the one sort mounting needs (upstream allows one).
      compareDocumentPosition: 9,
      nextNode: { base: 4, perItem: 3 },
    },
  },
  'accordion.toggle': {
    measures: 'Work done by opening one item of a long accordion.',
    why: 'Opening an item changes that item. Every item hearing the panels change, or a sort of the items, makes a long accordion pay for its length on each open.',
    counts: {
      requestAnimationFrame: 0,
      getBoundingClientRect: 1,
      // Roving focus keeps the order, and the agent registry names the accordion from its first
      // trigger's row, not every trigger's.
      compareDocumentPosition: 0,
      getAttribute: 90,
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
      // The agent registry names the tree once, reading its own parts' roles, not every row's.
      getAttribute: 38,
    },
  },
} satisfies Record<string, Budget>;
