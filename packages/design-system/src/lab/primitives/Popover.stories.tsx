import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  PopoverClose,
  PopoverContent,
  PopoverPositioner,
  PopoverRoot,
  PopoverTrigger,
  Portal,
} from '@wallarm-org/behaviors/react';

const meta = {
  title: 'Behaviors Lab/Primitives/Popover',
  component: PopoverRoot,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Unstyled Popover primitive on the behaviors kernel (a non-modal `dialog`): the trigger toggles it; on open focus moves to the first tabbable element (or the content); Tab past the end goes on after the trigger and closes it; Escape, an outside press and focus moving out close it, and Escape or a press on nothing focusable gives focus back to the trigger. `Root` renders no element; `Positioner` goes in a `Portal`. `onOpenChange(open, details)` can veto with `details.cancel()`. Utility classes are only for readability.',
      },
    },
  },
} satisfies Meta<typeof PopoverRoot>;

export default meta;

const triggerClass =
  'rounded-8 border border-border-primary px-12 py-6 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus-primary';
const contentClass =
  'flex flex-col gap-8 rounded-8 border border-border-primary bg-bg-surface-2 p-12 shadow-md focus-visible:outline-none';

export const Basic: StoryFn<typeof meta> = () => (
  <PopoverRoot data-testid='popover'>
    <PopoverTrigger className={triggerClass}>Open</PopoverTrigger>
    <Portal>
      <PopoverPositioner>
        <PopoverContent aria-label='Details' className={contentClass}>
          <p>Focus moved to the first button.</p>
          <button type='button' className={triggerClass}>
            First
          </button>
          <PopoverClose className={triggerClass}>Close</PopoverClose>
        </PopoverContent>
      </PopoverPositioner>
    </Portal>
  </PopoverRoot>
);

export const Nested: StoryFn<typeof meta> = () => (
  <PopoverRoot data-testid='outer'>
    <PopoverTrigger className={triggerClass}>Open outer</PopoverTrigger>
    <Portal>
      <PopoverPositioner>
        <PopoverContent aria-label='Outer' className={contentClass}>
          <p>A press in the inner one keeps this open; Escape closes the inner one first.</p>
          <PopoverRoot data-testid='inner' positioning={{ placement: 'right' }}>
            <PopoverTrigger className={triggerClass}>Open inner</PopoverTrigger>
            <Portal>
              <PopoverPositioner>
                <PopoverContent aria-label='Inner' className={contentClass}>
                  <button type='button' className={triggerClass}>
                    Inside
                  </button>
                </PopoverContent>
              </PopoverPositioner>
            </Portal>
          </PopoverRoot>
        </PopoverContent>
      </PopoverPositioner>
    </Portal>
  </PopoverRoot>
);

export const VetoChange: StoryFn<typeof meta> = () => {
  const [open, setOpen] = useState(false);
  const [locked, setLocked] = useState(false);

  const handleLockedChange = () => setLocked(current => !current);
  const handleOpenChange = (next: boolean, details: { cancel(): void }) => {
    if (locked && !next) details.cancel();
    else setOpen(next);
  };

  return (
    <div className='flex flex-col items-start gap-8'>
      <label className='flex gap-8'>
        <input
          type='checkbox'
          checked={locked}
          onChange={handleLockedChange}
          data-testid='popover-locked'
        />
        Locked open (cancel every close)
      </label>
      <PopoverRoot data-testid='popover' open={open} onOpenChange={handleOpenChange}>
        <PopoverTrigger className={triggerClass}>Open</PopoverTrigger>
        <Portal>
          <PopoverPositioner>
            <PopoverContent aria-label='Details' className={contentClass}>
              <button type='button' className={triggerClass}>
                Inside
              </button>
            </PopoverContent>
          </PopoverPositioner>
        </Portal>
      </PopoverRoot>
    </div>
  );
};
