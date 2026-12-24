import { useEffect, useRef, useState } from 'react';

import { bindHold } from '@wallarm-org/behaviors';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { buttonRecipe, cn } from '../../../../recipes';

// The examples of the "bindHold" page: a button held to confirm, and a long press on touch.

const meta = {
  title: 'Behaviors/Examples/Behaviors/Moving and resizing/bindHold',
  tags: ['!dev', '!autodocs'],
} satisfies Meta;

export default meta;

const readout = 'mt-8 text-sm text-text-secondary';
// The fill grows over `--hold-delay` while the button is held (`data-holding`).
const confirm = cn(
  buttonRecipe({ variant: 'primary', color: 'destructive' }),
  'relative touch-none overflow-hidden select-none',
  'before:absolute before:inset-0 before:origin-left before:scale-x-0 before:bg-current before:opacity-20 before:content-[""]',
  'data-holding:before:scale-x-100 data-holding:before:transition-transform data-holding:before:duration-(--hold-delay) data-holding:before:ease-linear',
);

/** Press and hold Delete project for a second: the fill runs across it, then it deletes. Let go early and nothing happens. Tab to it and hold Space or Enter: the same. */
export const HoldToConfirm: StoryFn = () => {
  const ref = useRef<HTMLButtonElement>(null);
  const [status, setStatus] = useState('Hold to delete.');
  useEffect(() => {
    if (!ref.current) return;
    return bindHold(ref.current, {
      delay: 1000,
      onHold: () => setStatus('Deleted.'),
      onEnd: ({ held, canceled }) => {
        if (!held) setStatus(canceled ? 'Canceled.' : 'Too short: hold it.');
      },
    });
  }, []);
  return (
    <div data-testid='bind-hold-confirm'>
      <button ref={ref} type='button' className={confirm}>
        Delete project
      </button>
      <p className={readout} aria-live='polite'>
        {status}
      </p>
    </div>
  );
};
