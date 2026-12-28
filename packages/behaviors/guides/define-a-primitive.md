<!-- // Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified. -->
# Define a Primitive

A primitive is a component's behavior with no markup and no styles: its state, the changes it makes and why, the keys it answers, and the ARIA and `data-*` attributes of each part. `definePrimitive` writes it once; `createParts` (from `@wallarm-org/behaviors/react`) renders it, and the testing kit's `mount` renders it with no framework at all.

Every primitive is the same three things, the triad:

- **State** — `state(options)` builds it, `sync(options)` keeps option-driven fields current, `controlled` names the keys a parent may own (`open`, `value` and `checked` when you leave it out).
- **Api** — `api(ctx)` returns the methods parts and apps call. Every change a person can see goes through `createChange`.
- **Slots** — one per part: its role, attributes, presses, events and DOM work.

This guide builds a star rating. [Compose Behaviors](compose-behaviors.md) adds more behaviors to one primitive, and [Build a Component](build-a-component.md) renders and checks this one.

## State and Options

Options follow one naming rule: a controlled key `value` comes with `defaultValue` and `onValueChange(value, details)`. Options that only shape behavior, like `disabled`, are copied into state by `sync`, so attributes read state alone (that's what keeps a server render right).

`options` lists every option and controlled key with its kind (`'string'`, `'number'`, `'boolean'`, `'list'`, `'value'`, `'callback'`, `'action'`, `'id'`, `'key'`). Adapters keep these off the DOM, and the agent bridge checks an agent's `setValue` argument against the kind.

## Changes and Reasons

`createChange(ctx)` returns `change(key, value, details)`. It calls `on<Key>Change(value, details)` first and writes the store only when the key is uncontrolled and the callback didn't `details.cancel()`. A value the store already holds changes nothing, so the callback isn't called. `details.reason` says why (`'item-press'`, `'list-navigation'`), and `details.source` says how: `'mouse'`, `'touch'`, `'pen'`, `'keyboard'`, `'virtual'`, `'programmatic'` or `'agent'`. Pass the `event`, and the kernel works the source out. Any other field you put in `details` (`{ reason, card, from, to }`) reaches the callback too; declare it in the options' details type. Reasons are part of the API: declare them as a union and keep them stable.

## Slots

- **`role` and `focus`.** A focusable role (`radio`, `option`, `tab`, `button`…) must say how it takes focus: `'roving'`, `'tab-stop'`, `'active-descendant'`, `'native'` or `{ none: 'why' }`, or a function of the state that returns one. TypeScript enforces it. Put the role on the slot, never in `attrs`.
- **`attrs(state, view)`.** ARIA and `data-*`, read from state and `view.props` only: pure and server safe. A toggle-like part, which may sit under another primitive's trigger with `asChild`, writes `data-pressed`, `data-checked` or `data-open`, never `data-state`: that trigger writes `data-state` of its own, and one of the two would be lost. A part's attribute wins over the same one passed to it (except `id`, `data-testid` and the names and descriptions the author owns), so a component that needs it gone, like `aria-pressed` on a toggle that only announces, gets an option for it in the primitive.
- **`press(ctx, event?)`.** Activation: a click, and Enter or Space on a button. `event` is the `MouseEvent` or `KeyboardEvent` that caused it, and `undefined` when something else did.
- **`on`.** Other events, like `keydown`, as `(event, ctx) => …`. A key an input method is composing (Enter choosing a candidate) or autofill's keydown with no key reaches no `on` handler and no `press`.
- **`bind(el, ctx)` / `update(el, ctx)`.** DOM work: register with a behavior, observe, listen. Return a cleanup from `bind`.
- **`props`.** A part's inputs that aren't attributes, declared with `slotProps<{ value: string }>({ value: true })`. `view.key` is the part's `value`.
- **`present(state, view)`.** Whether the part renders at all. A part rendered with `keepMounted` stays in the page while it's false: `true` hides it with `hidden`, `'inert'` keeps its box with `inert` and `aria-hidden` (a field's clear button that mustn't change the field's width). Both add `data-hidden`.

## Agents

`agent: { actions }` names what an AI agent may do with the component, each an adapter over `api`. Add `read` for extra state it may read, `closed: true` when its value is always one of its items, and `secret: true` when its value must never reach a model. See [Agents](agents.md).

## The Rating

```ts title="ratingPrimitive.ts"
import {
  type ChangeDetails,
  createChange,
  createRovingFocus,
  definePrimitive,
  slotProps,
} from '@wallarm-org/behaviors';

export type RatingReason = 'item-press' | 'list-navigation';

export interface RatingOptions {
  /** The rating, 1 to the number of stars; 0 for none. */
  value?: number;
  defaultValue?: number;
  disabled?: boolean;
  onValueChange?: (value: number, details: ChangeDetails<RatingReason>) => void;
}

export interface RatingState {
  value: number;
  /** The star holding the tab stop. */
  stop: string | null;
  disabled: boolean;
}

const starOf = (value: number) => (value > 0 ? String(value) : null);

/** A star rating: an APG radio group of stars, one tab stop, selection follows focus. */
export const rating = definePrimitive({
  name: 'rating',
  state: (options: RatingOptions): RatingState => {
    const value = options.value ?? options.defaultValue ?? 0;
    return { value, stop: starOf(value), disabled: false };
  },
  sync: options => ({ disabled: options.disabled ?? false }),
  options: { value: 'number', disabled: 'boolean' },
  api: ctx => {
    const change = createChange(ctx);
    const roving = createRovingFocus(ctx, {
      key: 'stop',
      orientation: () => 'both', // APG radio group: all four arrows
      loop: () => true,
      preferred: state => starOf(state.value),
      remember: false, // Tab comes back to the checked star
    });
    return {
      roving,
      // An agent may send any number: only an enabled star's is a rating.
      set: (value: number, reason: RatingReason = 'item-press', event?: Event) =>
        roving.keys().includes(String(value)) && change('value', value, { reason, event }),
    };
  },
  agent: { actions: { setValue: (api, value: number) => api.set(value) } },
  slots: {
    root: {
      role: 'radiogroup',
      attrs: state => ({
        'aria-disabled': state.disabled || undefined,
        'data-disabled': state.disabled ? '' : undefined,
      }),
    },
    star: {
      role: 'radio',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => ({
        type: 'button',
        disabled: state.disabled || undefined,
        'aria-checked': state.value === Number(view.key),
        tabIndex: view.api.roving.tabIndex(state.stop, String(view.key), state.disabled),
        'data-state': state.value >= Number(view.key) ? 'on' : 'off',
      }),
      press: (ctx, event) => ctx.api.set(Number(ctx.key), 'item-press', event),
      on: {
        keydown: (event, ctx) => {
          const to = ctx.api.roving.keydown(event);
          if (to) ctx.api.set(Number(to), 'list-navigation', event);
        },
      },
      bind: (el, ctx) =>
        ctx.api.roving.register(String(ctx.key), el, { disabled: ctx.store.get().disabled }),
      update: (_el, ctx) =>
        ctx.api.roving.update(String(ctx.key), { disabled: ctx.store.get().disabled }),
    },
  },
});
```

What each piece does:

- `value` is a key a parent may own without saying so: passed, the rating is controlled; left out, `defaultValue` starts it. A key with another name, like `page`, needs `controlled: ['page']`, and a list you write replaces the default one. `options` is something else: the kind of each option.
- `createRovingFocus` gives the stars one tab stop and arrow keys. It keeps the stop in `state.stop`, and `tabIndex()` is pure, so `attrs` can call it. With `remember: false`, the tab stop goes back to the checked star when focus leaves.
- `set` ignores a number no star has. Changing nothing is how an action refuses an argument: the agent's step fails and says what the value still is.
- `keydown` returns the star focus moved to, and the rating selects it: in a radio group selection follows focus.
- `bind` registers each star with roving focus and returns the cleanup; `update` refreshes it after each commit, like when `disabled` changes.

## A Panel That Opens and Closes

`bindPanel` runs a panel's enter and exit animations, keeps it in the page until the exit ends, and moves focus out of a panel closing around it. A findable panel also stays in the page while closed, so the browser's find in page can match its text and open it:

```ts title="more.ts"
import {
  bindPanel,
  type ChangeDetails,
  createChange,
  definePrimitive,
  hiddenAttrs,
} from '@wallarm-org/behaviors';

export type MoreReason = 'trigger-press' | 'find-in-page';

export interface MoreOptions {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: ChangeDetails<MoreReason>) => void;
}

export const more = definePrimitive({
  name: 'more',
  state: (options: MoreOptions) => {
    const open = options.open ?? options.defaultOpen ?? false;
    // `shown` outlives `open`, until the exit animation ends.
    return { open, shown: open };
  },
  options: { open: 'boolean' },
  api: ctx => {
    const change = createChange(ctx);
    // A panel open from the start doesn't animate, and a match in it shows at once.
    let opening: 'mount' | 'instant' | 'animate' = 'mount';
    ctx.onConnect(() =>
      ctx.store.subscribe(() => {
        const { open, shown } = ctx.store.get();
        if (open && !shown) ctx.store.set({ shown: true });
      }),
    );
    const setOpen = (open: boolean, reason: MoreReason, event?: Event) => {
      opening = reason === 'find-in-page' ? 'instant' : 'animate';
      return change('open', open, { reason, event });
    };
    const bind = (el: HTMLElement) => {
      const cleanup = bindPanel(el, {
        size: (panel, height) => panel.style.setProperty('--more-height', height),
        isOpen: () => ctx.store.get().open,
        isExiting: () => !ctx.store.get().open && ctx.store.get().shown,
        isFindable: () => true,
        opening: () => opening,
        reveal: event => setOpen(true, 'find-in-page', event),
        trigger: () => [...ctx.parts()].find(part => part.slot === 'trigger')?.el,
        subscribe: ctx.store.subscribe,
        settled: () => undefined,
        exited: () => ctx.store.set({ shown: false }),
      });
      opening = 'animate';
      return cleanup;
    };
    return { setOpen, bind };
  },
  agent: { actions: { setOpen: (api, open: boolean) => api.setOpen(open, 'trigger-press') } },
  slots: {
    root: {},
    trigger: {
      role: 'button',
      focus: 'native',
      attrs: (state, view) => ({
        type: 'button',
        'aria-expanded': state.open,
        'aria-controls': view.id('panel'),
      }),
      press: ({ api, store }, event) => api.setOpen(!store.get().open, 'trigger-press', event),
    },
    panel: {
      attrs: (state, view) => ({
        id: view.id('panel'),
        ...hiddenAttrs(state.open || state.shown, true),
        'data-open': state.open ? '' : undefined,
        'data-closed': state.open ? undefined : '',
      }),
      bind: (el, { api }) => api.bind(el),
    },
  },
});
```

The panel needs `overflow: hidden`, `height: var(--more-height)` and a height transition, and `height: 0` under `data-starting-style` and `data-ending-style`. For one section, render `collapsible`, which is this panel with a trigger; for sections that open one at a time, `accordion` with `findable`.

## Naming

- The primitive's `name` is kebab case (`'rating'`, `'toggle-group'`); its parts get `data-slot="rating-star"` from it. A slot named in camel case is kebab case there and in `mount`'s markup: `columnHeader` is `data-slot="schedule-grid-column-header"` and `<column-header>`.
- Reason strings are kebab case and come from the shared vocabulary where one fits: `item-press`, `list-navigation`, `trigger-press`, `escape-key`, `outside-press`, `imperative`.
- Api methods an agent calls are verbs (`setValue`, `open`, `press`).

## Next

- [Compose Behaviors](compose-behaviors.md): selection, layers and presence on one primitive.
- [Customize a Behavior](customize-a-behavior.md): change a rule, add a key, refuse a change.
- [Build a Component](build-a-component.md): render this rating, style it, check it.
