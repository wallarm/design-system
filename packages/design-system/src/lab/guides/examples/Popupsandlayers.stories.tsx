import { type ChangeEvent, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  bindPersistentLayer,
  type ChangeDetails,
  type DialogReason,
  type PopoverReason,
  type PositionOptions,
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
  PopoverClose,
  PopoverContent,
  PopoverPositioner,
  PopoverRoot,
  PopoverTrigger,
  Portal,
} from '@wallarm-org/behaviors/react';
import {
  backdropClasses,
  buttonBaseRecipe,
  buttonRecipe,
  cn,
  dialogPanelClasses,
  dialogPositionerClasses,
  drawerPanelRecipe,
  drawerPositionerRecipe,
  inputRecipe,
  surfaceClasses,
} from '../../../recipes';

const meta = {
  title: 'Behaviors/Guides/Examples/Popupsandlayers',
  component: PopoverRoot,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof PopoverRoot>;

export default meta;

const button = cn(
  buttonBaseRecipe({ size: 'medium', fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const smallButton = cn(
  buttonBaseRecipe({ size: 'small', fullWidth: false }),
  buttonRecipe({ variant: 'secondary', color: 'neutral' }),
);
const primary = cn(
  buttonBaseRecipe({ size: 'large', fullWidth: false }),
  buttonRecipe({ variant: 'primary', color: 'brand' }),
);
const secondary = cn(
  buttonBaseRecipe({ size: 'large', fullWidth: false }),
  buttonRecipe({ variant: 'ghost', color: 'neutral' }),
);
// The DS Popover panel: at least 256px wide, never past the room the positioner measured.
const content = cn(
  surfaceClasses,
  'flex min-w-256 max-w-(--available-width) max-h-(--available-height) flex-col gap-12 overflow-auto',
);
const backdrop = backdropClasses;
const dialogPositioner = cn(drawerPositionerRecipe({ isResizing: false }), dialogPositionerClasses);
const dialogPanel = cn(drawerPanelRecipe({ isResizing: false }), dialogPanelClasses, 'w-400');
const dialogHeader = 'flex flex-col px-24 pt-20 pb-16';
const dialogTitle = 'font-sans-display text-lg leading-28 font-medium text-text-primary';
const dialogDescription = 'text-sm text-text-secondary';
const dialogBody = 'flex flex-col items-start gap-8 px-24 py-8';
const dialogFooter = 'flex items-center justify-end gap-8 px-24 py-16';
const field = cn(inputRecipe({ error: false, size: 'default' }), 'w-200');
const text = 'font-sans-display text-sm text-text-primary';
const column = 'flex flex-col items-start gap-12';
const row = 'flex items-center gap-12';
const note = 'flex items-center gap-8 text-sm text-text-secondary';
// The browser's popover box taken off the wrapper: no size, no inset, nothing painted.
const aboveModals = 'inset-auto m-0 size-0 overflow-visible border-0 bg-transparent p-0';
// The widget's own fixed box, in the page's bottom corner.
const widget = 'fixed end-24 bottom-24';

const above: PositionOptions = { placement: 'top', offset: { mainAxis: 12 } };
const below: PositionOptions = { placement: 'bottom-start', offset: { mainAxis: 12 } };
const after: PositionOptions = { placement: 'inline-end', offset: { mainAxis: 12 } };

/** Click Above, Below and After: each panel opens on its own side of its button. Scroll the page so a panel runs out of room, and it flips to the other side. */
export const Placement: StoryFn<typeof meta> = () => (
  <div data-testid='popups-placement' className={row}>
    <PopoverRoot positioning={above}>
      <PopoverTrigger className={button}>Above</PopoverTrigger>
      <Portal>
        <PopoverPositioner>
          <PopoverContent aria-label='Above panel' className={content}>
            <p className={text}>placement: top</p>
          </PopoverContent>
        </PopoverPositioner>
      </Portal>
    </PopoverRoot>
    <PopoverRoot positioning={below}>
      <PopoverTrigger className={button}>Below</PopoverTrigger>
      <Portal>
        <PopoverPositioner>
          <PopoverContent aria-label='Below panel' className={content}>
            <p className={text}>placement: bottom-start</p>
          </PopoverContent>
        </PopoverPositioner>
      </Portal>
    </PopoverRoot>
    <PopoverRoot positioning={after}>
      <PopoverTrigger className={button}>After</PopoverTrigger>
      <Portal>
        <PopoverPositioner>
          <PopoverContent aria-label='After panel' className={content}>
            <p className={text}>placement: inline-end</p>
          </PopoverContent>
        </PopoverPositioner>
      </Portal>
    </PopoverRoot>
  </div>
);

/** Click Edit rule, then Rule help: the help panel opens above the dialog. Click inside it: both stay open. Press Escape once: the help closes. Press it again: the dialog closes. */
export const Layers: StoryFn<typeof meta> = () => {
  const [last, setLast] = useState('none yet');
  const handleDialogChange = (open: boolean, details: ChangeDetails<DialogReason>) =>
    setLast(`dialog ${open ? 'opened' : 'closed'}, ${details.reason}`);
  const handleHelpChange = (open: boolean, details: ChangeDetails<PopoverReason>) =>
    setLast(`help ${open ? 'opened' : 'closed'}, ${details.reason}`);

  return (
    <div data-testid='popups-layers' className={column}>
      <DialogRoot onOpenChange={handleDialogChange}>
        <DialogTrigger className={button}>Edit rule</DialogTrigger>
        <Portal>
          <DialogBackdrop className={backdrop} />
          <DialogPositioner className={dialogPositioner}>
            <DialogContent className={dialogPanel}>
              <div className={dialogHeader}>
                <DialogTitle className={dialogTitle}>Edit rule</DialogTitle>
                <DialogDescription className={dialogDescription}>
                  The help panel is a layer on top of this one.
                </DialogDescription>
              </div>
              <div className={dialogBody}>
                <PopoverRoot positioning={below} onOpenChange={handleHelpChange}>
                  <PopoverTrigger className={button}>Rule help</PopoverTrigger>
                  <Portal>
                    <PopoverPositioner>
                      <PopoverContent aria-label='Rule help panel' className={content}>
                        <p className={text}>A rule matches requests by path.</p>
                        <PopoverClose className={cn(smallButton, 'self-start')}>
                          Got it
                        </PopoverClose>
                      </PopoverContent>
                    </PopoverPositioner>
                  </Portal>
                </PopoverRoot>
              </div>
              <div className={dialogFooter}>
                <DialogClose className={secondary}>Cancel</DialogClose>
                <DialogClose className={primary}>Save</DialogClose>
              </div>
            </DialogContent>
          </DialogPositioner>
        </Portal>
      </DialogRoot>
      <output data-testid='popups-layers-last' className={note}>
        Last change: {last}
      </output>
    </div>
  );
};

const describeFocus = () => {
  const el = document.activeElement;
  if (!el || el === document.body) return 'the page';
  return el.getAttribute('aria-label') ?? el.textContent ?? el.tagName.toLowerCase();
};
const searchField = () => document.querySelector<HTMLElement>('[data-testid="popups-search"]');

/** Click Filters, then click an empty spot of the page: it closes with `outside-press` and focus goes back to Filters. Open it again and click into Search rules: focus stays there. Check Return focus to Search and close it with Done: focus moves to Search rules. */
export const FocusReturn: StoryFn<typeof meta> = () => {
  const [toSearch, setToSearch] = useState(false);
  const [reason, setReason] = useState('');
  const [last, setLast] = useState('none yet');

  const handleOpenChange = (open: boolean, details: ChangeDetails<PopoverReason>) => {
    if (!open) setReason(details.reason);
  };
  // Runs once the exit animation ends, after focus has moved.
  const handleOpenChangeComplete = (open: boolean) => {
    if (!open) setLast(`closed by ${reason}, focus on ${describeFocus()}`);
  };
  const handleToSearchChange = (event: ChangeEvent<HTMLInputElement>) =>
    setToSearch(event.target.checked);

  return (
    <div data-testid='popups-focus' className={column}>
      <div className={row}>
        <PopoverRoot
          positioning={below}
          finalFocus={toSearch ? searchField : undefined}
          onOpenChange={handleOpenChange}
          onOpenChangeComplete={handleOpenChangeComplete}
        >
          <PopoverTrigger className={button}>Filters</PopoverTrigger>
          <Portal>
            <PopoverPositioner>
              <PopoverContent aria-label='Filters panel' className={content}>
                <p className={text}>Show only rules that blocked a request.</p>
                <PopoverClose className={cn(smallButton, 'self-start')}>Done</PopoverClose>
              </PopoverContent>
            </PopoverPositioner>
          </Portal>
        </PopoverRoot>
        <input
          data-testid='popups-search'
          aria-label='Search rules'
          placeholder='Search rules…'
          className={field}
        />
      </div>
      <label className={note}>
        <input type='checkbox' checked={toSearch} onChange={handleToSearchChange} />
        Return focus to Search
      </label>
      <output data-testid='popups-focus-last' className={note}>
        Last close: {last}
      </output>
    </div>
  );
};

// Shows the wrapper in the browser's top layer and keeps it live over modal layers. React 19 runs
// the cleanup it returns when the element leaves.
const keepAboveModals = (wrapper: HTMLDivElement | null) => {
  if (!wrapper) return undefined;
  wrapper.showPopover();
  const release = bindPersistentLayer(wrapper);
  return () => {
    release();
    wrapper.hidePopover();
  };
};

/** Check Show the chat widget: Support chat appears in the page's bottom corner. Click Open modal, then Support chat: the count goes up and the modal stays open, though the rest of the page is inert. */
export const AboveModals: StoryFn<typeof meta> = () => {
  const [showChat, setShowChat] = useState(false);
  const [presses, setPresses] = useState(0);
  const handleShowChatChange = (event: ChangeEvent<HTMLInputElement>) =>
    setShowChat(event.target.checked);
  const handleChatPress = () => setPresses(count => count + 1);

  return (
    <div data-testid='popups-above-modals' className={column}>
      <div className={row}>
        <DialogRoot>
          <DialogTrigger className={button}>Open modal</DialogTrigger>
          <Portal>
            <DialogBackdrop className={backdrop} />
            <DialogPositioner className={dialogPositioner}>
              <DialogContent className={dialogPanel}>
                <div className={dialogHeader}>
                  <DialogTitle className={dialogTitle}>Modal</DialogTitle>
                  <DialogDescription className={dialogDescription}>
                    The page behind is inert. The chat widget is not.
                  </DialogDescription>
                </div>
                <div className={dialogFooter}>
                  <DialogClose className={primary}>Close</DialogClose>
                </div>
              </DialogContent>
            </DialogPositioner>
          </Portal>
        </DialogRoot>
        <label className={note}>
          <input type='checkbox' checked={showChat} onChange={handleShowChatChange} />
          Show the chat widget
        </label>
      </div>
      <output data-testid='popups-above-modals-presses' className={note}>
        Chat presses: {presses}
      </output>
      {showChat && (
        <div popover='manual' ref={keepAboveModals} className={aboveModals}>
          <div className={widget}>
            <button type='button' className={primary} onClick={handleChatPress}>
              Support chat
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
