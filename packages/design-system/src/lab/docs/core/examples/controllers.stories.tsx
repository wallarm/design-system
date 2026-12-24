import { useState, useSyncExternalStore } from 'react';

import { createController, type DialogApi, isControllerAttached } from '@wallarm-org/behaviors';
import {
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogPositioner,
  DialogRoot,
  DialogTitle,
  Portal,
} from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import {
  backdropClasses,
  buttonBaseRecipe,
  buttonRecipe,
  cn,
  dialogPanelClasses,
  dialogPositionerClasses,
  drawerPanelRecipe,
  drawerPositionerRecipe,
} from '../../../../recipes';

const meta = {
  title: 'Behaviors/Examples/Core/Controllers',
  component: DialogRoot,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof DialogRoot>;

export default meta;

// The DS Dialog look, as on the Dialog page.
const button = cn(
  buttonBaseRecipe({ size: 'medium', fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const secondary = cn(
  buttonBaseRecipe({ size: 'large', fullWidth: false }),
  buttonRecipe({ variant: 'ghost', color: 'neutral' }),
);
const primary = cn(
  buttonBaseRecipe({ size: 'large', fullWidth: false }),
  buttonRecipe({ variant: 'primary', color: 'brand' }),
);
const positioner = cn(drawerPositionerRecipe({ isResizing: false }), dialogPositionerClasses);
const panel = cn(drawerPanelRecipe({ isResizing: false }), dialogPanelClasses, 'w-400');
const header = 'flex flex-col px-24 pt-20 pb-16';
const title = 'font-sans-display text-lg leading-28 font-medium text-text-primary';
const description = 'text-sm text-text-secondary';
const footer = 'flex items-center justify-end gap-8 px-24 py-16';
const column = 'flex flex-col items-start gap-12';
const row = 'flex items-center gap-8';
const note = 'text-sm text-text-secondary';

// Created once, outside any component, as an app would.
const rename = createController<DialogApi>();
const settings = createController<DialogApi>();

// Reads for `useSyncExternalStore`: a controller's reads return undefined until it attaches.
const isRenameOpen = () => rename.isOpen() === true;
const isSettingsAttached = () => isControllerAttached(settings);

/** Press Rename Login: the dialog opens with Rename Login in its title, and the state line reads `open`. Press Save: the last line reads `save, close-press, from mouse`. Open Rename Signup and press Escape: it reads `no value, escape, from keyboard`. A press outside the dialog closes it too: `outside-press, from mouse`. */
export const OpenFromOutside: StoryFn<typeof meta> = () => {
  // `isOpen()` is a read, so subscribe to hear each change. `payload()` is read only while open:
  // in development, a call before the dialog attaches warns.
  const open = useSyncExternalStore(rename.subscribe, isRenameOpen, isRenameOpen);
  const rule = open ? String(rename.payload()) : '';
  const [last, setLast] = useState('none yet');

  const renameRule = async (name: string) => {
    const result = await rename.open({ payload: name });
    setLast(`${result.returnValue ?? 'no value'}, ${result.reason}, from ${result.source}`);
  };
  const handleLogin = () => renameRule('Login');
  const handleSignup = () => renameRule('Signup');

  return (
    <div data-testid='controllers-open' className={column}>
      <div className={row}>
        <button type='button' className={button} onClick={handleLogin}>
          Rename Login
        </button>
        <button type='button' className={button} onClick={handleSignup}>
          Rename Signup
        </button>
      </div>
      <DialogRoot controller={rename}>
        <Portal>
          <DialogBackdrop className={backdropClasses} />
          <DialogPositioner className={positioner}>
            <DialogContent className={panel}>
              <div className={header}>
                <DialogTitle className={title}>Rename {rule}</DialogTitle>
                <DialogDescription className={description}>
                  Opened by a controller, with no trigger.
                </DialogDescription>
              </div>
              <div className={footer}>
                <DialogClose className={secondary}>Cancel</DialogClose>
                <DialogClose value='save' className={primary}>
                  Save
                </DialogClose>
              </div>
            </DialogContent>
          </DialogPositioner>
        </Portal>
      </DialogRoot>
      <output data-testid='controllers-open-state' className={note}>
        State: {open ? 'open' : 'closed'}
      </output>
      <output data-testid='controllers-open-last' className={note}>
        Last close: {last}
      </output>
    </div>
  );
};

/** Press Unmount dialog: the line reads `Attached: no`. Press Open settings: nothing opens, and the last line reads `nothing opened`. Press Mount dialog, then Open settings: the dialog opens. Press Done: the last line reads `close-press, from mouse`. */
export const AttachAndDetach: StoryFn<typeof meta> = () => {
  const [mounted, setMounted] = useState(true);
  const attached = useSyncExternalStore(settings.subscribe, isSettingsAttached, isSettingsAttached);
  const [last, setLast] = useState('none yet');

  const handleToggle = () => setMounted(value => !value);
  // Not attached, `open()` returns undefined at once instead of a promise.
  const handleOpen = async () => {
    const result = await settings.open();
    setLast(result ? `${result.reason}, from ${result.source}` : 'nothing opened');
  };

  return (
    <div data-testid='controllers-attach' className={column}>
      <div className={row}>
        <button type='button' className={button} onClick={handleToggle}>
          {mounted ? 'Unmount dialog' : 'Mount dialog'}
        </button>
        <button type='button' className={button} onClick={handleOpen}>
          Open settings
        </button>
      </div>
      {mounted && (
        <DialogRoot controller={settings}>
          <Portal>
            <DialogBackdrop className={backdropClasses} />
            <DialogPositioner className={positioner}>
              <DialogContent className={panel}>
                <div className={header}>
                  <DialogTitle className={title}>Settings</DialogTitle>
                  <DialogDescription className={description}>
                    Open only while its Root is mounted.
                  </DialogDescription>
                </div>
                <div className={footer}>
                  <DialogClose className={primary}>Done</DialogClose>
                </div>
              </DialogContent>
            </DialogPositioner>
          </Portal>
        </DialogRoot>
      )}
      <output data-testid='controllers-attach-state' className={note}>
        Attached: {attached ? 'yes' : 'no'}
      </output>
      <output data-testid='controllers-attach-last' className={note}>
        Last open: {last}
      </output>
    </div>
  );
};
