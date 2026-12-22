<!-- // Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified. -->
# Customize a Behavior

Every behavior comes with rules of its own: roving focus decides which keys move focus, where each one goes, and which item Tab lands on. When your component needs something different, keep the behavior and change it in one of these places, shown here on the rating from [Define a Primitive](define-a-primitive.md), built from `createChange` and `createRovingFocus`:

| You want to | Where |
| --- | --- |
| Change one of its rules | [An option](#change-a-rule) |
| Add a key, or take one away | [Your slot's handler, around the call](#add-a-key) |
| Choose what happens after it runs | [What the call returns](#choose-what-a-move-does) |
| Reuse your version in other components | [A function around the behavior](#extend-a-behavior) |
| Change a behavior other than roving focus | [The same places, by behavior](#other-behaviors) |
| Stop a change from outside | [The change callback](#refuse-a-change) |
| Keep a dialog with unsaved work open | [`dismissible`](#refuse-a-dismissal) |
| Make a button wait for its handler | [`useAction`](#wait-for-a-handler) |
| Take a key from outside the component | [Your own event handler](#handle-an-event-first) |

Don't fork a behavior's code into your primitive: the fork stops getting fixes, and the agent bridge, the testing kit and other copies of the package on the page no longer agree with it.

## Change a Rule

Each rule a behavior follows is an option. The rating wraps from the last star to the first because it passes `loop`. To stop at either end, change that option:

```ts
// not checked
loop: () => false,
```

Most options are functions, so a rule can depend on state or on the component's own options; they run each time the behavior needs an answer. For roving focus: `orientation`, `loop`, `skipDisabled`, `preferred`, `remember`, `typeahead`, `page` and `items`. Each behavior's page lists its options.

One option goes further. `move` replaces every built-in key, which fits a layout the built-in keys don't describe, like a board or a keypad (`spatialMove()` covers a grid). To add one key and keep the rest, wrap the call.

## Add a Key

Roving focus doesn't listen for keys by itself. The star's `on.keydown` calls `roving.keydown`, so you can handle a key before the behavior sees it. Here the number keys jump to a star:

```ts
// not checked
keydown: (event, ctx) => {
  const modified = event.ctrlKey || event.metaKey || event.altKey;
  if (!modified && ctx.api.roving.keys().includes(event.key)) {
    event.preventDefault();
    ctx.api.roving.focus(event.key);
    ctx.api.set(Number(event.key), 'list-navigation', event);
    return;
  }
  const to = ctx.api.roving.keydown(event);
  if (to) ctx.api.set(Number(to), 'list-navigation', event);
},
```

- `roving.keys()` lists the stars the keyboard reaches. Each star's key is its value, so pressing 4 finds the fourth star.
- `roving.focus(key)` moves focus to that star, and the tab stop with it.
- Every other key still reaches `roving.keydown`, so the arrows, Home and End work as before.

## Take a Key Away

To drop a key, return before the call. With this at the top of `keydown`, Home and End no longer change the rating, and the browser handles them as usual:

```ts
// not checked
if (event.key === 'Home' || event.key === 'End') return;
```

## Choose What a Move Does

`roving.keydown` moves focus and returns the key it moved to, or `undefined` for a key that isn't its own. What a move means is up to the component: the rating selects the star it lands on (selection follows focus, as in a radio group); a toolbar ignores the result, so focus moves and nothing else changes; a listbox hands the key to `createSelection`, whose `followFocus` option decides.

## Extend a Behavior

To use the number keys in other components, move them into a function that wraps the behavior and returns it with your `keydown` in place of the original:

```ts title="numberKeys.ts"
import {
  createRovingFocus,
  type PrimitiveContext,
  type RovingFocus,
  type RovingFocusOptions,
} from '@wallarm-org/behaviors';

/** Roving focus where a digit key focuses the item whose key it is. */
export function createNumberKeys<O, S>(
  ctx: PrimitiveContext<O, S>,
  options: RovingFocusOptions<S>,
): RovingFocus {
  const roving = createRovingFocus(ctx, options);
  return {
    ...roving,
    keydown(event: KeyboardEvent) {
      const modified = event.ctrlKey || event.metaKey || event.altKey;
      if (!modified && roving.keys().includes(event.key) && roving.focus(event.key)) {
        event.preventDefault();
        return event.key;
      }
      return roving.keydown(event);
    },
  };
}
```

- It takes the same context and options as `createRovingFocus`, so each component still passes its own rules.
- `...roving` keeps `register`, `tabIndex`, `keys` and the rest.
- Its `keydown` returns what the original returns, so a component treats a number key like any other move.

In `ratingPrimitive.ts`, call `createNumberKeys` in place of `createRovingFocus`; the slots stay as they were.

## Other Behaviors

The other behaviors change in the same places. Their rules are options, and what they decide comes back from the call or goes through `createChange`, where a callback can refuse it:

| Behavior | Rules you can change | What it hands you |
| --- | --- | --- |
| `createRovingFocus` | `orientation`, `loop`, `skipDisabled`, `preferred`, `remember`, `typeahead`, `move`, `page` | each move, returned from `keydown` |
| `createSelection` | `mode`, `deselect`, `followFocus`, `order`, `disabled` | each selection, through `on<Key>Change` |
| `createDisclosure` | `multiple`, `collapsible` | each open and close, through `on<Key>Change` |
| `pushLayer` | `preset`, `dismissOnEscape`, `dismissOnOutsidePress`, `dismissOnFocusOutside`, `modal`, `inside` | each dismissal, in `onDismiss(reason, event)` |
| `createTypeahead` | `timeout` | the index to focus, returned from each call |

A selection limit — three toppings at most — is a rule about values, so it goes where values are decided: the `disabled(key)` option for keys that may never be picked, or the change callback for limits that depend on the current value (next section).

## Refuse a Change

The next two steps need no change to the primitive; they're for whoever renders it. Every change goes through `createChange`, which calls `on<Key>Change` before it writes. The callback can refuse. Here a form keeps its plan while it saves:

```tsx title="Plan.tsx"
import type { ChangeDetails } from '@wallarm-org/behaviors';
import { RadioGroupItem, RadioGroupItemInput, RadioGroupRoot } from '@wallarm-org/behaviors/react';

export function Plan({ saving }: { saving: boolean }) {
  const handleValueChange = (_value: string | null, details: ChangeDetails) => {
    if (saving) details.cancel();
  };
  return (
    <RadioGroupRoot aria-label='Plan' defaultValue='free' onValueChange={handleValueChange}>
      <RadioGroupItem value='free'>
        <RadioGroupItemInput value='free' aria-label='Free' />
      </RadioGroupItem>
      <RadioGroupItem value='team'>
        <RadioGroupItemInput value='team' aria-label='Team' />
      </RadioGroupItem>
    </RadioGroupRoot>
  );
}
```

`details.reason` says why the change came (`item-press`, `list-navigation`), and `details.source` who made it — refuse only an agent's change with `details.source === 'agent'`.

## Refuse a Dismissal

`dismissible={false}` on a dialog or popover refuses Escape, Android's back gesture, an outside press, focus leaving and an agent's close. `onDismissAttempt` hears who tried, so the app can ask. The trigger, a Close part and the app's own `open` still close it. A Close part's `action` runs first: the dialog closes once its Promise resolves, and stays open when it fails.

```tsx title="EditRule.tsx"
import { type ReactNode, useState } from 'react';
import {
  DialogClose,
  DialogContent,
  DialogPositioner,
  DialogRoot,
  DialogTitle,
  DialogTrigger,
} from '@wallarm-org/behaviors/react';

interface EditRuleProps {
  dirty: boolean;
  onSave: () => Promise<void>;
  children: ReactNode;
}

export function EditRule({ dirty, onSave, children }: EditRuleProps) {
  const [asking, setAsking] = useState(false);
  const handleDismissAttempt = () => setAsking(true);
  const handleOpenChange = () => setAsking(false);
  return (
    <DialogRoot
      dismissible={!dirty}
      onDismissAttempt={handleDismissAttempt}
      onOpenChange={handleOpenChange}
    >
      <DialogTrigger>Edit rule</DialogTrigger>
      <DialogPositioner>
        <DialogContent>
          <DialogTitle>Edit rule</DialogTitle>
          {children}
          {asking && <p role='alert'>Save your changes, or discard them.</p>}
          <DialogClose>Discard</DialogClose>
          <DialogClose action={onSave}>Save</DialogClose>
        </DialogContent>
      </DialogPositioner>
    </DialogRoot>
  );
}
```

For an overlay inside another, set it on both: closing the outer one closes the inner one with it.

## Wait for a Handler

Outside a dialog, `useAction` gives any button the same wait. Further presses do nothing until the Promise settles, and `error` is why the last one failed:

```tsx title="BlockButton.tsx"
import { useAction } from '@wallarm-org/behaviors/react';

export function BlockButton({ onBlock }: { onBlock: () => Promise<void> }) {
  const { pending, error, props } = useAction(onBlock);
  return (
    <>
      <button type='button' {...props}>
        {pending ? 'Blocking…' : 'Block IP'}
      </button>
      {error !== undefined && <p role='alert'>The IP wasn't blocked. Try again.</p>}
    </>
  );
}
```

## Handle an Event First

A part runs your handler before its own, and skips its own once your handler calls `preventDefault()`. So a key the page wants back is yours to take:

```tsx title="Formatting.tsx"
import type { KeyboardEvent } from 'react';
import { ToggleGroupItem, ToggleGroupRoot } from '@wallarm-org/behaviors/react';

export function Formatting({ onLeave }: { onLeave: () => void }) {
  // ArrowLeft on the first item leaves the group instead of wrapping to the last.
  const handleFirstKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      onLeave();
    }
  };
  return (
    <ToggleGroupRoot aria-label='Formatting' multiple>
      <ToggleGroupItem value='bold' onKeyDown={handleFirstKeyDown}>
        Bold
      </ToggleGroupItem>
      <ToggleGroupItem value='italic'>Italic</ToggleGroupItem>
    </ToggleGroupRoot>
  );
}
```

A handler on the Root runs after the item's own (the event bubbles up to it), so take a key on the part that owns it.

For a shortcut that works anywhere on the page, register it instead: see [Platform](platform.md).

## Replace One Behavior

When an option, a wrapper and a callback can't express it, write a behavior of your own in the same shape — `create<Thing>(ctx, options)` returning what `api` and the slots need — and keep the others. Give it its own tests with `mount` ([Testing](testing.md)).
