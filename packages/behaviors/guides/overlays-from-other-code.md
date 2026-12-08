<!-- // Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified. -->
# Overlays from Other Code

Every open overlay of this package — dialog, popover, menu, select, tooltip, tour — is a layer on one stack, shared by every copy of the package on the page (Module Federation hosts load several). A modal layer makes the rest of the page `inert` and keeps focus inside; a press outside a popover dismisses it. That is right for the page, and wrong for a few things that must keep working whatever opens on top of them: a toast region, a media player, a support chat, a widget from another package.

`bindPersistentLayer(el)` marks an element that way. While it's bound:

- Modal layers leave it usable instead of making it `inert`, whether they opened before it or after.
- Presses and focus inside it never dismiss a layer. Escape still closes the top layer.

It returns a function that undoes both, so return it from a slot's `bind` or a ref callback. Stacking is up to you (below).

## In a Primitive

A part that must outlive modals binds itself:

```ts title="player.ts"
import { bindPersistentLayer, definePrimitive } from '@wallarm-org/behaviors';

/** A mini player that stays usable while a modal dialog is open. */
export const player = definePrimitive({
  name: 'player',
  state: (_options: Record<string, never>) => ({}),
  api: () => ({}),
  slots: {
    root: { role: 'region', bind: el => bindPersistentLayer(el) },
  },
});
```

The behaviors toast region does this already: a toast's buttons take presses under an open modal, and pressing them doesn't close it.

## Around Code You Don't Own

A toaster or chat widget from another package renders its own element in the page. A modal dialog's backdrop covers it, and the dialog makes it `inert`. Wrap it in an element of your own, show that element in the browser's top layer (above every `z-index`, so above our layers too), and bind it as persistent:

```ts title="keepAboveModals.ts"
import { bindPersistentLayer } from '@wallarm-org/behaviors';

/** Shows `wrapper` above every layer and keeps it usable while a modal is open. */
export function keepAboveModals(wrapper: HTMLElement): () => void {
  wrapper.popover = 'manual';
  wrapper.showPopover();
  const release = bindPersistentLayer(wrapper);
  return () => {
    release();
    wrapper.hidePopover();
  };
}
```

Take the browser's popover box styles off the wrapper, so it stays out of the way and the widget inside keeps its own fixed position:

```css
.above-modals {
  inset: auto;
  width: 0;
  height: 0;
  margin: 0;
  padding: 0;
  border: 0;
  overflow: visible;
  background: none;
}
```

In React, call it from a ref callback; React 19 runs the cleanup it returns when the element leaves:

```tsx title="SupportChat.tsx"
import type { ReactNode } from 'react';
import { keepAboveModals } from './keepAboveModals';

const keep = (el: HTMLDivElement | null) => (el ? keepAboveModals(el) : undefined);

export function AboveModals({ children }: { children: ReactNode }) {
  return (
    <div className='above-modals' ref={keep}>
      {children}
    </div>
  );
}
```

The widget then shows above every modal, its buttons take presses, and pressing them doesn't close the dialog. A popup of ours opened from inside the widget is a layer like any other, but it renders under the top-layer wrapper: open it in the wrapper's own subtree (a portal container inside it), or don't put that widget in the top layer.

## Tell a Dismissal from a Choice

A layer's `onDismiss(reason, event)` hears only dismissals — `escape-key`, `outside-press`, `focus-out` and `parent-close` (`LayerDismissReason`) — never a choice made inside it. Components report both through `onOpenChange(open, details)`, where `details.reason` tells them apart: `close-press` or `item-press` is a choice, the four dismissal reasons are not. An app that saves a draft on dismissal and discards it on Cancel reads the reason.

## Check What's Open

`activeLayers()` lists the open layers of every copy, oldest first, each with its `owner` (`'dialog'`, `'menu'`…); `topLayer()` is the one Escape goes to, and `subscribeLayers(listener)` hears every push and removal. Use them for diagnostics and analytics, not to drive behavior: dismissal already goes to the right layer.
