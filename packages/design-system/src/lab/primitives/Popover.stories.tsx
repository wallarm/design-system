import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import type { ChangeDetails, PopoverReason } from '@wallarm-org/behaviors';
import {
  PopoverClose,
  PopoverContent,
  PopoverPositioner,
  PopoverRoot,
  PopoverTrigger,
  Portal,
} from '@wallarm-org/behaviors/react';
import { buttonBaseRecipe, buttonRecipe, cn, surfaceClasses } from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/Popover',
  component: PopoverRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof PopoverRoot>;

export default meta;

// The DS Popover look. `surfaceClasses` is the panel; the size bounds copy DS `PopoverContent`
// (256px wide at least, 560px at most, and never past the space the positioner measured).
// DS `Button` defaults to `large`, as the DS Popover stories' trigger uses it.
const trigger = cn(
  buttonBaseRecipe({ size: 'large', fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const action = cn(
  buttonBaseRecipe({ size: 'small', fullWidth: false }),
  buttonRecipe({ variant: 'secondary', color: 'neutral' }),
);
const content = cn(
  surfaceClasses,
  'flex min-w-256 max-w-[min(var(--available-width),560px)] max-h-[min(var(--available-height),560px)] flex-col gap-12 overflow-auto',
);
const text = 'font-sans-display text-sm text-text-primary';
const actions = 'flex gap-8';
const note = 'flex items-center gap-8 text-sm text-text-secondary';

// The DS Popover's placement: below the trigger, 12px away.
const positioning = { offset: { mainAxis: 12 } } as const;
// The inner one opens 12px below the outer panel: 12px of its padding, then the gap.
const belowOuter = { placement: 'bottom-start', offset: { mainAxis: 24 } } as const;

/** Click Open: the panel opens and focus moves to First. Press Escape, click Close or click outside: it closes and focus goes back to Open. */
export const Basic: StoryFn<typeof meta> = () => (
  <PopoverRoot data-testid='popover' positioning={positioning}>
    <PopoverTrigger className={trigger}>Open</PopoverTrigger>
    <Portal>
      <PopoverPositioner>
        <PopoverContent aria-label='Details' className={content}>
          <p className={text}>Focus moved to the first button.</p>
          <div className={actions}>
            <button type='button' className={action}>
              First
            </button>
            <PopoverClose className={action}>Close</PopoverClose>
          </div>
        </PopoverContent>
      </PopoverPositioner>
    </Portal>
  </PopoverRoot>
);

/** Open outer, then Open inner: the inner panel opens below the outer one. Click Inside and both stay open. Press Escape once to close the inner one, and again to close the outer one. */
export const Nested: StoryFn<typeof meta> = () => (
  <PopoverRoot data-testid='outer' positioning={positioning}>
    <PopoverTrigger className={trigger}>Open outer</PopoverTrigger>
    <Portal>
      <PopoverPositioner>
        <PopoverContent aria-label='Outer' className={content}>
          <p className={text}>
            A press in the inner one keeps this open; Escape closes the inner one first.
          </p>
          <PopoverRoot data-testid='inner' positioning={belowOuter}>
            <div className={actions}>
              <PopoverTrigger className={action}>Open inner</PopoverTrigger>
            </div>
            <Portal>
              <PopoverPositioner>
                <PopoverContent aria-label='Inner' className={content}>
                  <div className={actions}>
                    <button type='button' className={action}>
                      Inside
                    </button>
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
    <div className='flex flex-col items-start gap-12'>
      <label className={note}>
        <input
          type='checkbox'
          checked={locked}
          onChange={handleLockedChange}
          data-testid='popover-locked'
        />
        Locked open (cancel every close)
      </label>
      <PopoverRoot
        data-testid='popover'
        open={open}
        onOpenChange={handleOpenChange}
        positioning={positioning}
      >
        <PopoverTrigger className={trigger}>Open</PopoverTrigger>
        <Portal>
          <PopoverPositioner>
            <PopoverContent aria-label='Details' className={content}>
              <div className={actions}>
                <button type='button' className={action}>
                  Inside
                </button>
              </div>
            </PopoverContent>
          </PopoverPositioner>
        </Portal>
      </PopoverRoot>
    </div>
  );
};
