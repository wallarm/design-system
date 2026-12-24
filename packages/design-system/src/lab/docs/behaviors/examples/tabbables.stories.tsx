import { useState } from 'react';

import { bindTabStop, definePrimitive } from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import {
  buttonBaseRecipe,
  buttonRecipe,
  cardRecipe,
  cn,
  focusRingClasses,
} from '../../../../recipes';

// The primitive of the "tabbables" page, as the page writes it: a scrolling log that takes a tab
// stop of its own only while it overflows and holds nothing Tab could stop on.

const activityLog = definePrimitive({
  name: 'activity-log',
  state: () => ({}),
  api: () => ({}),
  slots: {
    root: {
      role: 'region',
      bind: el => bindTabStop(el, () => el.scrollHeight > el.clientHeight).stop,
    },
  },
});

const ActivityLog = createParts(activityLog, { root: 'div' });

const meta = {
  title: 'Behaviors/Examples/Behaviors/Focus and keys/tabbables',
  component: ActivityLog.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof ActivityLog.Root>;

export default meta;

const log = cn(
  cardRecipe({ color: 'primary', interactive: false }),
  focusRingClasses,
  'h-160 w-320 overflow-y-auto px-16',
);
const button = cn(
  buttonBaseRecipe({ size: 'medium', iconOnly: false, hasNonTextEnd: false, fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const action = cn(
  buttonBaseRecipe({ size: 'small', iconOnly: false, hasNonTextEnd: false, fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
  'self-start',
);

const LINES = [
  '09:00 Rule set updated',
  '09:04 Node wallarm-1 connected',
  '09:12 Attack blocked: SQL injection',
  '09:15 Attack blocked: XSS',
  '09:21 API spec uploaded',
  '09:30 Node wallarm-2 connected',
  '09:42 Attack blocked: path traversal',
  '09:55 Report generated',
];

/** Press Tab from Add a button: focus lands on the log itself, and the arrow keys scroll it. Press Add a button: the log gets an Open report button and leaves the tab order, so Tab goes to that button instead. Remove it, and the log is a stop again. */
export const ScrollRegion: StoryFn<typeof meta> = () => {
  const [withButton, setWithButton] = useState(false);
  const handleToggle = () => setWithButton(on => !on);
  return (
    <div className='flex flex-col items-start gap-12' data-testid='tabbables-scroll-region'>
      <button type='button' aria-pressed={withButton} className={button} onClick={handleToggle}>
        {withButton ? 'Remove the button' : 'Add a button'}
      </button>
      <ActivityLog.Root aria-label='Activity log' className={log}>
        {LINES.map(line => (
          <p key={line}>{line}</p>
        ))}
        {withButton && (
          <button type='button' className={action}>
            Open report
          </button>
        )}
      </ActivityLog.Root>
    </div>
  );
};
