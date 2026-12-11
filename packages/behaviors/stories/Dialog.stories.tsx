import { type ChangeEvent, type KeyboardEvent, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  type ChangeDetails,
  type CloseOptions,
  createController,
  type DialogApi,
  type DialogReason,
  type DismissAttemptDetails,
  type PathNode,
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
  SelectContent,
  SelectHiddenSelect,
  SelectItem,
  SelectItemIndicator,
  SelectItemText,
  SelectPositioner,
  SelectRoot,
  SelectTrigger,
  SelectValueText,
} from '@wallarm-org/behaviors/react';
import { Check, ChevronDown, X } from './icons';

const meta = {
  title: 'Behaviors/Primitives/Dialog',
  component: DialogRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof DialogRoot>;

export default meta;

/** Click Open dialog: focus moves to the close button, Tab stays inside, and the page behind is inert. Press Escape, click the backdrop or press Cancel: it closes and focus goes back to Open dialog. */
export const Modal: StoryFn<typeof meta> = () => (
  <DialogRoot data-testid='dialog'>
    <DialogTrigger>Open dialog</DialogTrigger>
    <Portal>
      <DialogBackdrop />
      <DialogPositioner>
        <DialogContent>
          <DialogTitle>Rename rule</DialogTitle>
          <DialogDescription>The page behind is inert until this closes.</DialogDescription>
          <DialogClose aria-label='Close'>
            <X />
          </DialogClose>
          <label>
            Name
            <input placeholder='Rule name…' />
          </label>
          <div>
            <DialogClose>Cancel</DialogClose>
            <DialogClose>Save</DialogClose>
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
    <DialogTrigger>Edit rule</DialogTrigger>
    <Portal>
      <DialogBackdrop />
      <DialogPositioner>
        <DialogContent>
          <DialogTitle>Edit rule</DialogTitle>
          <DialogDescription>Saving takes two seconds; Escape waits for it.</DialogDescription>
          <DialogClose aria-label='Close'>
            <X />
          </DialogClose>
          <label>
            Name
            <input placeholder='Rule name…' />
          </label>
          <div>
            <DialogClose>Cancel</DialogClose>
            <DialogClose action={save}>Save</DialogClose>
          </div>
        </DialogContent>
      </DialogPositioner>
    </Portal>
  </DialogRoot>
);

/** Click Open panel: the dialog opens near the top with no backdrop, and focus moves to its close button. Press Shift+Tab: focus leaves for Copy link on the page, and the dialog closes. */
export const NonModal: StoryFn<typeof meta> = () => (
  <DialogRoot data-testid='dialog' modal={false}>
    <div>
      <DialogTrigger>Open panel</DialogTrigger>
      <button type='button'>Copy link</button>
    </div>
    <Portal>
      <DialogPositioner>
        <DialogContent>
          <DialogTitle>Details</DialogTitle>
          <DialogDescription>Tab leaves; focus moving out closes it.</DialogDescription>
          <DialogClose aria-label='Close'>
            <X />
          </DialogClose>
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
      <DialogTrigger>Edit draft</DialogTrigger>
      <Portal>
        <DialogBackdrop />
        <DialogPositioner>
          <DialogContent>
            <DialogTitle>Edit draft</DialogTitle>
            <DialogDescription>The draft has unsaved changes.</DialogDescription>
            <label>
              Name
              <input defaultValue='Block scanners' />
            </label>
            {asked && (
              <p role='alert' data-testid='dialog-asked'>
                Save your changes, or discard them ({asked}).
              </p>
            )}
            <div>
              <DialogClose>Discard</DialogClose>
              <DialogClose>Save</DialogClose>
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
    <DialogTrigger>Delete rule</DialogTrigger>
    <Portal>
      <DialogBackdrop />
      <DialogPositioner>
        <DialogContent>
          <DialogTitle>Delete rule?</DialogTitle>
          <DialogDescription>
            Requests it blocked will pass. This can't be undone.
          </DialogDescription>
          <div>
            <DialogClose>Cancel</DialogClose>
            <DialogClose value='delete'>Delete</DialogClose>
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
      <div>
        <DialogTrigger>Expand</DialogTrigger>
        <button type='button'>Copy link</button>
        <span data-testid='dialog-result'>Closed with: {result ?? '—'}</span>
      </div>
      <Portal>
        <DialogPositioner>
          <DialogContent>
            <DialogTitle>Rename rule</DialogTitle>
            <DialogClose aria-label='Close'>
              <X />
            </DialogClose>
            <form method='dialog'>
              <label>
                Name
                <input defaultValue='Block scanners' />
              </label>
              <div>
                <button type='submit' value='rename'>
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
      <DialogTrigger>Rename rule</DialogTrigger>
      <Portal>
        <DialogBackdrop />
        <DialogPositioner>
          <DialogContent>
            <DialogTitle>Rename rule</DialogTitle>
            <DialogDescription>Escape cancels the edit first, then closes.</DialogDescription>
            <DialogClose aria-label='Close'>
              <X />
            </DialogClose>
            <label>
              Name
              <input
                data-testid='dialog-name'
                value={draft}
                onChange={handleChange}
                onKeyDown={handleKeyDown}
              />
            </label>
          </DialogContent>
        </DialogPositioner>
      </Portal>
    </DialogRoot>
  );
};

/** Open Edit rule, then Add condition: a second dialog opens over the first, with its own backdrop. Escape closes only the top one, and focus goes back to Add condition; the next Escape closes Edit rule. */
export const Nested: StoryFn<typeof meta> = () => (
  <DialogRoot data-testid='dialog'>
    <DialogTrigger>Edit rule</DialogTrigger>
    <Portal>
      <DialogBackdrop />
      <DialogPositioner>
        <DialogContent>
          <DialogTitle>Edit rule</DialogTitle>
          <DialogDescription>A condition opens in a dialog of its own.</DialogDescription>
          <DialogClose aria-label='Close'>
            <X />
          </DialogClose>
          <DialogRoot data-testid='dialog-nested'>
            <div>
              <DialogTrigger>Add condition</DialogTrigger>
            </div>
            <Portal>
              <DialogBackdrop />
              <DialogPositioner>
                <DialogContent>
                  <DialogTitle>Add condition</DialogTitle>
                  <label>
                    Path
                    <input placeholder='/api/*' />
                  </label>
                  <div>
                    <DialogClose>Cancel</DialogClose>
                    <DialogClose>Add</DialogClose>
                  </div>
                </DialogContent>
              </DialogPositioner>
            </Portal>
          </DialogRoot>
        </DialogContent>
      </DialogPositioner>
    </Portal>
  </DialogRoot>
);

const ACTIONS: PathNode[] = [
  { value: 'block', label: 'Block' },
  { value: 'monitor', label: 'Monitor' },
  { value: 'allow', label: 'Allow' },
];
const actions = () => ACTIONS;

/** Open New rule and open Action: the list paints over the dialog, and Escape closes the list first, then the dialog. A pick stays inside: the dialog doesn't close on a press in the list. */
export const SelectInside: StoryFn<typeof meta> = () => (
  <DialogRoot data-testid='dialog'>
    <DialogTrigger>New rule</DialogTrigger>
    <Portal>
      <DialogBackdrop />
      <DialogPositioner>
        <DialogContent>
          <DialogTitle>New rule</DialogTitle>
          <DialogClose aria-label='Close'>
            <X />
          </DialogClose>
          <SelectRoot
            items={actions}
            name='action'
            positioning={{ placement: 'bottom-start', gutter: 4 }}
            data-testid='dialog-action'
          >
            <SelectTrigger aria-label='Action'>
              <SelectValueText placeholder='Action' />
              <ChevronDown />
            </SelectTrigger>
            <SelectHiddenSelect />
            <Portal>
              <SelectPositioner>
                <SelectContent>
                  {ACTIONS.map(node => (
                    <SelectItem key={node.value} value={node.value}>
                      <SelectItemText>{node.label}</SelectItemText>
                      <SelectItemIndicator>
                        <Check />
                      </SelectItemIndicator>
                    </SelectItem>
                  ))}
                </SelectContent>
              </SelectPositioner>
            </Portal>
          </SelectRoot>
          <div>
            <DialogClose>Cancel</DialogClose>
            <DialogClose>Create</DialogClose>
          </div>
        </DialogContent>
      </DialogPositioner>
    </Portal>
  </DialogRoot>
);

/** The page owns `open`: Open from the page opens it, and so does Ctrl+K (⌘K on a Mac) from anywhere, the trigger's `shortcut`. The line under the buttons names the last change's reason. Focus starts in Search, the `initialFocus` selector. */
export const Controlled: StoryFn<typeof meta> = () => {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<DialogReason | null>(null);

  const handleOpenChange = (next: boolean, details: ChangeDetails<DialogReason>) => {
    setOpen(next);
    setReason(details.reason);
  };
  const handleOpenFromPage = () => setOpen(true);

  return (
    <DialogRoot
      data-testid='dialog'
      open={open}
      onOpenChange={handleOpenChange}
      initialFocus='input'
    >
      <div>
        <DialogTrigger shortcut='mod+k'>Command palette</DialogTrigger>
        <button type='button' onClick={handleOpenFromPage}>
          Open from the page
        </button>
      </div>
      <span data-testid='dialog-reason'>Last change: {reason ?? '—'}</span>
      <Portal>
        <DialogBackdrop />
        <DialogPositioner>
          <DialogContent>
            <DialogTitle>Command palette</DialogTitle>
            <DialogClose aria-label='Close'>
              <X />
            </DialogClose>
            <label>
              Search
              <input placeholder='Type a command…' />
            </label>
          </DialogContent>
        </DialogPositioner>
      </Portal>
    </DialogRoot>
  );
};

const confirmDelete = createController<DialogApi>();

/** Press Delete rule: the page calls the controller's `open()` and waits. Answer the dialog: the line shows how it closed, `delete` for Delete, nothing for Cancel or Escape. */
export const OpenAndAwait: StoryFn<typeof meta> = () => {
  const [answer, setAnswer] = useState<string | null>(null);

  const handleDelete = async () => {
    const result = await confirmDelete.open();
    setAnswer(`${result.reason}${result.returnValue ? `, ${result.returnValue}` : ''}`);
  };

  return (
    <DialogRoot data-testid='dialog' role='alertdialog' controller={confirmDelete}>
      <div>
        <button type='button' onClick={handleDelete}>
          Delete rule
        </button>
        <span data-testid='dialog-answer'>Closed with: {answer ?? '—'}</span>
      </div>
      <Portal>
        <DialogBackdrop />
        <DialogPositioner>
          <DialogContent>
            <DialogTitle>Delete rule?</DialogTitle>
            <DialogDescription>Requests it blocked will pass.</DialogDescription>
            <div>
              <DialogClose>Cancel</DialogClose>
              <DialogClose value='delete'>Delete</DialogClose>
            </div>
          </DialogContent>
        </DialogPositioner>
      </Portal>
    </DialogRoot>
  );
};
