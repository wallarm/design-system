import { useRef, useState } from 'react';

import { registerShortcut, type ShortcutInfo, shortcuts } from '@wallarm-org/behaviors';
import {
  PopoverClose,
  PopoverContent,
  PopoverPositioner,
  PopoverRoot,
  PopoverTrigger,
  Portal,
} from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { buttonBaseRecipe, buttonRecipe, cn, kbdRecipe, surfaceClasses } from '../../../../recipes';

// The example of the "createShortcuts" page: two shortcuts in the shared registry, a list built
// from `shortcuts.list()`, and a Filters popover. N is muted while the popover is open, and the
// popover's own Mod+Enter runs only then.

const meta = {
  title: 'Behaviors/Examples/Behaviors/Focus and keys/createShortcuts',
  component: PopoverRoot,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof PopoverRoot>;

export default meta;

const button = cn(
  buttonBaseRecipe({ size: 'medium', fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const primary = cn(
  buttonBaseRecipe({ size: 'small', fullWidth: false }),
  buttonRecipe({ variant: 'primary', color: 'brand' }),
);
const secondary = cn(
  buttonBaseRecipe({ size: 'small', fullWidth: false }),
  buttonRecipe({ variant: 'secondary', color: 'neutral' }),
);
const page = 'flex w-360 flex-col gap-16';
const toolbar = 'flex gap-8';
const status = 'font-sans-display text-sm text-text-primary';
const heading = 'font-sans-display text-xs font-medium text-text-secondary';
const list = 'flex flex-col gap-8';
const row = 'flex items-center gap-8 text-sm text-text-primary';
const content = cn(surfaceClasses, 'flex min-w-256 flex-col gap-12');
const actions = 'flex gap-8';

// Beside the trigger, 12px away, so the shortcut list below stays in view while the panel is open.
const positioning = { placement: 'inline-end-start', offset: { mainAxis: 12 } } as const;

/** Press N: a note is added. Open Filters: N now does nothing and leaves the list, while Command+Enter on a Mac or Control+Enter elsewhere shows up and applies the filter. Close the popover and N is back. */
export const Notes: StoryFn<typeof meta> = () => {
  const panel = useRef<HTMLDivElement>(null);
  const [notes, setNotes] = useState(0);
  const [starred, setStarred] = useState(false);
  const [open, setOpen] = useState(false);
  const [available, setAvailable] = useState<ShortcutInfo[]>([]);

  function addNote() {
    setNotes(count => count + 1);
  }

  function applyFilters() {
    setStarred(true);
    setOpen(false);
  }

  function showShortcuts() {
    setAvailable(shortcuts.list());
  }

  // The Filters panel's ref: the list changes when the panel enters or leaves the page.
  function trackPanel(el: HTMLDivElement) {
    panel.current = el;
    showShortcuts();
    return () => {
      panel.current = null;
      showShortcuts();
    };
  }

  // A ref callback: the shortcuts live while the page is mounted, and the returned
  // cleanup removes them.
  function registerShortcuts() {
    // A page shortcut, muted while the Filters panel is in the page.
    const offNew = registerShortcut('n', addNote, {
      description: 'New note',
      when: () => !panel.current,
    });
    // Belongs to the Filters popover: runs only while it's open.
    const offApply = registerShortcut('mod+enter', applyFilters, {
      description: 'Apply filters',
      layer: () => panel.current,
    });
    showShortcuts();
    return () => {
      offNew();
      offApply();
    };
  }

  return (
    <div ref={registerShortcuts} className={page} data-testid='shortcuts-notes'>
      <div className={toolbar}>
        <button type='button' className={button} onClick={addNote}>
          New note
        </button>
        <PopoverRoot open={open} onOpenChange={setOpen} positioning={positioning}>
          <PopoverTrigger className={button}>Filters</PopoverTrigger>
          <Portal>
            <PopoverPositioner>
              <PopoverContent ref={trackPanel} aria-label='Filters' className={content}>
                <p className={status}>Show starred notes only.</p>
                <div className={actions}>
                  <button type='button' className={primary} onClick={applyFilters}>
                    Apply
                  </button>
                  <PopoverClose className={secondary}>Cancel</PopoverClose>
                </div>
              </PopoverContent>
            </PopoverPositioner>
          </Portal>
        </PopoverRoot>
      </div>
      <p className={status} aria-live='polite'>
        {notes} {notes === 1 ? 'note' : 'notes'}
        {starred ? ', starred only' : ''}
      </p>
      <p className={heading}>Shortcuts</p>
      <ul className={list} aria-label='Shortcuts'>
        {available.map(shortcut => (
          <li key={shortcut.keys} className={row}>
            <kbd className={kbdRecipe({ size: 'small' })}>{shortcut.hint}</kbd>
            {shortcut.description}
          </li>
        ))}
      </ul>
    </div>
  );
};
