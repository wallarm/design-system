// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { cn } from '../../../../utils/cn';
import {
  buttonClass,
  connectDraftClass,
  connectEdgesClass,
  connectNodeClass,
  connectPortClass,
} from './classes';
import {
  Bay,
  BayAction,
  BayCable,
  BayDraft,
  BayJack,
  BaySource,
  type Cable,
  channels,
  names,
  sources,
} from './connectPatch.primitive';

const meta = {
  title: 'Behaviors/Canvas/ConnectPatch',
  component: Bay,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'UI SDK’s `connect-patch` example on the behaviors kernel (`createConnect` with `radius`, `label` and `message`, behavior as UI SDK 220c1a0). Drag a source’s jack toward a channel’s: within 48 px the cable snaps onto it, and letting go patches it, or unpatches a cable already there. A source can’t patch into a source, and a channel can’t start a cable. From the keyboard, focus a source and press Enter, then the arrows pick the nearest channel that way, Enter or Space patches, and Escape or Tab lets go. “Synth into 3” patches from code (start, target, commit) and “Cancel” lets go of a cable being drawn. Screen readers hear “Mic into Channel 2.”, and each source describes the channels it’s patched into. The loose cable and the jacks’ roles are painted in `bind`, so drawing renders nothing. Parity compares the channel labels by text and position, and the action buttons by text only: their widths follow the font.',
      },
    },
  },
} satisfies Meta<typeof Bay>;

export default meta;

// UI SDK spaces the rows with `--row` in a calc; the lab has no inline styles, so a class per row.
const rows = ['top-4', 'top-52', 'top-100'];

export const ConnectPatch: StoryFn<typeof meta> = () => {
  const [cables, setCables] = useState<Cable[]>([]);
  return (
    <Bay
      onCablesChange={setCables}
      className='flex w-288 flex-col gap-12 text-sm'
      data-testid='bay'
    >
      <div data-slot='connect-canvas' className='relative h-144'>
        <svg data-slot='connect-edges' fill='none' className={connectEdgesClass}>
          {cables.map(cable => (
            <BayCable
              key={`${cable.from}-${cable.to}`}
              value={`${cable.from}-${cable.to}`}
              from={cable.from}
              to={cable.to}
            />
          ))}
          <BayDraft className={connectDraftClass} />
        </svg>
        {sources.map((source, index) => (
          <BaySource
            key={source}
            value={source}
            className={cn(
              connectNodeClass,
              rows[index],
              'absolute left-0 h-34 w-96 px-10 text-start hover:bg-bg-surface-2',
            )}
          >
            {names[source]}
          </BaySource>
        ))}
        {channels.map((channel, index) => (
          <span
            key={channel}
            data-slot='connect-channel'
            className={cn(rows[index], 'absolute left-192 flex h-34 items-center ps-12')}
          >
            {names[channel]}
          </span>
        ))}
        {[...sources, ...channels].map(port => (
          <BayJack
            key={port}
            value={port}
            className={cn(connectPortClass, 'absolute -mt-8 -ml-8 size-16')}
          />
        ))}
      </div>
      <div data-slot='row' className='flex gap-8'>
        <BayAction data-size='sm' value='synth-ch3' className={buttonClass}>
          Synth into 3
        </BayAction>
        <BayAction data-size='sm' value='cancel' className={buttonClass}>
          Cancel
        </BayAction>
      </div>
    </Bay>
  );
};
