# Server Rendering and Right to Left

Ids, attributes and keys that stay right on the server, through hydration and in right-to-left text. A primitive renders from its state alone and follows the page's reading direction with no provider; this guide lists the rules that keep it so in a component of your own, and how the testing kit proves it.

## Ids That Hydrate

React parts take their instance id from `useId`, so the server and the client generate the same ids and every `aria-controls`, `aria-labelledby` and `htmlFor` between parts matches after hydration. Never build an id from `Math.random()`, a counter or the time.

When an id must be readable, like a tab a link points at, give the root `ids`: a function per slot, from the part's key. The parts that reference it follow.

```tsx title="SettingsTabs.tsx"
import { TabsContent, TabsList, TabsRoot, TabsTrigger } from '@wallarm-org/behaviors/react';

export function SettingsTabs() {
  return (
    <TabsRoot defaultValue='account' ids={{ trigger: key => `settings-${key}` }}>
      <TabsList aria-label='Settings'>
        <TabsTrigger value='account'>Account</TabsTrigger>
        <TabsTrigger value='billing'>Billing</TabsTrigger>
      </TabsList>
      <TabsContent value='account'>Account settings</TabsContent>
      <TabsContent value='billing'>Billing settings</TabsContent>
    </TabsRoot>
  );
}
```

Outside React, `primitive.create(options, id)` takes the id: pass one the server and the client agree on. `partId(id, slot, key)` gives a part's generated id.

## Render Reads State, Never Layout

A slot's `attrs` and `present` run on the server: they read state and the part's props, never the DOM, the clock or randomness. What depends on layout (a size, an overflow, the computed direction, a media query) is measured in `bind`, written to state, and rendered from there. The server renders the default, and the client corrects it after mount, without a mismatch:

```ts title="overflowText.ts"
import { definePrimitive } from '@wallarm-org/behaviors';

export interface OverflowTextState {
  /** Whether the text is cut off. `false` on the server, measured after mount. */
  overflowing: boolean;
}

/** Text that says whether it's cut off, for a tooltip that shows the rest. */
export const overflowText = definePrimitive({
  name: 'overflow-text',
  state: (_options: object): OverflowTextState => ({ overflowing: false }),
  api: () => ({}),
  slots: {
    root: {
      attrs: state => ({ 'data-overflowing': state.overflowing ? '' : undefined }),
      bind: (el, ctx) => {
        const measure = () => ctx.store.set({ overflowing: el.scrollWidth > el.clientWidth });
        const observer = new ResizeObserver(measure);
        observer.observe(el);
        return () => observer.disconnect();
      },
    },
  },
});
```

Options that only shape behavior, like `disabled`, go into state through `sync`, so the server reads them the same way ([Define a Primitive](define-a-primitive.md)).

## Style by Data Attributes

Every `data-*` a primitive writes (`data-state`, `data-selected`, `data-disabled`, `data-orientation`) is in the server markup, so a style keyed on them is right on the first paint. Never set a class in an effect for something state already says. Import `@wallarm-org/behaviors/layer.css` first in the global stylesheet, so the rules behaviors adds at runtime are declared before hydration and the app's styles still win.

What only the client knows renders a neutral value first and updates after mount:

- `useShortcutHint` renders the same text on the server and in the first client render, then `⌘K` or `Ctrl+K`. `setPlatform('apple')` pins it, on the server too.
- `createColorScheme` is `"unknown"` until the browser's preference is read. Give it the request's `Sec-CH-Prefers-Color-Scheme` hint through `initial: colorSchemeOf(header)`, keep the choice in `createCookieStorage('color-scheme', { cookie })` with the request's `Cookie` header so the server renders it (a local storage needs `preferencesScript([scheme])` inlined first in `<body>`), and style `"system"` with CSS `prefers-color-scheme`, so the first paint is right before any script runs.
- A select's closed trigger shows the value's label from `items`, its data, not from options that aren't mounted yet: give labels as data, so the server renders them.

Content that must be in the server markup while closed, like a tab panel a search engine should index, takes `keepMounted`: it renders hidden.

## Right to Left

There's no direction provider: `dir="rtl"` on `<html>` or any ancestor is enough, and it may change at any time. Behaviors reads the element's computed `direction` when a key is pressed, so in right-to-left text ArrowLeft does what ArrowRight does left to right in every horizontal composite (tabs, toolbars, radio groups, grids, menus' submenus), `inline-start` and `inline-end` placements and `-start` and `-end` alignments mirror, and `formatShortcut` isolates its text so `⌘N` never reads `N⌘`.

- Style with logical classes (`ms-2`, `ps-3`, `start-0`, `text-start`, `rtl:rotate-180` on an arrow icon), never `ml-`/`left-`.
- A handler of your own reads the direction the same way, at the moment it runs:

```ts title="inlineStep.ts"
/** +1 for the key that moves toward the end of the line, -1 toward its start, else 0. */
export function inlineStep(event: KeyboardEvent, el: Element): number {
  const rtl = getComputedStyle(el).direction === 'rtl';
  if (event.key === 'ArrowRight') return rtl ? -1 : 1;
  if (event.key === 'ArrowLeft') return rtl ? 1 : -1;
  return 0;
}
```

Never read the direction in render or cache it at bind: the server can't know it, and the page may switch.

## Test It

`checkServer(primitive, options, markup)` creates the primitive with no DOM, clock or randomness, renders every part from state, and returns the markup; it throws naming the first read that wouldn't run on a server. `checkDirection(primitive, options, markup)` mounts the markup left to right and right to left, with only `dir` on the page, and checks the arrows mirror.

```ts title="ssr.test.ts"
import { expect, it } from '@rstest/core';
import { tabs } from '@wallarm-org/behaviors';
import { checkDirection, checkServer } from '@wallarm-org/behaviors/testing';
import { overflowText } from './overflowText';

const markup =
  '<root><list aria-label="Settings"><trigger value="a">Account</trigger><trigger value="b">Billing</trigger></list><content value="a">A</content><content value="b">B</content></root>';

it('tabs render on the server and follow the reading direction', async () => {
  expect(checkServer(tabs, { defaultValue: 'b' }, markup)).toContain('aria-selected="true"');
  await checkDirection(tabs, { defaultValue: 'a' }, markup);
});

it('overflow text renders without measuring', () => {
  expect(checkServer(overflowText, {}, '<root>Long text</root>')).not.toContain(
    'data-overflowing',
  );
});
```

For a component, `checkComponent` runs both through `spec.primitive` ([Testing](testing.md#check-a-component)). Then check what jsdom can't in a real browser: render on the server, hydrate with React's `onRecoverableError` failing the test, and tab through the page with `dir="rtl"`.
