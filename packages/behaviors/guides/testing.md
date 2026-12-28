<!-- // Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified. -->
# Testing

`@wallarm-org/behaviors/testing` tests a primitive with no framework, drives it with a person's input in the order a browser sends it, and holds it to its WAI-ARIA pattern, the server and right-to-left text. Every helper reports every problem it finds, not the first.

| You built | Test with |
| --- | --- |
| A primitive | `mount` with `keys`, `type`, `click`, `hover`, `drag`; then `checkPattern`, `checkServer` and `checkDirection` |
| A component on a primitive | Testing Library for what you wired, then `checkComponent` (names, test ids, analytics, conventions, pattern, server, direction in one call) |
| An interface from existing parts | Testing Library for names, values and callbacks. The parts are tested already: don't run `checkPattern` on them |
| Popups, layout, focus moving between fields | Also a real browser |

## Test a Primitive

`mount(primitive, options, markup)` renders the primitive's slots from markup: each tag named after a slot becomes that part, and its attributes are the part's props. It's wired the way `createParts` wires it — attributes, handlers, presses, presence, `bind`/`update` — and the instance connects, so the agent bridge sees it too.

```ts title="toggleGroup.test.ts"
import { expect, it } from '@rstest/core';
import { toggleGroup } from '@wallarm-org/behaviors';
import { checkDirection, checkPattern, checkServer, mount } from '@wallarm-org/behaviors/testing';

const markup =
  '<root aria-label="Format"><item value="b">Bold</item><item value="i">Italic</item></root>';

it('arrows move between items and Space presses one', async () => {
  const view = mount(toggleGroup, { multiple: true }, markup);
  try {
    await view.keys('Tab', 'ArrowRight', 'Space');
    expect(view.state.value).toEqual(['i']);
    expect(view.changes.at(-1)).toMatchObject({
      key: 'value',
      reason: 'item-press',
      source: 'keyboard',
    });
    await checkPattern(view.root, 'toggle-group');
  } finally {
    view.unmount();
  }
});

it('renders on the server and follows the reading direction', async () => {
  checkServer(toggleGroup, { multiple: true }, markup);
  await checkDirection(toggleGroup, { multiple: true }, markup);
});
```

- `view.root` is the first element of the markup; `view.part('item', 'i')` finds another part by slot and key. It returns `HTMLElement | undefined`, so read it with `?.`. `view.click`, `hover` and `drag` take an element or the part's name: `view.click('item:i')`. `view.drag(target, { to: 'item:b' })` drags onto another part or element, `view.drag(target, { by: { x, y } })` by a distance. The kit's `click`, `hover` and `drag` act at the middle of the element's box (`mount` gives parts boxes): stub `getBoundingClientRect` for an exact point. `hover` leaves the element the last `hover` rested on, as a browser does; `hover(document.body)` moves the pointer off.
- `view.state`, `view.api`, `view.changes` and `view.announced` (what a screen reader heard) read the result. Each change is what `observe` reports: `key`, `value`, `previous`, `reason`, `source`, the component and its `label`. `view.changes` holds every step; `view.settled` one change per interaction a commit settles, like a slider's drag.
- `view.keys('Tab', 'Shift+Tab', 'Space', 'ArrowDown')` presses keys on the focused element; Tab follows tab order. Focus a field before `view.type('…')`. `await view.settle()` waits for what the primitive scheduled (microtasks, a timer and two frames) before you read delayed work, like an announcement.
- `view.asAgent(run)` runs `run` as an agent: its changes report `source: 'agent'`.
- `view.rerender(options)` renders again with new options, like a parent's next render: test options that change later, above all disabled to enabled. Always `unmount`.
- `partAttrs(instance, slot, props?)`, `partState` and `partPresent` read a part's attributes, the state its render function gets and whether it renders, with no DOM: `partAttrs(tabs.create({ defaultValue: 'a' }, 'tabs'), 'trigger', { value: 'a' })`.
- `checkServer` creates the primitive with no DOM, clock or randomness and renders every part's attributes from state alone; it returns the markup. `checkDirection` checks that in right-to-left text ArrowLeft does what ArrowRight does in left-to-right, with only `dir` on the page.

## Check a Pattern

`checkPattern(element, pattern)` checks roles, required states, names and id references, one tab stop per composite, then drives the pattern's keys from the focused element: arrows by `aria-orientation` (swapped right to left), Home and End, typeahead, Escape, Enter and Space. After every key, focus must not fall to the body or into `aria-hidden` or `inert` content. Patterns are the APG's names: `listbox`, `menu`, `menubar`, `tabs`, `radio-group`, `toolbar`, `tree`, `dialog`, `alertdialog`, `disclosure`, `accordion`, `combobox`, `slider`, `spinbutton`, `switch`, `checkbox`, `tooltip`, `window-splitter` (a focusable `separator`: name, `aria-valuenow`, `aria-controls` on the primary pane, arrows that move it, and Home, End and Enter when it has them), `grid` (cells in rows, one tab stop, arrows in two dimensions, Home and End in a row, Control+Home and Control+End) and `toggle-group`.

Open a menu, dialog or tooltip before checking it, and give a menu safe items: its check presses Enter on one. A trigger finds its popup through `aria-controls`; when no part of yours names it so (a context menu's area, a thumbnail that opens a viewer), `spec.pattern` finds none: check the open popup itself, `checkPattern(screen.getByRole('menu'), 'menu')`. It is stricter than the APG in a few places (Home and End are required in a listbox, tabs and a toolbar); pass `exempt: STRICTER_THAN_APG` to follow the APG's letter. `patternProblems` returns the list instead of throwing.

## Check a Component

`checkComponent(render, spec)` is the one call a component outside the design system owes. It renders through your `render(extra)` — spread `extra` on the component and return its root — so it needs no framework or runner, and checks:

- `name` — every control has an accessible name;
- `testid` — the root has `data-testid` set to the kebab name and every inner test id starts with it and `--`, no two elements share one and every control has one;
- `analytics` — `data-analytics-id` lands on the control, on a composite's container, or on a `role="group"` root of several controls (a field and its buttons, like a stepper, put it on the field). A root that only wraps one control (a splitter's separator, an inline edit's preview, a picker's trigger) is not a target: the consumer puts analytics on that control's part, as on the DS `SliderThumb`, so the render spreads `data-testid` on the root and the rest of `extra` on that part;
- `conventions` — no `dark:` class, no arbitrary or palette color, no inline style but CSS variables and the position and size styles behaviors writes itself (grid placement goes in a variable a class reads, `[grid-column:var(--x)]`), and a kebab-case `data-slot` on the root;
- `pattern` with `spec.pattern`; `server` and `direction` with `spec.primitive` (a `fixture(primitive, options, markup, keys)`). Leave out `keys` when it answers no horizontal keys, or is LTR only (slider): `direction` is then skipped. Where a shipped primitive keeps the DS keys, its page says how `pattern` passes: a horizontal slider takes `exempt: ['ArrowUp should', 'ArrowDown should']`, a tree passes in flat mode (`items`) only.
- `parts` with `spec.parts`: each exported part but the root, by name, rendered inside the root as a consumer writes it (`RatingStar: (root, part) => …`), spreading `root` on the root and `part` on the part. Each must forward `data-analytics-id`, `className` and `ref` to an element with a `data-slot`, a test id derived from the root's, and classes of its own; the root must take `className` and `ref` too. An empty `spec.parts` is skipped, as none is.

Check a component that opens both closed and open: the popup's parts count, in a `Portal` too. When a render opens a modal or a menu, pass Testing Library's `cleanup` as `spec.cleanup`: what stays open makes the fixture and each part's render inert. It reports instead of throwing: `report.ok`, `report.problems` and `formatReport(report)`, one `PASS|FAIL|SKIP <check>` line each. [Build a Component](build-a-component.md) ends with a full example. In the design-system repo, `pnpm check:component <path>` runs these tests, `compiler:audit`, Oxlint and Oxfmt and, when Storybook runs, axe on the component's stories in a real browser. An axe step marked SKIP checked nothing: its line says what is missing.

## Break It on Purpose

A test that still passes with the behavior removed tests nothing. For each key behavior of a new component, break it — return early from a handler, skip a `register`, drop an attribute — run the tests, confirm one fails, then restore the file. Report how many breaks your tests caught. For a composite, test both arrow directions, that exactly one item is tabbable, Space and Enter, and every state attribute you set.

## Leaks

`trackLeaks()` counts the window and document listeners, animation frames, observers and open layers a component holds; `leaked(before, after)` lists what grew, like `['window keydown: +1']`. Run a few warm-up cycles first, since some listeners are shared and set up once. With fake timers, start it after them.

```ts
import { leaked, trackLeaks } from '@wallarm-org/behaviors/testing';

export function leaksOf(openAndClose: () => void) {
  const track = trackLeaks();
  openAndClose();
  const before = track.read();
  for (let i = 0; i < 200; i++) openAndClose();
  const leaks = leaked(before, track.read());
  track.restore();
  return leaks;
}
```

## Development Warnings

Development builds warn with a code (`WDS-B…`, listed in `DEV_CODES`) when a part has no name, a change's event isn't one its reason lists, a change callback prevents the event instead of canceling the change, a part can't take focus the way its slot says, or an api is called before it can act. `collectNameWarnings()` returns a drain of the name, reason, prevented-change and focus warnings; the setup file below fails a test that left any.

## jsdom

`mount` fills what jsdom lacks itself (animations, visibility, hit testing, popovers). A test that renders parts with React needs one setup file, registered with `setupFiles` in the runner's config: the warnings check, Testing Library's `cleanup` (rstest doesn't run it by itself) and the stubs.

```ts title="setup.ts"
import { afterEach, expect } from '@rstest/core';
import { cleanup } from '@testing-library/react';
import { collectNameWarnings } from '@wallarm-org/behaviors/testing';

const drain = collectNameWarnings();
const later = globalThis.setTimeout;

afterEach(async () => {
  // The name check runs a task after mount: wait one before unmounting.
  await new Promise(resolve => later(resolve));
  const warnings = drain();
  cleanup();
  expect(warnings).toEqual([]);
});

Element.prototype.getAnimations ??= () => [];
Element.prototype.scrollIntoView ??= () => undefined;
Element.prototype.checkVisibility ??= () => true;
// A drag on createAutoScroll reads what's under the pointer and scrolls the window.
Element.prototype.scrollBy ??= () => undefined;
window.scrollBy = () => undefined;
document.elementsFromPoint ??= () => [];
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
```

**Who caused a change.** Testing Library and `user-event` send events the browser doesn't trust, so `details.source` reads `'programmatic'`. To assert `'mouse'` or `'keyboard'` on a React component, press with `click(el)` or `keys(document, ['ArrowRight'])` from `@wallarm-org/behaviors/testing`, inside `act`.

Some state arrives a moment after a render or an event, like an icon button's name from its tooltip, or focus moving into a menu that opened on a press: wait with `await settle()` from `@wallarm-org/behaviors/testing` (inside `act` in React), or query with `findByRole`. Under fake timers, `settle` and the kit's `click`, `keys`, `hover` and `drag` run only the microtasks: advance the clock for a timer or a frame. Pin the platform for shortcut labels with `setPlatform('apple' | 'other')`.

jsdom computes names without layout: a count or badge in a `<span>` inside a named control joins the text with no space (`High12`), where a browser puts one between flex items (`High 12`). Put `{' '}` before the count, so both read `High 12`.

Check in a real browser what jsdom can't show: placement, layout, scrolling, a key that moves focus so the next typed character lands in another field. Tab through the whole interface once and confirm every control is reachable and named.
