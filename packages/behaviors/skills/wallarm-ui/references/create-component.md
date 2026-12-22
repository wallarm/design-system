<!-- // Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified. -->
# Build a component on @wallarm-org/behaviors

A component DS doesn't have is one primitive, written once with `definePrimitive`, rendered with `createParts` from `@wallarm-org/behaviors/react`, and styled with the DS recipes. It gets the same keyboard handling, focus, server rendering, right-to-left layout and agent support as the components behaviors already ships.

## Read first

1. **Does DS have it, or most of it?** `search_component` on the DS MCP. A DS component, or one composed from DS components, beats a new one.
2. **Does behaviors have the primitive?** `node_modules/@wallarm-org/behaviors/docs/llms.txt` is the index; open the topic part you need, like `docs/llms/primitives.md`. A primitive's page, like `docs/primitives/listbox.md`, lists its parts, `data-slot`s, state attributes, options and reasons. If one covers part of what you build, render its parts or compose its behaviors rather than rewriting them. Write a primitive of your own only when the value or the states don't fit: a rating is `rating`, not `radioGroup`, since every star up to the checked one is filled. The Build a Component guide writes a rating primitive by hand to show the path; build yours on the shipped `RatingRoot`, whose page has the composition, keys and fixture.
3. **The guides**, in this order: [Build a Component](../../../docs/guides/build-a-component.md) (the whole path on a rating, the template to copy), [Define a Primitive](../../../docs/guides/define-a-primitive.md) (each piece of `definePrimitive`), [Compose Behaviors](../../../docs/guides/compose-behaviors.md) (which behavior does which job), and, if anything opens, [Overlays from Other Code](../../../docs/guides/overlays-from-other-code.md). [Customize a Behavior](../../../docs/guides/customize-a-behavior.md) changes one rule of an existing primitive without forking it.
4. **The types.** Every export has TSDoc in `node_modules/@wallarm-org/behaviors/dist/**/*.d.ts`. Don't read `dist/*.js`.

### Probe what the docs don't say

Write a throwaway test that renders the part in jsdom, fires events, and logs the DOM and the callbacks' arguments, then delete it. Run it with `npx rstest run --reporter=default`: the report rstest prints for an agent leaves out a passing test's `console.log`. This is how to learn whether a part hides when it's empty, which reason a change reports, or where focus goes. Wait after mounting with `await act(() => settle())` (`settle` from `@wallarm-org/behaviors/testing`), and stub what jsdom lacks first ([testing.md](testing.md#jsdom)).

## 1. Write the spec before any code

Pick the WAI-ARIA pattern from the Authoring Practices and write down its roles, states and keys. Then decide each of these in writing, since they're where components go wrong:

- **Focus on Tab and on open.** Is the group one tab stop? Where does focus land when it opens?
- **Selection and focus.** Does selection follow focus (radio group, single-select listbox), or do arrows only move focus and Space selects (multi-select listbox, grid)?
- **Escape.** Who owns it? Inside a popup, the popup closes on it. A field that clears or cancels on Escape claims it with `preventDefault()`, only while there's something to clear: the popup hears Escape after its content, so the next Escape closes it. A popup of your own on `pushLayer` calls `escapeLayer(el, event)` from its content's `keydown`, so it closes before its ancestors hear the key.
- **Parts that leave.** When the focused part unmounts, where does focus go? A roving item's `fallback` names it ([patterns.md](patterns.md#parts-that-leave)).
- **Pick the pattern.** [patterns.md](patterns.md) has the roles for common shapes: a set of choices in two dimensions is a `grid`; a stepper is buttons with `aria-current="step"`.
- **Controls that stop applying.** A control that may hold focus while it can't act is `aria-disabled`, not `disabled`: `disabled` drops focus to the page.
- **Keys with no APG rule**, like one that moves items between lists. Pick a key the primitive leaves free, and say which in your report: in a multi-select listbox Space and Enter both toggle the option, so a move is a button the person tabs to.
- **What an agent may call.** Which api methods are actions a person takes, like `rate` or `moveToTarget`? They go in `agent.actions`.

## 2. Write the primitive

```ts
import { type ChangeDetails, createChange, definePrimitive, slotProps } from '@wallarm-org/behaviors';
```

- **Name:** `name` is kebab case, `'tag-picker'`: it prefixes every part's `data-slot`, and `checkComponent` fails a root slot that isn't.
- **Options:** controlled keys as `<key>`, `default<Key>` and `on<Key>Change(value, details: ChangeDetails<Reason>)`, with the option schema in `options` (`'string'`, `'number'`, `'boolean'`…). Under `exactOptionalPropertyTypes`, an option your component forwards is `value?: T | undefined`. `open`, `value` and `checked` are controlled keys by default; any other key needs `controlled: ['<key>']`, which replaces that default.
- **State:** `state(options)` reads the default; `sync(options)` copies render-time options into state, or they're silently ignored.
- **Changes:** `api` builds `change` with `createChange(ctx)`, and every change a person sees goes through it with a reason. Reasons are one named union per callback (`RatingReason`); reuse the shared words (`item-press`, `list-navigation`, `trigger-press`, `escape-key`, `outside-press`) before inventing one.
- **Slots:** each slot declares its `role`, and a focusable role its `focus`. `attrs` returns ARIA and `data-*` (pure, server safe), `press` handles activation, `on` other events, `bind` anything that touches the DOM (return a cleanup); parts bind children first, so a root's `bind` runs after its items'. Slot props are declared with `slotProps<{ value: string }>({ value: true })`. `press` runs on a click, Enter and Space on any element, with the event behind it: a button's keyboard press is its click with `detail` 0, another element's is the Enter keydown or the Space keyup. A pointer's press, like on half a star, is `event instanceof MouseEvent && event.detail > 0`. Slot `on` handlers and `press` never see a key an input method is composing or autofill's keyless keydown; a listener you add yourself in `bind` skips composition with `isComposing(event)`, not `event.isComposing`, which misses Safari's. A part that is absent (`present` false) unmounts; render it with `keepMounted` (`'inert'` keeps its box) to keep it in the page.
- **Toggle-like parts write `data-pressed`, `data-checked` or `data-open`, never `data-state`:** a tooltip or menu trigger it sits under with `asChild` writes its own `data-state`. When a consumer needs one of the primitive's attributes gone or changed, add an option to the primitive: the part's attribute wins over a prop, except `id`, `data-testid` and the names the author owns.
- **Every element gets its `data-slot` from a slot.** The React part never sets one by hand. A wrapper, like a row of buttons, gets a slot of its own.
- **Agents:** end with `agent: { actions: { … } }`, the api methods an agent may call, each an adapter over `api` ([agent-ready.md](agent-ready.md)).

## 3. Use the behaviors, don't rewrite them

`createRovingFocus` for one tab stop and arrows (its `move` option for grids and boards, `spatialMove()` for free layouts), `createSelection` and `createKeySelection` (`extend(key, { toggle: true, … })` for a table's Shift-click on checkboxes, where the range takes the pressed row's new state), `createDisclosure`, `createTypeahead` with `isTypeaheadKey`, `createTreeNavigation`, `createVirtualizer` (the page as the scroller, `prepend()` for rows loaded above), `createLoadMore` (`edge: 'start'` for a previous page) and `createAsyncOptions` for long or remote lists, `bindSizeHandle` for a column's or panel's edge, `createCountdown` for a surface that closes on its own, `pushLayer`, `whenExitEnds`, `trapFocus` and `autoPosition` for anything that opens, `createMove`, `createResize`, `createLasso` and `bindDrag` for direct manipulation, `createReorder`, `createTreeReorder` and `createTransfer` for drag and drop (with `bindDragPreview` and `createAutoScroll` for a drag of your own), `holdToRepeat` for steppers (`bindRepeat` when keys and touch should repeat too), `bindHold` for a press that must be held, `createFocusRecovery` for focus that outlives a deleted or collapsed item, `createInlineEdit` for a value edited in place, `bindOverflowFit` for a row that folds into "+N", `createCopy` for a copy button, `announce` for text a screen reader must hear, `createShortcuts` for keyboard shortcuts (`'g then d'` for a sequence). The table in [Compose Behaviors](../../../docs/guides/compose-behaviors.md) maps jobs to them, and each has a page under `docs/behaviors/`.

### A new behavior

When the same interaction repeats across several components, write it once as a behavior shaped like ours: a `create<Thing>(ctx, options)` function that returns what `api` and the slots need, and binds to elements through a slot's `bind` with a cleanup. Read two of ours first and copy their shape: options in, an object of methods out, no React. Give it its own tests with `mount`.

## 4. Render it

```tsx
import { createParts } from '@wallarm-org/behaviors/react';
```

Ship it as compound parts, like a DS component: a root and one named part per visible piece (`TransferList`, `TransferListOption`, `TransferListMoveButton`), one file each, each wrapping a part of one shared `createParts` call (`parts.ts`) with its recipe classes, `className`, `ref`, every other prop and `children`, and an `index.ts` that exports every part and its props type. The consumer composes the JSX; a convenience wrapper is allowed only beside the parts and built from them ([Build a Component](../../../docs/guides/build-a-component.md#4-render-it-as-parts) has the template).

`createParts(primitive, { root: 'div', item: 'button' })` returns `Root` and one part per slot, typed from the primitive: the Root takes the options as props, each other part its slot's props. Write a part of your own with `usePart` only when it renders something the slot can't, like a list from data; `useNearest(primitive)` reads the nearest instance, and `Parts.useRoot((state, api) => …)` reads the root's state and api from any part inside it (a panel's keys, a move button's enablement). The component only renders: no key handlers, focus moves, ARIA or `data-slot` in it. Then:

- the root is an element with a role and the component's name: with `root: null`, an agent can't find it while its other parts aren't rendered. Composing a primitive whose root renders nothing (`MenuRoot`, `DialogRoot`), your first visible part (a context menu's area) is the root: it takes the base test id (`data-testid={useTestId()}`), `className`, `ref` and a role, and `checkComponent` checks it;
- the root takes `data-testid`, and each part gets `{testId}--{slot}`; repeated parts all derive the same one, so a repeated part adds its key with `useTestId` (`{testId}--star-3`); a part inside a repeated part (a column's title) gets its base from the outer part, which wraps its children in `<TestIdProvider value={testId}>`;
- every other prop spreads onto the root or the real interactive part, never filtered, and the consumer's `className` merges after yours with `cn`;
- the class strings come from the recipes, in one `classes.ts` ([styles.md](styles.md)).

## 5. Compose what exists

- **Render a primitive inside yours, controlled from your state.** For a picker that opens in a popover, your primitive owns `open`; the popover parts render with `open={state.open}`, and their `onOpenChange` forwards `reason`, `event` and `source` into your `change`. Wrap the positioner in `Portal`; a `Portal` without a `container` renders where the nearest `Portal` or `PortalContainerContext` does (a canvas, a shadow root), else in the body. To forward a shipped root's props, check its type first: `ComponentProps<typeof ListboxRoot>` is a single/multiple union that `Omit` collapses, so `Extract` the side you render before omitting. Put `data-agent-hidden` on the inner trigger, or an agent sees two components by one name. A part of yours inside a `data-agent-hidden` element hides your whole component, so the inner trigger holds only plain text and icons, never a part of yours, and the content is never marked. The inner primitive's root starts its own test-id base, none without its own `data-testid`: pass it `data-testid={useTestId()}` so your parts inside keep yours. With no trigger of its own (a viewer many thumbnails open), give it `finalFocus` for where focus goes on close.
- **Wrap a part and add behavior from outside.** For an input that clears on Escape, render the input part inside a root slot of yours that hears keydown as it bubbles, and change it through its controller ([Controllers](../../../docs/guides/controllers.md)). Check `event.target` so only the part you mean counts. A text field inside your own primitive, like an "Add tag" field, keeps its draft in your primitive's state when your `api` reads or clears it; a `createInputController()` is for a field whose value nothing of yours holds:

```tsx
// not checked
// primitive: state has `draft: ''`, and the api
setDraft: (draft: string) => ctx.store.set({ draft }),
add: (event: KeyboardEvent) => {
  const { tags, draft } = ctx.store.get();
  if (draft) change('tags', [...tags, draft], { reason: 'enter-key', event });
  ctx.store.set({ draft: '' });
},
// part
const draft = Parts.useRoot(state => state.draft);
const setDraft = Parts.useRoot((_, api) => api.setDraft);
<InputRoot value={draft} onValueChange={setDraft} />
```

- **A field.** A control of your own joins `Field` labels, descriptions and errors through [Forms](../../../docs/guides/forms.md).

Never bind a slot of yours to an element another primitive already binds.

## 6. Make it agent-ready and test it

Follow [agent-ready.md](agent-ready.md), then [testing.md](testing.md). The `checkComponent` test and the break-it-on-purpose check are not optional for a new component.

## Rules

- Import only the package entries: `@wallarm-org/behaviors`, `/react`, `/testing`, `/agent`, and `@wallarm-org/design-system/recipes`. Never a `src/` or `dist/` path, except inside the design-system package itself (SKILL.md, Read first).
- Key collection parts by a string `value` or `id`, never an index. Composite keys, like a grid cell's, join ids with a separator ids can't contain.
- Expose state as ARIA and `data-*` attributes, never inline styles.
- No direction provider: the behaviors read the direction from the element when a key is pressed. A keydown or drag of your own reads `getComputedStyle(ctx.el).direction` (an `on` handler gets the native event, whose `currentTarget` isn't the part), and a part in a `Portal` reads it from its trigger.

## When you're done

Besides SKILL.md's checklist, say in your report what you needed that only `dist/*.js` or a `src/` path had, and any behavior you wrote yourself that one of ours should have covered.
