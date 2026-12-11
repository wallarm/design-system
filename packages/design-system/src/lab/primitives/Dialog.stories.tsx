import { type ChangeEvent, type KeyboardEvent, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import type {
  ChangeDetails,
  CloseOptions,
  DialogReason,
  DismissAttemptDetails,
} from '@wallarm-org/behaviors';
import {
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogPositioner,
  DialogRoot,
  DialogTitle,
  DialogTrigger,
  Portal,
} from '@wallarm-org/behaviors/react';
import { X } from '../../icons';
import {
  backdropClasses,
  buttonBaseRecipe,
  buttonRecipe,
  cn,
  dialogPanelClasses,
  dialogPositionerClasses,
  drawerPanelRecipe,
  drawerPositionerRecipe,
  fieldLabelClasses,
  inputRecipe,
} from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/Dialog',
  component: DialogRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof DialogRoot>;

export default meta;

// The DS Dialog look: its trigger, backdrop, positioner and panel come from recipes. The header,
// body and footer are the DS DrawerHeader / DrawerBody / DrawerFooter token classes, which have
// no recipe yet. The panel is 400px wide, the DS `small` size.
const trigger = cn(
  buttonBaseRecipe({ size: 'medium', fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const backdrop = backdropClasses;
const positioner = cn(drawerPositionerRecipe({ isResizing: false }), dialogPositionerClasses);
const panel = cn(drawerPanelRecipe({ isResizing: false }), dialogPanelClasses, 'w-400');
const header = 'flex items-start justify-between gap-12 px-24 pt-20 pb-16';
const heading = 'flex min-w-0 flex-1 flex-col';
const title = 'font-sans-display text-lg leading-28 font-medium text-text-primary';
const description = 'text-sm text-text-secondary';
const body = 'flex flex-col gap-8 px-24 py-8';
const footer = 'flex items-center justify-end gap-8 px-24 py-16';
// While a Close action runs, every Close part writes `aria-disabled`, and the running one
// `data-pending`.
const pending =
  'aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:before:hidden';
const close = cn(
  buttonBaseRecipe({ size: 'small', iconOnly: true, fullWidth: false }),
  buttonRecipe({ variant: 'ghost', color: 'neutral' }),
  pending,
  'aria-disabled:bg-transparent!',
);
const secondary = cn(
  buttonBaseRecipe({ size: 'large', fullWidth: false }),
  buttonRecipe({ variant: 'ghost', color: 'neutral' }),
  pending,
  'aria-disabled:bg-transparent!',
);
const primary = cn(
  buttonBaseRecipe({ size: 'large', fullWidth: false }),
  buttonRecipe({ variant: 'primary', color: 'brand' }),
  pending,
);
const destructive = cn(
  buttonBaseRecipe({ size: 'large', fullWidth: false }),
  buttonRecipe({ variant: 'primary', color: 'destructive' }),
);
const field = inputRecipe({ error: false, size: 'default' });
const label = cn(fieldLabelClasses, 'flex-col gap-6 w-full');
const alert = 'text-sm text-text-danger';
// A non-modal dialog: the DS dialog panel near the top, clear of the page's buttons. Its
// positioner lets presses through, so the page stays usable.
const topPositioner = cn(positioner, 'justify-start');

/** Click Open dialog: focus moves to the close button, Tab stays inside, and the page behind is inert. Press Escape, click the backdrop or press Cancel: it closes and focus goes back to Open dialog. */
export const Modal: StoryFn<typeof meta> = () => (
  <DialogRoot data-testid='dialog'>
    <DialogTrigger className={trigger}>Open dialog</DialogTrigger>
    <Portal>
      <DialogBackdrop className={backdrop} />
      <DialogPositioner className={positioner}>
        <DialogContent className={panel}>
          <div className={header}>
            <div className={heading}>
              <DialogTitle className={title}>Rename rule</DialogTitle>
              <DialogDescription className={description}>
                The page behind is inert until this closes.
              </DialogDescription>
            </div>
            <DialogClose aria-label='Close' className={close}>
              <X />
            </DialogClose>
          </div>
          <div className={body}>
            <label className={label}>
              Name
              <input className={field} placeholder='Rule name…' />
            </label>
          </div>
          <div className={footer}>
            <DialogClose className={secondary}>Cancel</DialogClose>
            <DialogClose className={primary}>Save</DialogClose>
          </div>
        </DialogContent>
      </DialogPositioner>
    </Portal>
  </DialogRoot>
);

const save = () =>
  new Promise<void>(resolve => {
    setTimeout(resolve, 2000);
  });

/** Open Edit rule and press Save: for two seconds every close button is disabled and dimmed, and Escape and the backdrop do nothing. The dialog closes once the save resolves. */
export const AsyncAction: StoryFn<typeof meta> = () => (
  <DialogRoot data-testid='dialog'>
    <DialogTrigger className={trigger}>Edit rule</DialogTrigger>
    <Portal>
      <DialogBackdrop className={backdrop} />
      <DialogPositioner className={positioner}>
        <DialogContent className={panel}>
          <div className={header}>
            <div className={heading}>
              <DialogTitle className={title}>Edit rule</DialogTitle>
              <DialogDescription className={description}>
                Saving takes two seconds; Escape waits for it.
              </DialogDescription>
            </div>
            <DialogClose aria-label='Close' className={close}>
              <X />
            </DialogClose>
          </div>
          <div className={body}>
            <label className={label}>
              Name
              <input className={field} placeholder='Rule name…' />
            </label>
          </div>
          <div className={footer}>
            <DialogClose className={secondary}>Cancel</DialogClose>
            <DialogClose action={save} className={primary}>
              Save
            </DialogClose>
          </div>
        </DialogContent>
      </DialogPositioner>
    </Portal>
  </DialogRoot>
);

/** Click Open panel: the dialog opens near the top with no backdrop, and focus moves to its close button. Press Shift+Tab: focus leaves for Copy link on the page, and the dialog closes. */
export const NonModal: StoryFn<typeof meta> = () => (
  <DialogRoot data-testid='dialog' modal={false}>
    <div className='flex gap-8'>
      <DialogTrigger className={trigger}>Open panel</DialogTrigger>
      <button type='button' className={trigger}>
        Copy link
      </button>
    </div>
    <Portal>
      <DialogPositioner className={topPositioner}>
        <DialogContent className={panel}>
          <div className={header}>
            <div className={heading}>
              <DialogTitle className={title}>Details</DialogTitle>
              <DialogDescription className={description}>
                Tab leaves; focus moving out closes it.
              </DialogDescription>
            </div>
            <DialogClose aria-label='Close' className={close}>
              <X />
            </DialogClose>
          </div>
        </DialogContent>
      </DialogPositioner>
    </Portal>
  </DialogRoot>
);

/** Open Edit draft and press Escape or click the backdrop: it stays open and asks you to save or discard. Discard and Save close it. */
export const UnsavedChanges: StoryFn<typeof meta> = () => {
  const [asked, setAsked] = useState<DismissAttemptDetails['reason'] | null>(null);

  const handleDismissAttempt = (details: DismissAttemptDetails) => setAsked(details.reason);
  const handleOpenChange = () => setAsked(null);

  return (
    <DialogRoot
      data-testid='dialog'
      dismissible={false}
      onDismissAttempt={handleDismissAttempt}
      onOpenChange={handleOpenChange}
    >
      <DialogTrigger className={trigger}>Edit draft</DialogTrigger>
      <Portal>
        <DialogBackdrop className={backdrop} />
        <DialogPositioner className={positioner}>
          <DialogContent className={panel}>
            <div className={header}>
              <div className={heading}>
                <DialogTitle className={title}>Edit draft</DialogTitle>
                <DialogDescription className={description}>
                  The draft has unsaved changes.
                </DialogDescription>
              </div>
            </div>
            <div className={body}>
              <label className={label}>
                Name
                <input className={field} defaultValue='Block scanners' />
              </label>
              {asked && (
                <p role='alert' className={alert} data-testid='dialog-asked'>
                  Save your changes, or discard them ({asked}).
                </p>
              )}
            </div>
            <div className={footer}>
              <DialogClose className={secondary}>Discard</DialogClose>
              <DialogClose className={primary}>Save</DialogClose>
            </div>
          </DialogContent>
        </DialogPositioner>
      </Portal>
    </DialogRoot>
  );
};

/** Click Delete rule: an alert dialog opens with focus on Cancel, its first Close part. A click on the backdrop does nothing; Escape, Cancel and Delete close it. `role='alertdialog'` alone gives these defaults. */
export const AlertDialog: StoryFn<typeof meta> = () => (
  <DialogRoot data-testid='dialog' role='alertdialog'>
    <DialogTrigger className={trigger}>Delete rule</DialogTrigger>
    <Portal>
      <DialogBackdrop className={backdrop} />
      <DialogPositioner className={positioner}>
        <DialogContent className={panel}>
          <div className={header}>
            <div className={heading}>
              <DialogTitle className={title}>Delete rule?</DialogTitle>
              <DialogDescription className={description}>
                Requests it blocked will pass. This can't be undone.
              </DialogDescription>
            </div>
          </div>
          <div className={footer}>
            <DialogClose className={secondary}>Cancel</DialogClose>
            <DialogClose value='delete' className={destructive}>
              Delete
            </DialogClose>
          </div>
        </DialogContent>
      </DialogPositioner>
    </Portal>
  </DialogRoot>
);

/** Click Expand: the panel opens over the page with no backdrop, and Tab stays inside it, but the page still scrolls and Copy link still works; a click on it closes the panel (`modal='trap-focus'`, as DS CodeSnippet fullscreen). Type a name and press Rename: the form's `method="dialog"` closes it, with `rename` as the close's `returnValue`. */
export const TrapFocusForm: StoryFn<typeof meta> = () => {
  const [result, setResult] = useState<string | undefined>();

  const handleOpenChange = (open: boolean, details: ChangeDetails<DialogReason> & CloseOptions) => {
    if (!open) setResult(details.returnValue ?? 'none');
  };

  return (
    <DialogRoot data-testid='dialog' modal='trap-focus' onOpenChange={handleOpenChange}>
      <div className='flex items-center gap-8'>
        <DialogTrigger className={trigger}>Expand</DialogTrigger>
        <button type='button' className={trigger}>
          Copy link
        </button>
        <span className={description} data-testid='dialog-result'>
          Closed with: {result ?? '—'}
        </span>
      </div>
      <Portal>
        <DialogPositioner className={topPositioner}>
          <DialogContent className={panel}>
            <div className={header}>
              <div className={heading}>
                <DialogTitle className={title}>Rename rule</DialogTitle>
              </div>
              <DialogClose aria-label='Close' className={close}>
                <X />
              </DialogClose>
            </div>
            <form method='dialog'>
              <div className={body}>
                <label className={label}>
                  Name
                  <input className={field} defaultValue='Block scanners' />
                </label>
              </div>
              <div className={footer}>
                <button type='submit' value='rename' className={primary}>
                  Rename
                </button>
              </div>
            </form>
          </DialogContent>
        </DialogPositioner>
      </Portal>
    </DialogRoot>
  );
};

/** Open Rename rule and type in Name: the first Escape puts the saved name back and keeps the dialog open, as an inline editor cancels its edit. With the name unchanged, Escape closes the dialog. */
export const EscapeInsideField: StoryFn<typeof meta> = () => {
  const saved = 'Block scanners';
  const [draft, setDraft] = useState(saved);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => setDraft(event.target.value);
  // The field takes Escape while it has an edit to cancel: the dialog hears the key after it.
  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Escape' || draft === saved) return;
    event.preventDefault();
    setDraft(saved);
  };

  return (
    <DialogRoot data-testid='dialog'>
      <DialogTrigger className={trigger}>Rename rule</DialogTrigger>
      <Portal>
        <DialogBackdrop className={backdrop} />
        <DialogPositioner className={positioner}>
          <DialogContent className={panel}>
            <div className={header}>
              <div className={heading}>
                <DialogTitle className={title}>Rename rule</DialogTitle>
                <DialogDescription className={description}>
                  Escape cancels the edit first, then closes.
                </DialogDescription>
              </div>
              <DialogClose aria-label='Close' className={close}>
                <X />
              </DialogClose>
            </div>
            <div className={body}>
              <label className={label}>
                Name
                <input
                  className={field}
                  data-testid='dialog-name'
                  value={draft}
                  onChange={handleChange}
                  onKeyDown={handleKeyDown}
                />
              </label>
            </div>
          </DialogContent>
        </DialogPositioner>
      </Portal>
    </DialogRoot>
  );
};
