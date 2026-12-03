---
title: Confirmation dialogs
description: Use when an action deletes, disables or overwrites something, or when closing a form would lose unsaved changes, and the user must confirm first.
components: [Dialog, Drawer, Button, Input, Toast, Toaster, OverlayProvider]
keywords: [confirm, confirmation, are you sure, delete, remove, revoke, deactivate, disable, destructive, type to confirm, unsaved changes, leave without saving, discard, modal, alert dialog, ConfirmDialog]
order: 30
---

# Confirmation dialogs

A confirmation dialog asks one question about one action, then runs that action or cancels it. Compose it from `Dialog` parts. There is no `ConfirmDialog`, `AlertDialog`, `useConfirm` or `UnsavedChangesDialog`.

## When to use

| Need | Use | Not |
| --- | --- | --- |
| Delete, revoke, deactivate, disable | `Dialog width={400}`, confirm `color='destructive'` | A toast with Undo, or a `Switch` that silently removes access |
| Activate or enable | `Dialog width={400}`, default brand confirm | `color='destructive'` |
| Delete that also breaks linked objects | Type-to-confirm: no `width` (560) + `Input` | A longer description |
| Closing a drawer with unsaved edits | Unsaved-changes guard, no `width` (560) | `window.confirm` or `closeOnEscape={false}` |
| Continue despite a warning | `Dialog width={400}`, brand "Create anyway" | An `Alert` to dismiss first |
| Reversible action that loses no data | No dialog; run it and show a toast | A confirmation |
| Several fields before acting | [Create and edit forms](create-edit-forms.md) | A form inside `DialogBody` |
| Report the result | A toast | A second dialog that says "Done" |

## Rules

### Structure

- Import every `Dialog*` part from `@wallarm-org/design-system/Dialog`. `Dialog` is not exported from the package root.
- Use `width={400}` for delete, state change and proceed-anyway. Omit `width` (560) for type-to-confirm and unsaved changes. **Never** use `960` for a confirmation.
- Write the width as a number; `DIALOG_SIZES` and a `size` prop do not exist. If the description wraps, keep 400.
- Footer order, left to right: Cancel, then confirm. The confirm button is always rightmost.
- Confirm buttons use the default `variant='primary'`. Every other footer button is `variant='ghost' color='neutral'`.
- **Never** use `color='destructive'` for an action that grants access or creates something.
- Wrap Cancel in `DialogClose asChild`. **Never** wrap the confirm button in `DialogClose`: it closes the dialog before the request runs.
- **Never** add a close button to `DialogHeader`. It renders the close X itself.
- There is no `onConfirm`, `onCancel`, `confirmLabel`, `destructive` or `loading` prop on `Dialog`, no `DialogAction`/`DialogCancel`, and no initial-focus prop.

### Spacing

- The parts own all padding (header `pt-20 pb-16 px-24`, body `px-24 py-8`, footer `px-24 py-16 gap-8`). Keep the body's 8px though Figma draws the input flush.
- **Never** add `p-*`, `gap-*` or `space-y-*` around dialog content, wrap footer buttons in a `div`/`HStack`, or pass `size` to them (default 36px).
- **Never** pass `className` to `DialogHeader`, `DialogBody` or `DialogFooter`. They take only `children` and `ref`.

### Behavior

- While the request runs, pass `loading={pending}` to confirm (it also disables it; do not add `disabled={pending}`) and ignore close requests. Close only on success; on failure keep it open with an error toast.
- If the dialog closes, reset the type-to-confirm input to `''`. Match the entity name exactly, case-sensitive.
- If a plain dialog opens from a `Drawer`, render it inside `DrawerContent`. A managed one opens beside the app, or through an `OverlayProvider` in a drawer that closes from outside. See [Layering](../foundations/layering.md).
- To guard unsaved changes, intercept `onOpenChange(false)` on the `Drawer`. One handler covers the close X, `Escape` and outside click.
- **Never** open a confirmation from a toast or from another confirmation.
- Use one controlled `open` state per dialog, set by the control that starts the action. If several places open it, use a managed overlay (below).

### Managed confirmation

Define the dialog once and open it from any row, menu or drawer. It renders one `Dialog` root and spreads `controller.rootProps` onto it; `open()` resolves with the value passed to `controller.close`, or `undefined` when dismissed.

```tsx
import { Outlet, useMatches } from '@tanstack/react-router';
import { AppShell } from '@wallarm-org/design-system/AppShell';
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
import {
  defineOverlay,
  OverlayProvider,
  type OverlayProps,
  useOverlay,
} from '@wallarm-org/design-system/OverlayManager';
import { useToast } from '@wallarm-org/design-system/Toast';

interface DeleteUserDialogProps extends OverlayProps<boolean> {
  userId: string;
  userName: string;
}

export const DeleteUserDialog = ({ userId, userName, controller }: DeleteUserDialogProps) => {
  const deleteUser = useDeleteUser(); // the app's mutation hook
  const toast = useToast();
  // Ignore close requests while the request runs.
  const handleOpenChange = (open: boolean) => {
    if (!deleteUser.isPending) controller.rootProps.onOpenChange(open);
  };
  // Close only on success; on failure it stays open. The success toast lives here too: a forced
  // close (navigation) resolves open() with undefined even when the request then succeeds.
  const handleConfirm = async () => {
    try {
      await deleteUser.mutateAsync(userId);
    } catch (error) {
      const description = error instanceof Error ? error.message : undefined;
      toast.create({ type: 'error', title: 'Delete failed', description });
      return;
    }
    controller.close(true);
    toast.create({ type: 'default', title: 'User deleted' });
  };
  return (
    <Dialog {...controller.rootProps} onOpenChange={handleOpenChange} width={400}>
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
          <Button color='destructive' loading={deleteUser.isPending} onClick={handleConfirm}>
            Delete user
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// overlays.ts: importing it does not load the dialog.
export const DeleteUserOverlay = defineOverlay(() =>
  import('./DeleteUserDialog').then(m => m.DeleteUserDialog),
);

// routes/__root.tsx: one OverlayProvider per app and one per remote, around everything the root
// route renders; the host wraps each embedded remote in <OverlayScope>. The key is a string or
// number: the leaf match's pathname, since a match id also changes with loaderDeps.
// A drawer that can close from outside (?user=) mounts its own
// <OverlayProvider closeOnChange={userId}> inside DrawerContent; call useOverlay below it.
export const RootRoute = () => {
  const pathname = useMatches({ select: matches => matches.at(-1)?.pathname });
  return (
    <OverlayProvider closeOnChange={pathname}>
      <AppShell>
        <Outlet />
      </AppShell>
    </OverlayProvider>
  );
};

// clearSelection is the page's. Hover and focus load the dialog's code before the click.
export const DeleteUserButton = ({ userId, userName }: { userId: string; userName: string }) => {
  const deleteUserOverlay = useOverlay(DeleteUserOverlay);
  const handlePreload = () => DeleteUserOverlay.preload();
  const handleDelete = async () => {
    if (await deleteUserOverlay.open({ userId, userName })) clearSelection();
  };
  return (
    <Button onPointerEnter={handlePreload} onFocus={handlePreload} onClick={handleDelete}>
      Delete user
    </Button>
  );
};
```

### Copy

| Part | Write | Not |
| --- | --- | --- |
| Title | "Delete user?" / bulk "Delete 3 users?" | "Are you sure?", "Warning", "Delete", "Delete selected?" |
| Title, unsaved changes | "Unsaved changes" | "Discard changes?" |
| Description | "This permanently deletes {name} and all their access. You can't undo this." | "This action cannot be undone." with no object named |
| Description, bulk | "This permanently deletes 3 users and all their access. You can't undo this." | Naming only the first user |
| Description, reversible | "{name} loses access until you reactivate them. Their roles and data are kept." | Hiding what is kept |
| Confirm | "Delete user" / bulk "Delete 3 users" | "OK", "Yes", "Confirm", "Delete", "Delete all" |
| Cancel | "Cancel" | "No", "Close", "Back" |
| Footer, unsaved changes | "Keep editing", "Leave without saving" (both ghost neutral), "Save changes" (brand) | "Cancel" |
| Type-to-confirm placeholder | `Enter "{name}" to confirm` | "Type here" |
| Toast | "User deleted" / "3 users deleted" | "Success!", "User was deleted successfully." |

- Title is `<Verb> <object>?` in sentence case. Confirm repeats that verb and noun without `?`.
- Name the specific object in the description, and end with what can be undone or what is kept. If nothing can be undone, write "You can't undo this."
- If Figma's confirm label differs from the title ("Delete rule?" / "Delete permission"), use the title's noun.

## Examples

A delete confirmation with pending, success and failure handling.

```story
Default
```

A state change that grants access uses the default brand confirm.

```story
Activate
```

Type-to-confirm omits `width` and keeps confirm disabled until the name matches.

```story
TypeToConfirm
```

An unsaved-changes guard intercepts the drawer's close and renders the dialog inside `DrawerContent`.

```story
UnsavedChanges
```

## States

| State | Show | Example component |
| --- | --- | --- |
| Idle | Question, consequence, Cancel and confirm enabled | `Dialog` |
| Type-to-confirm, empty or wrong | Confirm disabled | `Button disabled={value !== name}` |
| Type-to-confirm, matches | Confirm enabled | `Button` |
| Pending | Spinner on confirm, dialog stays open, close ignored | `Button loading={pending}` |
| Success | Dialog closes, then a toast | `toast.create({ type: 'default' })` |
| Failure | Dialog stays open, error toast, confirm enabled again | `toast.create({ type: 'error' })` |

## What your app owns

- The request, `pending` state, error handling and blocking close while pending.
- Type-to-confirm matching and resetting the input on close.
- Dirty tracking (your form library's flag) and intercepting the drawer close.
- Route changes and tab close from a dirty form: use your router's blocker and `beforeunload`. The design system does not handle them.
- Result toasts: `useToast` from `@wallarm-org/design-system/Toast`, with one `Toaster` at the app root.
- All copy, including entity names.

## Related

- [Action-result toasts](feedback-toasts.md): the toast after a confirmed action.
- [Entity detail drawer](detail-drawer.md): opens delete and state-change dialogs from its Actions menu.
- [Create and edit forms](create-edit-forms.md): forms that need the unsaved-changes guard.
- [Layering](../foundations/layering.md): nesting a `Dialog` inside a `Drawer`.
- [Spacing](../foundations/spacing.md) and [Typography](../foundations/typography.md): the dialog's built-in padding and text styles.
