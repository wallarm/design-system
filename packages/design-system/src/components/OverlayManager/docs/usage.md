# Overlay manager

Describe a `Dialog` or `Drawer` once, open it from anywhere with one `await`, and load its code the first time it is needed. Import from `@wallarm-org/design-system/OverlayManager`; it is not in the package root.

## Rules

| Don't | Do |
| --- | --- |
| `React.lazy` in the loader | `() => import('./X').then(m => m.X)` |
| `defineOverlay` in a component or hook | `defineOverlay` at module scope |
| An early return or a conditional root | One root always; states inside `DialogBody` or `DrawerBody` |
| `onOpenChange={guard}` before `{...controller.rootProps}`, which drops it | `{...controller.rootProps}` first, then `onOpenChange={guard}` |
| An own `onExitComplete` that skips the controller's | Call `controller.rootProps.onExitComplete()` from it |
| A nested confirm beside the root | Inside the root's content, or `useOverlay` from inside |
| A guard branch that lets the dismissal through but does not close | End it with `controller.rootProps.onOpenChange(false)` or `controller.close()`; Keep editing and a pending request stay open |
| `await open()` inside `startTransition` or a form action | Await it in an event handler; start the transition after |
| `controller.close(promise)` | Await the work, then `controller.close(value)` |
| A class instance or a fetched query result as the payload | A plain object with ids; fetch inside the overlay |
| Route-scoped router hooks in an overlay | Ids in the payload; `useNavigate`, `strict: false` hooks |
| The success toast after `await open()` | The toast in the overlay, after `controller.close(true)` |
| `navigate()` before `controller.close()` | `controller.close(result)`, then navigate |
| `useOverlay` above `<Drawer>` in a router-owned drawer | `useOverlay` inside the drawer's nested `OverlayProvider` |
| `closeOnChange` from `location` | The committed leaf match's `pathname` |
| `<OverlayProvider closeOnChange>` (a boolean) | A string or number key |
| A remote without its own `OverlayProvider` | One per remote, and `OverlayScope` around each embedded one |
| `lazyOverlayBody` in a component or hook | `lazyOverlayBody` at module scope, in its shell's module |
| The title or description in the heavy part | Both in the shell's header |
| `data-autofocus` in the heavy part | None: every open starts on the close button |
| The dirty flag reported from an effect | Report it from the change handler |
| The skeleton as a `fallback` prop on the part | `lazyOverlayBody(load, { fallback })` |

## When to use

Use it for an overlay that several places open (a delete confirm reached from a row menu, a detail drawer and a bulk bar) or one heavy enough to load lazily.

Keep a plain controlled `Dialog` when one control opens it: it is simpler. Keep a controlled `Drawer` for an inspector that follows the selection (the page highlights the open row, another row retargets it in place) and for a router-owned detail drawer; their dialogs open through a nested `<OverlayProvider closeOnChange={id}>` inside `DrawerContent` (see Nesting).

## Set up

Mount one `OverlayProvider` per app and one per remote in the root route component, below every provider its overlays need (query client, router, SDK context), even ones that component renders, and around everything it renders, not only `<Outlet />`. With no provider above it, `useOverlay` throws `useOverlay must be used inside an <OverlayProvider>`.

```tsx
// routes/__root.tsx
import { Outlet, useMatches } from '@tanstack/react-router';
import { AppShell } from '@wallarm-org/design-system/AppShell';
import { OverlayProvider } from '@wallarm-org/design-system/OverlayManager';
import { useToast } from '@wallarm-org/design-system/Toast';

// useOrgId and captureException are the app's own.
export const RootRoute = () => {
  const toast = useToast();
  const pathname = useMatches({ select: matches => matches.at(-1)?.pathname });
  const orgId = useOrgId();

  const handleOverlayError = (error: unknown) => {
    captureException(error);
    const description = error instanceof Error ? error.message : undefined;
    toast.create({ type: 'error', title: 'Open failed', description });
  };

  return (
    <OverlayProvider closeOnChange={`${orgId}:${pathname}`} onError={handleOverlayError}>
      <AppShell>
        <Outlet />
      </AppShell>
    </OverlayProvider>
  );
};
```

- `closeOnChange` closes every overlay opened before its value changed: open ones play their exit, loading ones never appear, later ones stay. Pass a string or number that changes when the new page commits, from the first render (`undefined` turning into a key counts as a change). On TanStack Router use the leaf match's `pathname`, not `location`, which changes while the old page is still on screen, and not the match `id`, which carries `loaderDeps` (`?page=2` would count). Add the org id to close on a tenant switch. Without the prop, overlays stay open across navigation.
- `onError` gets loader and render errors, a payload that throws when read, and a rejected promise passed to `close()`; that `open()` resolves `undefined`. The default is `reportError`, and a nested provider without `onError` reports through the enclosing one's. React also passes render errors to the root's `onCaughtError`, and so does a split overlay's failed heavy-part load, which surfaces during render: report them in one place.
- An error thrown while an overlay unmounts (an effect cleanup, a ref callback) reaches the nearest error boundary above `OverlayProvider`: keep one there, such as the root route's `errorComponent`. If `onError` itself throws, the throw reaches that boundary for an overlay's render error and goes to `reportError` for any other, a split overlay's failed heavy part included, so `open()` still resolves.

## Define an overlay

An overlay is a component that takes `OverlayProps<Result>` plus its payload props and renders one `Dialog` or `Drawer` root, which carries its `data-testid`.

```tsx
// features/users/DeleteUserDialog.tsx
import { Button } from '@wallarm-org/design-system/Button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@wallarm-org/design-system/Dialog';
import type { OverlayProps } from '@wallarm-org/design-system/OverlayManager';
import { useToast } from '@wallarm-org/design-system/Toast';

interface DeleteUserDialogProps extends OverlayProps<boolean> {
  userId: string;
  userName: string;
}

export const DeleteUserDialog = ({ userId, userName, controller }: DeleteUserDialogProps) => {
  const deleteUser = useDeleteUser(); // the app's mutation hook
  const toast = useToast();

  // Ignore Escape, an outside click and the close X while the request runs.
  const handleOpenChange = (open: boolean) => {
    if (!deleteUser.isPending) controller.rootProps.onOpenChange(open);
  };

  const handleConfirm = async () => {
    try {
      await deleteUser.mutateAsync(userId);
    } catch (error) {
      const description = error instanceof Error ? error.message : undefined;
      toast.create({ type: 'error', title: 'Delete failed', description });
      return; // stays open
    }
    controller.close(true);
    toast.create({ type: 'default', title: 'User deleted' });
  };

  return (
    <Dialog
      {...controller.rootProps}
      onOpenChange={handleOpenChange}
      width={400}
      data-testid='delete-user-dialog'
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete user?</DialogTitle>
          <DialogDescription>
            This permanently deletes {userName} and all their access. You can't undo this.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant='ghost' color='neutral'>
              Cancel
            </Button>
          </DialogClose>
          <Button
            color='destructive'
            loading={deleteUser.isPending}
            onClick={handleConfirm}
            data-testid='delete-user-confirm'
          >
            Delete user
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
```

- `controller` carries `rootProps` (`open`, `onOpenChange`, `onExitComplete`) and `close(result)`. Spread `rootProps` onto the root and override only `onOpenChange`, to guard. `close(result)` resolves `open()` with `result`; a dismissal resolves it with `undefined`.
- Keep the one root from the first render to the last: no wrapper whose key or type changes, nothing that suspends above it. An overlay that decides not to show calls `controller.close()` from an effect or a handler.
- Render the title from the first frame, with placeholder text while data loads. Code that suspends (`useSuspenseQuery`, `use()`, a `React.lazy` tab) needs its own `<Suspense>` below the title, such as inside `DialogBody` or `DrawerBody` (`lazyOverlayBody` brings one for the part it loads); without one, the overlay's own boundary hides the whole overlay until it resolves. No Suspense boundary may sit between the root and its content.
- A promise passed to `close()` is followed, and `open()` resolves with its value. But the overlay closes at once, and a rejection reaches only `onError`.
- A `closeOnChange` change or a provider unmount resolves `open()` with `undefined` even when the request then succeeds, so do what must follow a success inside the overlay, and close before you navigate.
- An overlay reads the React context above `OverlayProvider`, not its opener's: put the providers it needs up there. A hook that needs a page-level provider (filters, selection, a form) throws, which reaches `onError`, or reads that context's default.
- The payload is a snapshot taken at `open()` and spread into props: ids, plus page data the overlay cannot read itself (filters, selection). A query result passed in goes stale, and a class instance loses its prototype getters and methods (a dev warning says so). Callbacks and elements may travel too, such as `onConfirm` or a `body` element: both are captured at `open()`, and the element renders under the provider's context, not the opener's.
- Route-scoped router hooks throw once their route is gone, and a closing overlay keeps rendering after the page has changed. `useNavigate`, `useRouter` and `strict: false` hooks are fine.
- A confirm rendered beside the root loses its exit when the instance is removed.

Collect the definitions in a small module:

```ts
// features/users/overlays.ts
import { defineOverlay } from '@wallarm-org/design-system/OverlayManager';

export const DeleteUserOverlay = defineOverlay(() =>
  import('./DeleteUserDialog').then(m => m.DeleteUserDialog),
);
// EditUserOverlay and UnsavedChangesOverlay follow the same shape; a split overlay's definition
// moves next to its shell.
```

- A failed load clears, so the next `open()` retries; `React.lazy` would keep the failure forever. An eager definition is `defineOverlay(async () => Component)`. A component without `controller`, with a `key` prop, or a `React.lazy` result fails to compile with the rule in the message.
- The code cache and the double-click rule belong to the definition object. Importing the module loads no overlay code; a split overlay's definition sits next to its light shell and loads that shell (see Show a skeleton while it loads).

### Guard dismissal

Escape, an outside click and the close X all go through `onOpenChange`, and a guard decides which of them close. A branch that lets one through must close, or the overlay stays on screen with its `open()` pending; a branch that keeps it open on purpose, such as Keep editing or a pending request, closes nothing. The unsaved-changes guard is a managed `Dialog` titled "Unsaved changes", with "Keep editing" in `DialogClose`, "Leave without saving" (both ghost neutral) and "Save changes" (brand):

```tsx
// features/users/EditUserDrawer.tsx
import { useState } from 'react';
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from '@wallarm-org/design-system/Drawer';
import { type OverlayProps, useOverlay } from '@wallarm-org/design-system/OverlayManager';
import { UnsavedChangesOverlay } from './overlays';

export const EditUserDrawer = ({ controller }: OverlayProps) => {
  const unsavedChanges = useOverlay(UnsavedChangesOverlay);
  const { isDirty, isSaving, handleSave } = useEditUserForm(controller); // the app's form
  // The guard is a managed overlay: OverlayProps<'leave' | 'save'>. Keep editing dismisses it (undefined).
  const [guarding, setGuarding] = useState(false);

  const handleOpenChange = async (open: boolean) => {
    if (isSaving) return; // a pending request: stay open
    if (open || !isDirty) {
      controller.rootProps.onOpenChange(open);
      return;
    }
    if (guarding) return; // a second Escape before the guard is on screen or while its save runs
    setGuarding(true);
    const choice = await unsavedChanges.open();
    // handleSave catches its own failure, like handleConfirm above: a toast, and the drawer stays open
    if (choice === 'save') await handleSave(); // closes the drawer on success
    if (choice === 'leave') controller.close();
    setGuarding(false);
  };

  return (
    <Drawer {...controller.rootProps} onOpenChange={handleOpenChange} data-testid='edit-user'>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Edit user</DrawerTitle>
        </DrawerHeader>
        {/* DrawerBody with the form; DrawerFooter with Save changes: handleSave, loading={isSaving} */}
      </DrawerContent>
    </Drawer>
  );
};
```

A guard hook shared by overlays with different results takes `controller: OverlayController<unknown>`, which accepts any overlay's controller, and leaves with `controller.close()`.

## Open it

`useOverlay(definition)` returns `{ open }`. Await it:

```tsx
// features/users/DeleteUserButton.tsx
import { Button } from '@wallarm-org/design-system/Button';
import { useOverlay } from '@wallarm-org/design-system/OverlayManager';
import { DeleteUserOverlay } from './overlays';

interface DeleteUserButtonProps {
  user: { id: string; name: string };
  onDeleted: () => void;
}

export const DeleteUserButton = ({ user, onDeleted }: DeleteUserButtonProps) => {
  const deleteUser = useOverlay(DeleteUserOverlay);
  const handlePreload = () => DeleteUserOverlay.preload();
  const handleDelete = async () => {
    if (await deleteUser.open({ userId: user.id, userName: user.name })) onDeleted();
  };

  return (
    <Button
      onPointerEnter={handlePreload}
      onFocus={handlePreload}
      onClick={handleDelete}
      data-testid='delete-user'
    >
      Delete user
    </Button>
  );
};
```

- `open()` never rejects. It resolves with the value passed to `close`, or with `undefined` when the overlay is dismissed, closed by a `closeOnChange` change or a provider unmount, or fails to load or render. The caller cannot tell a failed load from a dismissal; `onError` gets the failure.
- It resolves when closing starts, not after the exit, so chained flows feel instant: `if (await confirm.open()) await next.open()`.
- Inside `startTransition`, a form action or `useActionState`, React would hold that transition, and every other one, until the overlay closes. Start it after: `if (await confirm.open()) startTransition(async () => { await deleteUser(id); })`.
- The `useOverlay` result is stable across renders and safe in effect dependencies.
- The overlay keeps its payload and outlives an opener that unmounts first, such as a menu item; the original `await` still resolves.
- A second `open()` of one definition in the same provider replaces the first until the store has inserted it (a double click while the code loads, StrictMode's doubled effect), and the first resolves `undefined`. Later calls stack, so guard a double Escape or click with a pending flag.
- To open on arrival, call `open()` from a `useEffect`, once per mount: `const welcome = useOverlay(WelcomeOverlay); const opened = useRef(false); useEffect(() => { if (opened.current) return; opened.current = true; welcome.open(); }, [welcome]);`. From a layout effect, a ref callback or `componentDidMount`, an `open()` in the commit that changes `closeOnChange` is closed with the old page's overlays.
- `useOverlay` inside a managed overlay loads its definition's code when it mounts. Elsewhere, call `definition.preload()` yourself: on the opener's hover and focus (above); for the next step of a chained flow opened from the page, `NextOverlay.preload()` before `await confirm.open()`; from an effect in the drawer's content, for overlays opened through the nested provider of a controlled drawer (a router-owned drawer is not a managed overlay); or once the browser is idle. It never rejects: it resolves once the code is in (for a split overlay, its shell) or once the load fails (the next `open()` or `preload()` retries), so a progress hint built on it says done, not loaded, as the `Lazy Loading` story shows.
- A menu item never takes focus (the menu keeps it and only highlights the item), so its `onFocus` never runs. Preload when the menu opens: `<DropdownMenu onOpenChange={handleMenuOpenChange}>` with `const handleMenuOpenChange = (open: boolean) => { if (open) DeleteUserOverlay.preload(); };`.

## Show a skeleton while it loads

Nothing is on screen while an overlay's code loads. A heavy overlay, such as a form drawer, can split below its header with `lazyOverlayBody`: its light shell (the root, the content and the header) opens at once, and the heavy part below the header loads behind a skeleton. Keep confirms and other small overlays whole; `preload()` covers them.

```tsx
// features/users/EditUserDrawer.tsx, split: the light shell, which ships with the opener
import { useState } from 'react';
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from '@wallarm-org/design-system/Drawer';
import {
  defineOverlay,
  lazyOverlayBody,
  type OverlayProps,
  useOverlay,
} from '@wallarm-org/design-system/OverlayManager';
import { Skeleton } from '@wallarm-org/design-system/Skeleton';
import { UnsavedChangesOverlay } from './overlays';

// Shaped like the heavy part, footer included. Declared first: the option below creates its
// element when this module loads.
const EditUserFormSkeleton = () => (
  <>
    <DrawerBody>
      <Skeleton width='100%' height='36px' rounded={8} />
    </DrawerBody>
    <DrawerFooter>
      <Skeleton width='122px' height='36px' rounded={8} />
    </DrawerFooter>
  </>
);

// The heavy part, private to this module: DrawerBody with the fields, and DrawerFooter with
// Save changes (form.handleSave, loading={form.isSaving}).
const EditUserForm = lazyOverlayBody(() => import('./EditUserForm').then(m => m.EditUserForm), {
  fallback: <EditUserFormSkeleton />,
});

interface EditUserDrawerProps extends OverlayProps {
  userId: string;
  userName: string;
}

export const EditUserDrawer = ({ userId, userName, controller }: EditUserDrawerProps) => {
  const unsavedChanges = useOverlay(UnsavedChangesOverlay);
  const { data: user } = useUserQuery(userId); // the app's query, which does not suspend
  const form = useEditUserForm(controller, user); // the app's form, kept in the shell
  const { isDirty, isSaving, handleSave } = form;
  const [guarding, setGuarding] = useState(false);

  // The guard from "Guard dismissal": it runs the same save as the form's Save changes.
  const handleOpenChange = async (open: boolean) => {
    if (isSaving) return;
    if (open || !isDirty) {
      controller.rootProps.onOpenChange(open);
      return;
    }
    if (guarding) return;
    setGuarding(true);
    const choice = await unsavedChanges.open();
    if (choice === 'save') await handleSave();
    if (choice === 'leave') controller.close();
    setGuarding(false);
  };

  return (
    <Drawer {...controller.rootProps} onOpenChange={handleOpenChange} data-testid='edit-user'>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Edit user</DrawerTitle>
          <DrawerDescription>{userName}</DrawerDescription>
        </DrawerHeader>
        {user ? <EditUserForm form={form} /> : <EditUserFormSkeleton />}
      </DrawerContent>
    </Drawer>
  );
};

// Next to its shell, which it imports eagerly. Its first open() or preload() also starts the
// form's load.
export const EditUserOverlay = defineOverlay(async () => {
  EditUserForm.preload();
  return EditUserDrawer;
});
```

- Cut inside `DialogContent` or `DrawerContent`, after the header. The shell keeps the root with its props (width, the `onOpenChange` guard), the content, and the header with the title and description: in the heavy part, a cold open leaves them unlinked (see How it works).
- `lazyOverlayBody(load, { fallback })` takes a loader that returns the component itself, as `defineOverlay` does, and the skeleton to show while the code loads. Call it at module scope, below the skeleton: the option's element is created when the module loads, and a `const` read before its declaration throws. The part takes exactly the heavy part's props, a `fallback` prop of its own included.
- Keep the part private to the shell's module, and export the definition from there, not from `overlays.ts`: a definition that imports the shell lazily loads the shell first and starts the heavy part only once the shell renders. The definition's loader starts the part's load on the first `open()` or `preload()` and does not wait for it, so `definition.preload()` resolves when the shell is in: preload the definition on hover, as for any overlay. After a failed load of the heavy part, the next open mounts it afresh and loads it again behind the skeleton, so an opener has no reason to import the part.
- Shape the fallback like what it replaces: a body placeholder, plus a footer placeholder of the same height when the footer is in the heavy part, so nothing moves when it arrives. A centred `Dialog` re-centres when the heights differ, so match the body's height or keep the dialog whole. `lazyOverlayBody` announces the load itself: a hidden polite status (test id `{id}--loading`) says `Loading` a moment after the skeleton appears, after the dialog's own announcement. The skeleton bars stay `aria-hidden`.
- The skeleton is one element, shared by every open of the part. When the heavy part's shape follows its props, let the skeleton read a context that the shell sets around the part, make one part per shape from the same loader and preload each from the definition's loader, or keep the overlay whole.
- The shell ships in the opener's chunk, because its definition imports it, and so does everything the shell imports: the form state with its library, schema and save request, which adds little when the app loads that library anyway. The split pays off when the heavy part's own code (fields, editors, option lists and their data hooks) is what weighs; otherwise keep the overlay whole and preload it on hover.
- Keep ids in the payload, as for any overlay. The shell fetches without suspending (a read that suspends there hides the whole overlay), seeds the form once the data arrives, and renders the same skeleton until then: `{user ? <EditUserForm form={form} /> : <EditUserFormSkeleton />}`.
- Guard state lives in the shell next to `onOpenChange`: the dirty flag and the save the guard runs, which the form's Save changes runs too. With a form library, keep the instance in the shell, where the guard reads its dirty flag, and pass it down. A heavy part that owns its field state instead reports the dirty flag, and the values the save needs, from its change handlers, never from an effect. A Cancel in the heavy part's footer goes in `DrawerClose asChild` (`DialogClose asChild`), which runs the shell's guard; `controller.close()` there would skip it.
- On a cold open, focus goes to the header's close button and stays there when the heavy part arrives. A warm or preloaded open renders the heavy part in its first commit, where a `data-autofocus` would take focus instead, so keep `data-autofocus` out of the heavy part and every open starts on the close button. React's `autoFocus` there would move focus at least 300 ms after a cold open, under a user who may already be typing.
- Escape, an outside click and the close button work while the heavy part loads, through the shell's `onOpenChange`. The shell opens within a microtask or two, so the second click of a double click lands on its backdrop and dismisses it, as with any overlay whose code is cached.
- A heavy part that fails to load or render closes the overlay with its exit animation over the skeleton and reports to `onError`, also when it fails while a dismissed overlay animates out; a failure after the overlay is gone is not reported. `open()` resolves `undefined`. After a failed load the next open loads it again; after a render error it renders the same code again.
- Split only a managed overlay's own root. A plain `Dialog` split this way inside a managed overlay closes that managed overlay when its heavy part fails.

## Nesting

- Overlays of one provider are siblings, stacked in the order they appear: open order, unless an earlier one's code is still loading when a later one's is ready. For a fixed order, `await Promise.all([a.preload(), b.preload()])` first. `useOverlay` inside an overlay opens a sibling above it: the stories' edit drawer opens its delete confirm and its guard that way.
- App-level overlays lose what overlays nested as React children have: same-kind push-back and cascade-dismiss. When a lower overlay closes from outside (its root unmounts, or its controlled `open` flips, like a router-owned drawer on Back), a managed overlay above it stays open.
- A drawer that can close from outside and opens managed overlays mounts its own `OverlayProvider` inside `DrawerContent`, as does a `Drawer` that opens a managed `Drawer` and should scale back:

```tsx
// The router-owned user drawer (?user=). userId, handleDrawerOpenChange and UserDrawerHeader,
// which renders the actions menu that calls useOverlay, are the app's.
import { Drawer, DrawerContent } from '@wallarm-org/design-system/Drawer';
import { OverlayProvider } from '@wallarm-org/design-system/OverlayManager';

<Drawer open={Boolean(userId)} onOpenChange={handleDrawerOpenChange}>
  <DrawerContent>
    <OverlayProvider closeOnChange={userId}>
      <UserDrawerHeader userId={userId} />
    </OverlayProvider>
  </DrawerContent>
</Drawer>;
```

Overlays opened through it are descendants of the drawer's content: they close with it, cascade-dismiss and push-back work, and their errors go to the app provider's `onError`. Key it on the value that drives `open` (the raw id, `null` or `undefined` after Back), never a latched copy: only the key change drops an overlay whose code is still loading. Call `useOverlay` in a component inside it; above `<Drawer>` it resolves to the app's provider.

These overlays also read the drawer's context, which the same definition opened from the list does not: keep page data in the payload. An overlay that must outlive the drawer, such as the Create drawer that Duplicate opens before closing the detail drawer, opens through the app's provider: call that `useOverlay` above `<Drawer>` and pass `open` down.

## Embedded remotes

A remote that shares the host's design-system module (`sharedDesignSystem`, same version) finds the host's provider above it, so its overlays would render with the host's contexts. The embedder (the host, or a remote that embeds another) wraps each embedded remote in `OverlayScope` from its own design-system import:

```tsx
import { SdkRemoteApp } from '@wallarm/sdk'; // the embedder's remote loader
import { OverlayScope } from '@wallarm-org/design-system/OverlayManager';

export const AclSection = ({ basePath }: { basePath: string }) => (
  <OverlayScope>
    <SdkRemoteApp productId='ip-acl' basePath={`${basePath}/acl`} />
  </OverlayScope>
);
```

Below it, `useOverlay` throws until the remote mounts its own `OverlayProvider`. That provider reports to `reportError`, not to the host's `onError`, so give it an `onError` of its own. Directly below the scope, `useOverlay` does not count as inside the host's managed overlay, so it does not preload; inside the remote's own managed overlays it preloads as usual.

## Testing

```tsx
// features/users/DeleteUser.test.tsx
import { expect, it, rs } from '@rstest/core';
import { render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { OverlayProvider } from '@wallarm-org/design-system/OverlayManager';
import { DeleteUserButton } from './DeleteUserButton';
import { DeleteUserDialog } from './DeleteUserDialog';

// AppProviders is the app's own: the query client and API mocks the dialog needs.
it('reports a confirmed delete', async () => {
  const user = userEvent.setup();
  const onDeleted = rs.fn();
  render(
    <AppProviders>
      <OverlayProvider>
        <DeleteUserButton user={{ id: 'u1', name: 'Jane Cooper' }} onDeleted={onDeleted} />
      </OverlayProvider>
    </AppProviders>,
  );

  await user.click(screen.getByTestId('delete-user'));
  await user.click(await screen.findByTestId('delete-user-confirm'));

  await waitFor(() => expect(onDeleted).toHaveBeenCalledOnce());
});

it('closes with true once the user is deleted', async () => {
  const user = userEvent.setup();
  const controller = {
    rootProps: { open: true, onOpenChange: rs.fn(), onExitComplete: rs.fn() },
    close: rs.fn(),
  };
  render(
    <AppProviders>
      <DeleteUserDialog userId='u1' userName='Jane Cooper' controller={controller} />
    </AppProviders>,
  );

  await user.click(screen.getByTestId('delete-user-confirm'));

  await waitFor(() => expect(controller.close).toHaveBeenCalledExactlyOnceWith(true));
});
```

- Test an opener inside a real `OverlayProvider`: click, `findBy…` the overlay, act in it, and assert on what the `await` led to.
- A test that renders a router mounts `OverlayProvider` where the app does, inside the root route: `createRootRoute({ component: () => <OverlayProvider><Users /></OverlayProvider> })`. Around `<RouterProvider>` or in a shared render wrapper, it renders overlays outside the router: a `strict: false` hook throws at render (`onError` gets it and nothing opens), and `navigate()` throws on click.
- Only `defineOverlay` makes a definition. A hand-written `{ preload }` object does not type-check, because it lacks the `'~types'` brand; cast through, it still does not open, because it has no loader. To stub an overlay in an opener test, define a fake with `defineOverlay(async () => FakeDialog)`, or mock the module its loader imports.
- Test one overlay alone with a controller literal, and assert that `close` got the result; `rootProps.onOpenChange` records the dismissals a guard lets through. An overlay that calls `useOverlay` itself still needs a provider.
- In jsdom a real `Dialog` or `Drawer` reports its exit a frame after it closes. A fixture that skips the contract prints the `[OverlayManager] … was removed by the 1 s fallback` warning.
- A split overlay's shell and skeleton come first, and the skeleton can carry the heavy part's `{id}--body` and `{id}--footer` ids: wait for an element of the heavy part, such as a field, before you act in it.
- A closing instance stays mounted during its exit, so a reopen in that window, or two stacked instances of one definition, share test ids such as `{id}--content`. Wait for the closing content to detach, or target the open instance.

## Limits

- Without an `OverlayScope`, a remote with no provider of its own still falls through to the host's.
- Focus return is unchanged from a controlled `Dialog`: focus goes back to the element that had it when the overlay opened (the clicked button in Chrome; in Safari, which does not focus a clicked button, the nearest focusable container or `body`), or to the menu trigger after a menu item. An item picked in the frame of its highlight, as automated clicks do, sends focus to `body`: zag's menu does not cancel its focus frame on close, an open upstream bug.
- A `closeOnChange` change and a provider unmount force the close, and a guard cannot veto them. For a route change from a dirty form, use your router's blocker.

## How it works

- Each instance renders after the provider's children, inside its own error and Suspense boundaries: an overlay that throws or suspends affects only itself.
- On open, zag looks for the content for about a frame and links the title and description once, a frame after open. A Suspense boundary between the root and its content leaves the overlay without a focus trap, Escape or outside click while the scroll lock applies, and a title or description that renders late, such as one in a split overlay's heavy part on a cold open, is never linked.
- React keeps a Suspense fallback it has shown for at least 300 ms, so a split overlay's skeleton stays at least that long on a cold open; `lazyOverlayBody` renders a heavy part whose code is in without suspending, so a warm open shows no skeleton.
- A heavy part whose code lands after its overlay started closing never shows: the skeleton stays until the overlay is removed, and a heavy part already on screen stays through the exit.
- A closed instance is removed when its root reports `onExitComplete`, or 1 s after it closed, even mid-exit, with a warning in development. Keep custom exit animations well under 1 s (the defaults are 150 ms for the content, 200 ms for the backdrop). A Suspense boundary above that re-suspends during an exit, such as a navigation outside a transition to a route still loading, can stall the exit until then.
- React runs an effect again without a remount: under StrictMode in development, after a Suspense boundary above hides and reveals it (layout effects, in production too), and when an `<Activity>` shows it again. A run after the first overlay is in opens another copy, hence the ref in an open-on-arrival effect.
- An `<Activity mode="hidden">` above the provider drops its open overlays without an exit, and their `open()` resolves `undefined`.
- Each managed overlay renders inside a context that `useOverlay` reads to preload on mount: while an inner overlay's code loads nothing is on screen, so an Escape would close the outer one and leave the inner one alone. A split inner overlay shows its shell at once. `OverlayScope` clears that context too.
