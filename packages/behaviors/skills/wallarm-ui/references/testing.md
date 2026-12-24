<!-- // Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified. -->
# Test it

`@wallarm-org/behaviors/testing` checks keyboard behavior, focus, ARIA, names, test ids, analytics attributes, server output and reading direction. The full page is [Testing](../../../docs/guides/testing.md) (`node_modules/@wallarm-org/behaviors/docs/guides/testing.md`).

Test what you built, not what is already tested: for an interface, check that the right components are wired with names, values and callbacks; for a new component, check every key and state.

Wiring includes what a person does with the keyboard: press Space on every switch or checkbox you placed, not just one, and check that closing a dialog or menu returns focus where it should. Press each button in every dialog, Cancel as well as the confirming one. Submit each required field empty. Assert every button's name in the page's own markup, and assert that state attributes you don't set, like `aria-disabled`, are absent. Tests that pass on a broken page don't count.

## Which tool for what

| You built | Test with |
| --- | --- |
| An interface from DS components | Testing Library for what you wired (names, values, callbacks, what submits). DS components are tested already: don't run `checkPattern` on them. |
| A component on a behaviors primitive | Testing Library for what the spec decided, then `checkComponent`, then the [agent test](agent-ready.md#prove-it-with-a-test). |
| A primitive of your own | `mount` with `keys`, `type`, `click`, `hover` and `drag`; then `checkPattern`, `checkServer` and `checkDirection`. |
| Anything with popups, layout or focus moving between fields | Also a real browser. |

## Check a component

`checkComponent(render, spec)` is the one call a component on behaviors owes. It renders through your function with a `data-testid` and a `data-analytics-id`, and reports, without throwing:

- `name`: every control has an accessible name;
- `testid`: the root's test id is the kebab name, and every inner one starts with it and `--`, no two elements share one and every control has one;
- `analytics`: `data-analytics-id` lands on the control, a composite's container, or a `role="group"` root of several controls (a field and its buttons, like a stepper, put it on the field). A root that only wraps one control (a splitter's separator, an inline edit's preview, a picker's trigger) is not a target: the consumer puts analytics on that control's part, as on the DS `SliderThumb`, so the render spreads `data-testid` on the root and the rest of `extra` on that part;
- `conventions`: no `dark:` class, no arbitrary or palette color (`bg-red-500`, `text-white`), no inline style beyond CSS variables and the position and size styles behaviors writes (grid placement goes in a variable a class reads, `[grid-column:var(--x)]`), a kebab-case `data-slot` on the root;
- `pattern` with `spec.pattern`; `server` and `direction` with `spec.primitive`, a `fixture(primitive, options, markup, keys)`. Leave out `keys` when it answers no horizontal keys, or is LTR only (slider): `direction` is then skipped. Where a shipped primitive keeps the DS keys, its page says how `pattern` passes: a horizontal slider takes `exempt: ['ArrowUp should', 'ArrowDown should']`, a tree passes in flat mode (`items`) or with `navigation="apg"` only.
- `parts` with `spec.parts`: each exported part but the root, rendered inside the root as a consumer writes it. Each forwards `data-analytics-id`, `className` and `ref` to an element with a `data-slot`, a derived test id and recipe classes, and the root takes `className` and `ref` too. A compound component lists every part; the report says `SKIP parts` when it lists none.

Check a component that opens both closed and open: the popup's parts count, in a `Portal` too. When a render opens a modal or a menu, pass Testing Library's `cleanup` as `spec.cleanup`: what stays open makes the fixture and each part's render inert.

A rating on the shipped `RatingRoot`: `Rating` wraps the root and `RatingStar` wraps `RatingItem`, which renders the star's radios, so the fixture lists radios. Its keys and how `pattern` passes are on [rating](../../../docs/primitives/rating.md).

```tsx
import { expect, it } from '@rstest/core';
import { act, render } from '@testing-library/react';
import { rating } from '@wallarm-org/behaviors';
import { checkComponent, fixture, formatReport } from '@wallarm-org/behaviors/testing';
import { Rating, RatingStar } from './index';

const radios = '<radio value="1"></radio><radio value="2"></radio><radio value="3"></radio>';
const root = ({ container }: { container: Element }) => {
  const el = container.firstElementChild;
  if (!el) throw new Error('Nothing rendered');
  return el;
};

it('Rating passes checkComponent', async () => {
  const report = await checkComponent(
    extra =>
      root(
        render(
          <Rating aria-label='Rating' defaultValue={2} max={3} step={0.5} {...extra}>
            <RatingStar />
          </Rating>,
        ),
      ),
    {
      name: 'Rating',
      pattern: 'radio-group',
      exempt: ['wrapping around'], // no `loop`, as the stories ship it
      act,
      parts: {
        RatingStar: (extra, part) =>
          root(
            render(
              <Rating aria-label='Rating' max={1} {...extra}>
                <RatingStar {...part} />
              </Rating>,
            ),
          ),
      },
      primitive: fixture(rating, { defaultValue: 2, max: 3 }, `<root aria-label="Rating">${radios}</root>`, [
        'ArrowRight',
        'ArrowLeft',
      ]),
    },
  );
  expect(formatReport(report)).not.toMatch(/^(FAIL|SKIP parts)/m);
});
```

Check the configuration you ship: the defaults your stories use, and each option that adds parts (`step={0.5}` adds a radio per half star).

In the design-system repo, `pnpm check:component <path>` runs the tests that call `checkComponent`, `compiler:audit`, Oxlint, Oxfmt and axe in one command, and exits non-zero when one fails. The axe step opens the component's stories in a real browser, so it needs Storybook running, on port 6007 or at `STORYBOOK_URL=http://localhost:<port>`: without it the step prints SKIP and nothing was checked. In another repo, run axe on the page with the tool the project has.

## Test a primitive

A primitive of your own, here the hand-written rating from [Build a Component](../../../docs/guides/build-a-component.md), whose stars are `star` parts:

```ts
import { expect, it } from '@rstest/core';
import { checkDirection, checkServer, mount } from '@wallarm-org/behaviors/testing';
import { rating } from './ratingPrimitive';

const markup = '<root aria-label="Rating"><star value="1">1</star><star value="2">2</star></root>';

it('arrows move and select', async () => {
  const view = mount(rating, {}, markup);
  try {
    await view.keys('Tab', 'ArrowRight');
    expect(view.state.value).toBe(2);
    expect(view.changes.at(-1)).toMatchObject({ source: 'keyboard' });
  } finally {
    view.unmount();
  }
});

it('renders on the server and works in both directions', async () => {
  checkServer(rating, {}, markup);
  await checkDirection(rating, {}, markup);
});
```

- In `mount`'s markup, tags named after slots become parts and their attributes become part props. `view.root` is the first element; `view.part('star', '2')` finds another by slot and key. It returns `HTMLElement | undefined`, so read it with `?.`. `view.click`, `hover` and `drag` take an element or the part's name: `view.click('star:2')`. `view.drag(target, { to: 'star:4' })` drags onto another part, `{ by: { x, y } }` by a distance. The kit's `click`, `hover` and `drag` act at the middle of the element's box (`mount` gives parts boxes): stub `getBoundingClientRect` for an exact point. `hover` leaves the element the last `hover` rested on, as a browser does; `hover(document.body)` moves the pointer off.
- Focus a field before `view.type('…')`. `keys` takes `Tab`, `Shift+Tab`, `Space` and combinations.
- `view.announced` holds what screen readers heard. Call `await view.settle()` before reading delayed work. `view.changes` holds every step as `observe` reports it (`key`, `value`, `previous`, `reason`, `source`); `view.settled` one change per interaction a commit settles. Always `unmount`.
- `view.rerender({ disabled: false })` is a parent's next render. Test each option a parent may change later, disabled to enabled above all: Tab and the arrows must work after it.
- `checkPattern(element, pattern)` checks roles, names, states, id references and the pattern's keys, and throws one error listing every problem. Open a menu or dialog before checking it, and give a menu safe items: its check presses Enter on one. A trigger finds its popup through `aria-controls`; with none (a context menu's area, a thumbnail that opens a viewer), check the open popup itself: `checkPattern(screen.getByRole('menu'), 'menu')`.

## Leaks

A component that listens to the page, like an overlay or a drag, gives everything back when it closes. `trackLeaks()` counts listeners, animation frames, observers and open layers; open and close it many times, then expect `leaked(before, after)` to be `[]`. [Testing](../../../docs/guides/testing.md#leaks) has the helper.

## Break it on purpose

For each key behavior of a new component, break it (return early, skip a `register`, drop an attribute), run the tests, confirm one fails, then restore the file. A test that still passes is testing nothing. Report how many breaks your tests caught. When a page uses the component, break the page too, like a Back button that no longer moves focus, or the component's name.

For a composite widget, test both arrow directions, that exactly one item is tabbable, Space and Enter, and every state attribute you set, like `aria-current` or `aria-disabled`.

## jsdom

`mount` fills what jsdom lacks itself. A test that renders parts with React needs one setup file. It fails a test that left a development warning (`WDS-B…`: a part with no name, an event that doesn't fit its reason), runs Testing Library's `cleanup`, which rstest doesn't by itself, and stubs what jsdom lacks. Register it in `rstest.config.ts` with `testEnvironment: 'jsdom'` and `setupFiles: ['./src/setup.ts']`:

```ts
// src/setup.ts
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

**Who caused a change.** Testing Library and `user-event` send events the browser doesn't trust, so `details.source` reads `'programmatic'`. To assert `'mouse'` or `'keyboard'` on a React component, press with `click(el)` or `keys(document, ['ArrowRight'])` from `@wallarm-org/behaviors/testing`, inside `act`. Focus an element inside `act` too, `act(() => el.focus())`: focus can move a roving stop, and the parts that read it re-render.

Some state arrives a moment after a render or an event, like an icon button's name from its tooltip, or focus moving into a menu that opened on a press: wait with `await settle()` from `@wallarm-org/behaviors/testing` (inside `act` in React), or query with `findByRole`. Under fake timers, `settle` and the kit's `click`, `keys`, `hover` and `drag` run only the microtasks: advance the clock for a timer or a frame. Pin the platform for shortcut labels with `setPlatform('apple' | 'other')`.

jsdom computes names without layout: a count or badge in a `<span>` inside a named control joins the text with no space (`High12`), where a browser puts one between flex items (`High 12`). Put `{' '}` before the count, so both read `High 12`.

## A real browser

Check what jsdom can't show: placement, layout, scrolling, a key that moves focus so the next typed character lands in another field, typeahead timing. A browser tool's "type" may insert text without key events, so press real keys to test keyboard handling. Tab through the whole interface once and confirm every control is reachable and named. Measure contrast there too ([styles.md](styles.md#color)).
