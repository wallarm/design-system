# Overlay manager

Describe a `Dialog` or `Drawer` once, open it from anywhere with one `await`, and load its code the first time it is needed. Import from `@wallarm-org/design-system/OverlayManager`; it is not in the package root.

## Rules

| Don't | Do |
| --- | --- |
| `React.lazy` in the loader | `() => import('./X').then(m => m.X)` |
| `defineOverlay` or `lazyOverlayBody` in a component or hook | Both at module scope |
| An early return or a conditional root | One root always; states inside `DialogBody` or `DrawerBody` |
| A root in a framed overlay's panel | The root and its content in the frame; the header, body and footer in the panel |
| A frame that renders `children` outside the content | `children` inside `DialogContent` or `DrawerContent` |
| The title only in the lazy panel or part | Also in the skeleton (`DrawerSkeleton title`), or in a header above the part |
| A framed panel that starts its own query | Start it in the frame (`usePrefetchQuery`) or the opener |
| A frame on a small confirm | A whole overlay, preloaded on hover, focus or menu open |
| `data-autofocus` in a header-first panel | None: every open starts on the close button |
| `useOverlayGuard` and an `onOpenChange` override in one overlay | One of them, preferably the hook |
| `onOpenChange={guard}` before `{...controller.rootProps}`, which drops it | `{...controller.rootProps}` first, then `onOpenChange={guard}` |
| An own `onExitComplete` that skips the controller's | Call `controller.rootProps.onExitComplete()` from it |
| A nested confirm beside the root | Inside the root's content, or `useOverlay` from inside |
| An override branch that lets the dismissal through but does not close | End it with `controller.rootProps.onOpenChange(false)` or `controller.close()`; Keep editing and a pending request stay open |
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
- `onError` gets loader and render errors, a payload that throws when read, and a rejected promise passed to `close()`; that `open()` resolves `undefined`. It also gets a guard's `confirm` that throws or rejects, and that overlay stays open. The default is `reportError`, and a nested provider without `onError` reports through the enclosing one's. React also passes render errors to the root's `onCaughtError`, and so does a framed panel's failed load, which surfaces during render: report them in one place.
- An error thrown while an overlay unmounts (an effect cleanup, a ref callback) reaches the nearest error boundary above `OverlayProvider`: keep one there, such as the root route's `errorComponent`. If `onError` itself throws, the throw reaches that boundary for an overlay's render error (a frame or skeleton included) and goes to `reportError` for any other, a failed panel or a guard's `confirm` included, so `open()` never throws.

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
import { type OverlayProps, useOverlayGuard } from '@wallarm-org/design-system/OverlayManager';
import { useToast } from '@wallarm-org/design-system/Toast';

interface DeleteUserDialogProps extends OverlayProps<boolean> {
  userId: string;
  userName: string;
}

export const DeleteUserDialog = ({ userId, userName, controller }: DeleteUserDialogProps) => {
  const deleteUser = useDeleteUser(); // the app's mutation hook
  const toast = useToast();

  // Ignore Escape, an outside click and the close X while the request runs.
  useOverlayGuard({ block: deleteUser.isPending });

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
    <Dialog {...controller.rootProps} width={400} data-testid='delete-user-dialog'>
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

- `controller` carries `rootProps` (`open`, `onOpenChange`, `onExitComplete`) and `close(result)`. Spread `rootProps` onto the root, and guard with `useOverlayGuard` (see Guard dismissal). `close(result)` resolves `open()` with `result`; a dismissal resolves it with `undefined`.
- Keep the one root from the first render to the last: no wrapper whose key or type changes, nothing that suspends above it. An overlay that decides not to show calls `controller.close()` from an effect or a handler.
- A framed overlay's panel renders no root: its frame renders the root and the content, and the panel what goes inside, the header, body and footer (see Show a skeleton while it loads).
- Render the title from the first frame, with placeholder text while data loads. Code that suspends (`useSuspenseQuery`, `use()`, a `React.lazy` tab) needs its own `<Suspense>` below the title, such as inside `DialogBody` or `DrawerBody`; without one, the overlay's own boundary hides the whole overlay until it resolves, and in a framed panel the skeleton comes back, with the panel's `useOverlayGuard` off until the panel shows again. No Suspense boundary may sit between the root and its content.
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
// UnsavedChangesOverlay follows the same shape; a framed overlay adds its frame and skeleton.
```

- A failed load clears, so the next `open()` retries; `React.lazy` would keep the failure forever. An eager definition is `defineOverlay(async () => Component)`. A component without `controller`, with a `key` prop, or a `React.lazy` result fails to compile with the rule in the message.
- The code cache and the double-click rule belong to the definition object. Importing the module loads no overlay code, apart from a framed overlay's frame and skeleton (see Show a skeleton while it loads).

### Guard dismissal

Escape, an outside click, the close X, `DialogClose` and `DrawerClose` all end in `controller.rootProps.onOpenChange(false)`. `useOverlayGuard({ block, confirm })`, called in any component inside the overlay, decides which of them close: while `block` is true, a dismissal runs `confirm` and closes when it resolves `true`; without `confirm` it is ignored, as a pending request needs. The unsaved-changes guard is a managed `Dialog` titled "Unsaved changes", with "Keep editing" in `DialogClose`, "Leave without saving" (both ghost neutral) and "Save changes" (brand):

```tsx
// features/users/EditUserDrawer.tsx
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from '@wallarm-org/design-system/Drawer';
import {
  type OverlayProps,
  useOverlay,
  useOverlayGuard,
} from '@wallarm-org/design-system/OverlayManager';
import { UnsavedChangesOverlay } from './overlays';

export const EditUserDrawer = ({ controller }: OverlayProps) => {
  const unsavedChanges = useOverlay(UnsavedChangesOverlay);
  const { isDirty, isSaving, handleSave } = useEditUserForm(controller); // the app's form

  // The guard is a managed overlay: OverlayProps<'leave' | 'save'>. Keep editing dismisses it (undefined).
  const handleConfirmLeave = async () => {
    const choice = await unsavedChanges.open();
    // handleSave catches its own failure, like handleConfirm above: a toast, and the drawer stays open
    if (choice === 'save') await handleSave(); // closes the drawer on success
    return choice === 'leave';
  };

  // A dirty form asks first; a pending save ignores every dismissal.
  useOverlayGuard({
    block: isDirty || isSaving,
    confirm: isSaving ? undefined : handleConfirmLeave,
  });

  return (
    <Drawer {...controller.rootProps} data-testid='edit-user'>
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

- One `confirm` runs at a time: a second Escape while the guard is on screen, or while its save runs, is ignored. A `confirm` that throws or rejects keeps the overlay open and goes to `onError`.
- It guards user dismissal only: `controller.close()`, a `closeOnChange` change and a provider unmount still close. A Cancel therefore goes in `DrawerClose asChild` (`DialogClose asChild`), which the guard sees. Keep one guard per overlay: a second one warns in development, and so does a guard outside a managed overlay or below an `OverlayScope`, where it does nothing.
- Wrapping the root's `onOpenChange` still works: `{...controller.rootProps}` first, then `onOpenChange={guard}`; a branch that lets the dismissal through ends with `controller.rootProps.onOpenChange(false)` or `controller.close()`, and a pending flag keeps a double Escape from asking twice. Use the hook or this override, not both: the hook blocks the override's `controller.rootProps.onOpenChange(false)`.
- A nested `OverlayProvider` (see Nesting) keyed on the value that drives its drawer's `open` closes its overlays when that value changes, past any guard and with their exit. Without such a key, the drawer's close dismisses them through `onOpenChange(false)`, which the guard sees: one without `confirm` ignores it, one with `confirm` asks over the closing drawer, and the overlay goes, unanswered and without its exit, when the nested provider unmounts. Key the provider; for a drawer driven by a boolean, `closeOnChange={open ? 'open' : null}`.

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
- A second `open()` of one definition in the same provider replaces the first until the store has inserted it (a double click while the code loads, StrictMode's doubled effect), and the first resolves `undefined`. Later calls stack, so guard a double click with a pending flag. A framed overlay is inserted in the click's own task, so on a cold `Drawer` opener the second click lands on the entering backdrop and dismisses the drawer, and `open()` resolves `undefined`, as with any overlay whose code is cached.
- To open on arrival, call `open()` from a `useEffect`, once per mount: `const welcome = useOverlay(WelcomeOverlay); const opened = useRef(false); useEffect(() => { if (opened.current) return; opened.current = true; welcome.open(); }, [welcome]);`. From a layout effect, a ref callback or `componentDidMount`, an `open()` in the commit that changes `closeOnChange` is closed with the old page's overlays.
- `useOverlay` inside a managed overlay loads its definition's code when it mounts. Elsewhere, call `definition.preload()` yourself: on the opener's hover and focus (above); for the next step of a chained flow opened from the page, `NextOverlay.preload()` before `await confirm.open()`; from an effect in the drawer's content, for overlays opened through the nested provider of a controlled drawer (a router-owned drawer is not a managed overlay); or once the browser is idle. It never rejects: it resolves once the code is in (for a framed overlay, its panel's) or once the load fails (the next `open()` or `preload()` retries), so a progress hint built on it says done, not loaded, as the `Lazy Loading` story shows.
- A menu item never takes focus (the menu keeps it and only highlights the item), so its `onFocus` never runs. Preload when the menu opens: `<DropdownMenu onOpenChange={handleMenuOpenChange}>` with `const handleMenuOpenChange = (open: boolean) => { if (open) DeleteUserOverlay.preload(); };`.

## Show a skeleton while it loads

Without a frame, nothing is on screen while an overlay's code loads. A heavy overlay, such as a form drawer, declares a frame and a skeleton: on a cold open the frame's real `Drawer` or `Dialog` opens at once with the skeleton in its content, and the loaded panel replaces the skeleton inside that content.

```tsx
// features/users/overlays.tsx: ships with the opener, so the frame and the skeleton stay light
import type { FC } from 'react';
import { usePrefetchQuery } from '@tanstack/react-query';
import { Drawer, DrawerContent, DrawerSkeleton } from '@wallarm-org/design-system/Drawer';
import { defineOverlay, type OverlayFrameProps } from '@wallarm-org/design-system/OverlayManager';
import type { EditUserPanelProps } from './EditUserPanel'; // a type only: the panel stays lazy

// The one root and its props. It also starts the panel's data while the code loads.
const EditUserFrame: FC<OverlayFrameProps<EditUserPanelProps>> = ({
  userId,
  controller,
  children,
}) => {
  usePrefetchQuery(userQueryOptions(userId)); // the app's query options
  return (
    <Drawer {...controller.rootProps} width={720} data-testid='edit-user'>
      <DrawerContent>{children}</DrawerContent>
    </Drawer>
  );
};

// The panel's title and description as text, two field rows and two footer buttons.
const EditUserSkeleton: FC<EditUserPanelProps> = ({ userName }) => (
  <DrawerSkeleton title='Edit user' description={userName} />
);

export const EditUserOverlay = defineOverlay(
  () => import('./EditUserPanel').then(m => m.EditUserPanel),
  { frame: EditUserFrame, skeleton: EditUserSkeleton },
);
```

`EditUserPanel` takes `OverlayProps<boolean>` with `userId` and `userName`, and returns what `EditUserDrawer` (see Guard dismissal) renders inside its `DrawerContent`, with `userName` as the header's `DrawerDescription`: the header, the body and the footer.

- **The frame** renders one root, spreads `controller.rootProps` onto it and renders `children` inside `DialogContent` or `DrawerContent`; in development, `children` outside the content warns. The root's props (width, test id, close options) live here. The frame and the skeleton get the payload and `controller`, so a name, a width or a test id can follow the payload.
- **The panel** renders no root. It takes `OverlayProps<Result>`, closes with `controller.close(result)` and guards with `useOverlayGuard`. The frame owns `children`, so a payload prop of that name does not compile.
- **The skeleton**, `DrawerSkeleton` or `DialogSkeleton`, shows the panel's `title` and `description` as text: the dialog is named from the first frame, and the header stays put at the swap. A skeleton without a title warns in development. `children` and `footer` replace its two field rows and two footer buttons, such as Delete on the left and Save changes on the right, and `footer={null}` drops the footer. A centred `Dialog` re-centres by half of any height difference.
- **Data.** Start it in the frame, as above, or in the opener's handler: a panel that starts its own query does so only when it commits, at least 300 ms after the skeleton appears. The panel reads it without suspending and shows placeholder rows until it arrives; a read that suspends would close the overlay on a data error.
- **Focus.** Nothing in the skeleton is tabbable, so focus waits on the content. When the panel arrives, focus moves where a warm open puts it: a `data-autofocus` element that can take focus, else the first tabbable one, such as the close button. Focus the user moved stays. While the code loads, Escape, an outside click and a click on the skeleton's close button close the overlay.
- **Header-first.** The frame can also render the header above `children`, with a skeleton for the body and footer only. A cold open then focuses the frame's close button and keeps it there, so keep `data-autofocus` out of that panel.
- **Failure.** A panel that fails to load or render closes the overlay with its exit over the skeleton and reports once to `onError`, also while a dismissed overlay animates out; `open()` resolves `undefined`. After a failed load the next `open()` or `preload()` loads it again; after a render error the next open renders the same code. On React 19, a render error whose commit React still holds back when the overlay is removed, within 300 ms of the skeleton appearing, goes unreported; the next open reports it. A frame or skeleton that throws is a render error: reported once, and removed without the exit.
- **When to frame.** Heavy overlays only: the frame and the skeleton ship with the opener, in a `.tsx` definitions module. A framed cold open shows the skeleton for at least 300 ms on React 19, even when the code is faster (React 18, Claude Design's canvas, shows the panel as soon as its code arrives), so keep confirms and other small overlays whole and preload them on hover, focus or menu open. A framed definition's `preload()` waits for the panel's code, and an open after it shows no skeleton.

A router-owned drawer is not a managed overlay. To keep a heavy body out of its route's chunk, split its content by hand: the drawer keeps its root, its `onOpenChange` guard (`useOverlayGuard` does nothing outside a managed overlay) and its header with the title and description, and renders a part made with `lazyOverlayBody(load, { fallback })` below the header. Create the part at module scope, after the skeleton component the option renders, whose element is created when the module loads: `const UserForm = lazyOverlayBody(() => import('./UserForm').then(m => m.UserForm), { fallback: <UserFormSkeleton /> })`. Shape the skeleton like the body and footer it replaces. The part takes the loaded component's props. Keep `data-autofocus` out of it: a cold open focuses the header's close button and keeps it there, while a warm open would honour it. A part that owns its field state reports dirtiness to the drawer from its change handlers, never from an effect. Outside a managed overlay, a part that fails to load or render goes up to the app's error boundary.

Split only a managed overlay's own root, with a frame: a plain `Dialog` split by hand inside a managed overlay closes that managed overlay when its part fails.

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
```

- Test an opener inside a real `OverlayProvider`: click, `findBy…` the overlay, act in it, and assert on what the `await` led to.
- A test that renders a router mounts `OverlayProvider` where the app does, inside the root route: `createRootRoute({ component: () => <OverlayProvider><Users /></OverlayProvider> })`. Around `<RouterProvider>` or in a shared render wrapper, it renders overlays outside the router: a `strict: false` hook throws at render (`onError` gets it and nothing opens), and `navigate()` throws on click.
- Only `defineOverlay` makes a definition. A hand-written `{ preload }` object does not type-check, because it lacks the `'~types'` brand; cast through, it still does not open, because it has no loader. To stub an overlay in an opener test, define a fake with `defineOverlay(async () => FakeDialog)`, or mock the module its loader imports.
- Test an unguarded, unframed overlay alone with a controller literal, `{ rootProps: { open: true, onOpenChange: rs.fn(), onExitComplete: rs.fn() }, close: rs.fn() }`, and assert that `close` got the result. A guarded or framed overlay, or one that calls `useOverlay`, needs a real provider: open it through `useOverlay`, as above.
- In jsdom a real `Dialog` or `Drawer` reports its exit a frame after it closes. A fixture that skips the contract prints the `[OverlayManager] … was removed by the 1 s fallback` warning.
- A framed overlay is a named dialog while its skeleton shows, so `findByRole('dialog', { name })` matches before the panel: wait for an element of the panel, such as a field, before you act in it. The skeleton's parts have `{id}--skeleton--…` ids, and a hidden `{id}--loading` status says `Loading` a moment after the skeleton appears.
- A closing instance stays mounted during its exit, so a reopen in that window, or two stacked instances of one definition, share test ids such as `{id}--content`. Wait for the closing content to detach, or target the open instance.

## Limits

- Without an `OverlayScope`, a remote with no provider of its own still falls through to the host's.
- Focus return is unchanged from a controlled `Dialog`: focus goes back to the element that had it when the overlay opened (the clicked button in Chrome; in Safari, which does not focus a clicked button, the nearest focusable container or `body`), or to the menu trigger after a menu item. An item picked in the frame of its highlight, as automated clicks do, sends focus to `body`: zag's menu does not cancel its focus frame on close, an open upstream bug.
- A `closeOnChange` change and a provider unmount force the close, and a guard cannot veto them. For a route change from a dirty form, use your router's blocker.

## How it works

- Each instance renders after the provider's children, inside its own error and Suspense boundaries: an overlay that throws or suspends affects only itself.
- On open, zag looks for the content for about a frame and links the title and description once, a frame after open. A Suspense boundary between the root and its content leaves the overlay without a focus trap, Escape or outside click while the scroll lock applies, and a title or description that renders late, such as one only in a framed panel on a cold open, is never linked.
- A framed definition's loader returns the frame at once and starts the panel's load, so the instance is inserted in the click's task, and the frame keeps the one root for its whole life: one enter animation, one content node. The panel's Suspense boundary sits inside the content, and the panel's title takes the skeleton's title id, so the dialog keeps its name. `preload()` is the panel's: it resolves once the code is in or has failed, and loads again after a failure.
- React 19 keeps a Suspense fallback it has shown for at least 300 ms, so a cold open's skeleton stays at least that long; React 18 shows the panel as soon as its code arrives, since it throttles only a reveal that leaves another boundary suspended; once the code is in, the panel renders without suspending, so a warm open shows no skeleton.
- A panel whose code lands after its overlay started closing never shows: the skeleton stays until the overlay is removed, and a panel already on screen stays through the exit.
- zag's trap picks the initial focus once, a frame after open, and on a framed cold open finds only the content. When the panel commits with focus still there, the manager moves it with zag's own `getInitialFocus`, and past an element that cannot take focus to the first tabbable one, as the trap does, so cold and warm opens land on the same element.
- A closed instance is removed when its root reports `onExitComplete`, or 1 s after it closed, even mid-exit, with a warning in development. Keep custom exit animations well under 1 s (the defaults are 150 ms for the content, 200 ms for the backdrop). A Suspense boundary above that re-suspends during an exit, such as a navigation outside a transition to a route still loading, can stall the exit until then.
- React runs an effect again without a remount: under StrictMode in development, after a Suspense boundary above hides and reveals it (layout effects, in production too), and when an `<Activity>` shows it again. A run after the first overlay is in opens another copy, hence the ref in an open-on-arrival effect.
- An `<Activity mode="hidden">` above the provider drops its open overlays without an exit, and their `open()` resolves `undefined`.
- Each managed overlay renders inside a context that `useOverlay` reads to preload on mount: while an inner overlay's code loads nothing is on screen, so an Escape would close the outer one and leave the inner one alone. A framed inner overlay shows its frame at once. `OverlayScope` clears that context too, and the one `useOverlayGuard` reads.
