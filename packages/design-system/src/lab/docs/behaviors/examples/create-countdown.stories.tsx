import { useEffect, useState } from 'react';

import { createCountdown } from '@wallarm-org/behaviors';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { buttonRecipe, cn } from '../../../../recipes';

// The example of the "createCountdown" page: a notice that closes on its own, paused on hover.

const meta = {
  title: 'Behaviors/Examples/Behaviors/Popups and layers/createCountdown',
  tags: ['!dev', '!autodocs'],
} satisfies Meta;

export default meta;

const card = cn(
  'flex w-320 items-center justify-between gap-8 rounded-12 border-1 border-border-primary-light',
  'bg-bg-surface-2 p-12 text-sm text-text-primary shadow-md',
);

/** Press Show: the notice closes after 4 seconds. Rest the pointer on it and it waits; move away and it counts down the time it had left. */
export const ClosesOnItsOwn: StoryFn = () => {
  const [open, setOpen] = useState(false);
  const [countdown, setCountdown] = useState<ReturnType<typeof createCountdown> | null>(null);
  useEffect(() => {
    if (!open) return;
    const next = createCountdown(4000, () => setOpen(false));
    setCountdown(next);
    next.run();
    return () => next.stop();
  }, [open]);
  const show = () => setOpen(true);
  const pause = () => countdown?.stop();
  const resume = () => countdown?.run();
  return (
    <div data-testid='create-countdown' className='flex flex-col items-start gap-12'>
      <button
        type='button'
        className={buttonRecipe({ variant: 'outline', color: 'neutral' })}
        onClick={show}
      >
        Show
      </button>
      {open && (
        <output aria-live='polite' className={card} onMouseEnter={pause} onMouseLeave={resume}>
          Rule saved.
        </output>
      )}
    </div>
  );
};
