# Controllers

Some code that opens a dialog or reads a component's state isn't inside the component: a route handler, a keyboard shortcut, a data hook, an "Are you sure?" before a delete. A controller is a handle you create outside any component and pass to it as the `controller` option. Its methods call the instance it is attached to.

## Create One

`createController<Api>()` returns the api's methods plus a subscription. Pass it to the Root:

```tsx title="Settings.tsx"
import { createController, type DialogApi } from '@wallarm-org/behaviors';
import {
  DialogClose,
  DialogContent,
  DialogPositioner,
  DialogRoot,
  DialogTitle,
} from '@wallarm-org/behaviors/react';

export const settings = createController<DialogApi>();

export function SettingsDialog() {
  return (
    <DialogRoot controller={settings}>
      <DialogPositioner>
        <DialogContent>
          <DialogTitle>Settings</DialogTitle>
          <DialogClose value='save'>Save</DialogClose>
          <DialogClose>Cancel</DialogClose>
        </DialogContent>
      </DialogPositioner>
    </DialogRoot>
  );
}

/** Opens the settings and says whether they were saved. */
export async function editSettings(): Promise<boolean> {
  const result = await settings.open();
  return result.returnValue === 'save';
}
```

- `open({ payload, signal })` opens it with the reason `imperative` and resolves at the next close with its `reason`, `source` and `returnValue` — the `value` of the Close part that closed it. Escape resolves `{ reason: 'escape-key' }`, and an unmount `{ reason: 'unmount' }`, so an `await` never hangs.
- `payload()` returns the `payload` of the `open()` that opened it, until the close: one dialog, opened for different records. A menu, tooltip or hover card also takes it from its triggers: each `Trigger` with a `value` and a `payload` opens it with that payload, and pressing (or hovering) another while it is open hands it over, with `onPayloadChange(payload, details)` and no `onOpenChange`. `open({ payload })` while open replaces it too; `details.cancel()` keeps the previous one.
- Before it attaches, and once its instance is gone, a controller's methods do nothing and return `undefined`. Development builds warn once for each action called early, like `open()`, but not for reads like `isOpen()`. `isControllerAttached(controller)` says whether it drives an instance now.
- Every component's api works the same way: `createController<SelectApi>()`, `createController<TourApi>()`. A controller never hands out an api's `internal`, which is for adapters.

## Ask a Question

`confirm(options)` asks a yes-or-no question with an alert dialog and resolves with the answer. Mount `OverlayHost` once near the root; it renders each question, one at a time, in order:

```tsx title="DeleteProject.tsx"
import type { ReactNode } from 'react';
import { confirm } from '@wallarm-org/behaviors';
import { OverlayHost } from '@wallarm-org/behaviors/react';

export function App({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <OverlayHost />
    </>
  );
}

export async function deleteProject(remove: () => Promise<void>) {
  const ok = await confirm({
    title: 'Delete this project?',
    description: 'Its rules and history go too.',
    confirmLabel: 'Delete',
    tone: 'destructive',
    requiresHuman: true,
  });
  if (ok) await remove();
}
```

- Confirm resolves `true`; Cancel, Escape and every other close resolve `false`. An alert dialog doesn't close on an outside press.
- Two questions asked at once — a double click — are answered in order, each with its own answer.
- `confirm(options, { signal })` withdraws a question nobody needs answered anymore: when the signal aborts it resolves `false`, closing an open dialog or taking a waiting question out of the queue.
- `requiresHuman: true` refuses an agent's press on the confirm button: the dialog stays open, the agent's step fails, and a person's click still resolves `true`. Use it for anything destructive.
- The host's dialog is unstyled. Pass your own with `<OverlayHost confirm={MyConfirm} />`: it receives `{ entry }`, renders an alert dialog with `entry.controller` and the question from `confirmQuestion(entry.payload)` (the payload is `unknown`), calls `entry.open()` once mounted and `entry.done()` once it has finished closing.

With an alert dialog of your own instead of the host's, pass it `confirm.controller` and give the Close part that agrees `value="confirm"`. `createConfirm({ overlays })` makes a separate `confirm` on its own overlay store, and `createAlertDialogController()` a controller with the alert dialog's defaults.

## Read State

Inside the tree, a part set's `use<Name>State(select)` (`useDialogState`, `useSelectState`…) reads the nearest Root's state: `useDialogState(state => state.open)`. Outside it, a controller's reads (`isOpen()`, `payload()`) answer for the instance it drives, and `subscribe` hears its changes. For every change on the page — analytics, an audit trail — use `observe` from `@wallarm-org/behaviors/agent` instead: it names the component, the reason and the source. See [Agents](agents.md).
