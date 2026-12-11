import { type ChangeEvent, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import type {
  ChangeDetails,
  CloseOptions,
  DismissAttemptDetails,
  Placement,
  PopoverReason,
} from '@wallarm-org/behaviors';
import {
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverPositioner,
  PopoverRoot,
  PopoverTitle,
  PopoverTrigger,
  Portal,
} from '@wallarm-org/behaviors/react';
import { X } from './icons';

const meta = {
  title: 'Behaviors/Primitives/Popover',
  component: PopoverRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof PopoverRoot>;

export default meta;

/** Click Open: the panel opens and focus moves to First. Press Escape, click Close or click outside: it closes and focus goes back to Open. */
export const Basic: StoryFn<typeof meta> = () => (
  <PopoverRoot data-testid='popover'>
    <PopoverTrigger>Open</PopoverTrigger>
    <Portal>
      <PopoverPositioner>
        <PopoverContent aria-label='Details'>
          <p>Focus moved to the first button.</p>
          <div>
            <button type='button'>First</button>
            <PopoverClose>Close</PopoverClose>
          </div>
        </PopoverContent>
      </PopoverPositioner>
    </Portal>
  </PopoverRoot>
);

const PLACEMENTS: Placement[] = ['top', 'right', 'bottom', 'left'];

/** Open each one: the panel sits on that side of its trigger, `positioning={{ placement }}`. Near the edge of the screen it flips to the other side and shifts to stay in view. */
export const Placements: StoryFn<typeof meta> = () => (
  <div>
    {PLACEMENTS.map(placement => (
      <PopoverRoot key={placement} data-testid={`popover-${placement}`} positioning={{ placement }}>
        <PopoverTrigger>{placement}</PopoverTrigger>
        <Portal>
          <PopoverPositioner>
            <PopoverContent aria-label={`Placed ${placement}`}>
              <p>Placed {placement}.</p>
            </PopoverContent>
          </PopoverPositioner>
        </Portal>
      </PopoverRoot>
    ))}
  </div>
);

/** Open outer, then Open inner: the inner panel opens beside the outer one. Click Inside and both stay open. Press Escape once to close the inner one, and again to close the outer one. */
export const Nested: StoryFn<typeof meta> = () => (
  <PopoverRoot data-testid='outer'>
    <PopoverTrigger>Open outer</PopoverTrigger>
    <Portal>
      <PopoverPositioner>
        <PopoverContent aria-label='Outer'>
          <p>A press in the inner one keeps this open; Escape closes the inner one first.</p>
          <PopoverRoot data-testid='inner' positioning={{ placement: 'right-start' }}>
            <div>
              <PopoverTrigger>Open inner</PopoverTrigger>
            </div>
            <Portal>
              <PopoverPositioner>
                <PopoverContent aria-label='Inner'>
                  <div>
                    <button type='button'>Inside</button>
                  </div>
                </PopoverContent>
              </PopoverPositioner>
            </Portal>
          </PopoverRoot>
        </PopoverContent>
      </PopoverPositioner>
    </Portal>
  </PopoverRoot>
);

/** Check Locked open, then click Open: Escape, a click outside and the trigger can't close it, because `onOpenChange` calls `details.cancel()`. Uncheck it, and it closes as usual. */
export const VetoChange: StoryFn<typeof meta> = () => {
  const [open, setOpen] = useState(false);
  const [locked, setLocked] = useState(false);

  const handleLockedChange = () => setLocked(current => !current);
  const handleOpenChange = (next: boolean, details: ChangeDetails<PopoverReason>) => {
    if (locked && !next) details.cancel();
    else setOpen(next);
  };

  return (
    <>
      <label>
        <input
          type='checkbox'
          checked={locked}
          onChange={handleLockedChange}
          data-testid='popover-locked'
        />
        Locked open (cancel every close)
      </label>
      <PopoverRoot data-testid='popover' open={open} onOpenChange={handleOpenChange}>
        <PopoverTrigger>Open</PopoverTrigger>
        <Portal>
          <PopoverPositioner>
            <PopoverContent aria-label='Details'>
              <div>
                <button type='button'>Inside</button>
              </div>
            </PopoverContent>
          </PopoverPositioner>
        </Portal>
      </PopoverRoot>
    </>
  );
};

/** Open Edit note, type, then press Escape or click outside: it stays open and asks you to save or discard (`dismissible={false}`). Discard and Save close it. */
export const UnsavedChanges: StoryFn<typeof meta> = () => {
  const [asked, setAsked] = useState<DismissAttemptDetails['reason'] | null>(null);

  const handleDismissAttempt = (details: DismissAttemptDetails) => setAsked(details.reason);
  const handleOpenChange = () => setAsked(null);

  return (
    <PopoverRoot
      data-testid='popover'
      dismissible={false}
      onDismissAttempt={handleDismissAttempt}
      onOpenChange={handleOpenChange}
    >
      <PopoverTrigger>Edit note</PopoverTrigger>
      <Portal>
        <PopoverPositioner>
          <PopoverContent>
            <PopoverTitle>Note</PopoverTitle>
            <label>
              Text
              <input defaultValue='Scanner traffic from 203.0.113.0/24' />
            </label>
            {asked && (
              <p role='alert' data-testid='popover-asked'>
                Save your changes, or discard them ({asked}).
              </p>
            )}
            <div>
              <PopoverClose>Discard</PopoverClose>
              <PopoverClose>Save</PopoverClose>
            </div>
          </PopoverContent>
        </PopoverPositioner>
      </Portal>
    </PopoverRoot>
  );
};

/** Click Notifications: the panel is named "Notifications" by its title and described by the line under it, from its first render. Tab to Export: it is disabled but stays focusable, so a tooltip could say why; pressing it does nothing. */
export const TitledPanel: StoryFn<typeof meta> = () => (
  <div>
    <PopoverRoot data-testid='titled'>
      <PopoverTrigger>Notifications</PopoverTrigger>
      <Portal>
        <PopoverPositioner>
          <PopoverContent>
            <PopoverTitle>Notifications</PopoverTitle>
            <PopoverDescription>Unread first.</PopoverDescription>
            <PopoverClose aria-label='Close'>
              <X />
            </PopoverClose>
            <div>
              <PopoverClose>Mark all read</PopoverClose>
            </div>
          </PopoverContent>
        </PopoverPositioner>
      </Portal>
    </PopoverRoot>
    <PopoverRoot data-testid='export'>
      <PopoverTrigger disabled focusableWhenDisabled>
        Export
      </PopoverTrigger>
    </PopoverRoot>
  </div>
);

/** Focus the field and type: the panel beside it opens, and focus and typing stay in the field, because `initialFocus='none'`. It is placed against the field (`anchor`), not a trigger. Clear the field and it closes. */
export const PassivePanel: StoryFn<typeof meta> = () => {
  const [query, setQuery] = useState('');
  const [field, setField] = useState<HTMLInputElement | null>(null);

  const handleQueryChange = (event: ChangeEvent<HTMLInputElement>) => setQuery(event.target.value);

  return (
    <>
      <input
        ref={setField}
        aria-label='Filter'
        placeholder='Type a field'
        value={query}
        onChange={handleQueryChange}
        data-testid='passive-field'
      />
      <PopoverRoot
        data-testid='passive'
        open={query !== ''}
        anchor={field}
        initialFocus='none'
        closeOnEscape={false}
        closeOnOutsidePress={false}
        positioning={{ placement: 'bottom-start' }}
      >
        <Portal>
          <PopoverPositioner>
            <PopoverContent>
              <PopoverTitle>{query}</PopoverTitle>
              <PopoverDescription>
                A field of the request. Keep typing to narrow it.
              </PopoverDescription>
            </PopoverContent>
          </PopoverPositioner>
        </Portal>
      </PopoverRoot>
    </>
  );
};

/** Press Ctrl+K (⌘K on a Mac) anywhere on the page: the trigger's `shortcut` opens the panel, and pressing it again closes it. Type a name and press Rename: the `<form method="dialog">` closes it, and the line shows the reason, `close-press`, and the submit button's `returnValue`. */
export const ShortcutAndForm: StoryFn<typeof meta> = () => {
  const [result, setResult] = useState<string | undefined>();

  const handleOpenChange = (
    open: boolean,
    details: ChangeDetails<PopoverReason> & CloseOptions,
  ) => {
    if (!open)
      setResult(`${details.reason}${details.returnValue ? `, ${details.returnValue}` : ''}`);
  };

  return (
    <>
      <PopoverRoot data-testid='popover' onOpenChange={handleOpenChange}>
        <PopoverTrigger shortcut='mod+k'>Rename</PopoverTrigger>
        <Portal>
          <PopoverPositioner>
            <PopoverContent>
              <PopoverTitle>Rename rule</PopoverTitle>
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
            </PopoverContent>
          </PopoverPositioner>
        </Portal>
      </PopoverRoot>
      <span data-testid='popover-result'>Last close: {result ?? '—'}</span>
    </>
  );
};
