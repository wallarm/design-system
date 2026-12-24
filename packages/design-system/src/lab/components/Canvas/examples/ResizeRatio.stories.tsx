// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { useState } from 'react';

import type { ResizeBox, ResizeHandle } from '@wallarm-org/behaviors';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Check, Play } from '../../../../icons';
import { resizeHandleClass, resizeStageClass } from './classes';
import { Video, VideoBox, VideoHandle } from './resizeRatio.primitive';

const meta = {
  title: 'Behaviors/Canvas/ResizeRatio',
  component: Video,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'UI SDK’s `resize-ratio` example on the behaviors kernel (`createResize` with `aspect`, `min`, `max` and `largeStep`, behavior as UI SDK 220c1a0). With “Keep 16:9” on, a corner follows whichever edge moved further and a side edge grows the other side about the middle, so the video stays 16:9 between 96 × 54 and 256 × 144 and inside the stage. Off, the sides move freely, and Shift on a corner keeps the ratio the video had. With a handle focused an arrow moves its edge 1 px, Shift 16 px, unrounded. The log shows the rounded size after each change. The checkbox is plain markup here (UI SDK uses its Checkbox), so parity leaves it out and skips the rects of the controls row, whose size follows the font; the stage, video and handles are compared.',
      },
    },
  },
} satisfies Meta<typeof Video>;

export default meta;

const places = [
  ['nw', 'top left'],
  ['ne', 'top right'],
  ['e', 'right'],
  ['se', 'bottom right'],
  ['sw', 'bottom left'],
  ['w', 'left'],
] as const satisfies readonly (readonly [ResizeHandle, string])[];

export const ResizeRatio: StoryFn<typeof meta> = () => {
  const [locked, setLocked] = useState(true);
  const [log, setLog] = useState<{ id: number; text: string }[]>([]);
  const handleLockedClick = () => setLocked(current => !current);
  const handleBoxesChange = ({ video }: Record<string, ResizeBox>) => {
    if (!video) return;
    const text = `${Math.round(video.width)} × ${Math.round(video.height)}`;
    setLog(lines => [...lines, { id: lines.length, text }]);
  };
  return (
    <div className='flex items-start gap-16'>
      <div data-slot='stack' className='flex w-272 flex-col items-center gap-28'>
        <div data-slot='controls' className='flex h-25'>
          <label data-slot='label' className='flex items-center gap-8 text-sm text-text-primary'>
            <button
              type='button'
              role='checkbox'
              aria-checked={locked}
              data-slot='checkbox'
              onClick={handleLockedClick}
              className='grid size-16 place-items-center rounded-4 border border-border-strong-primary bg-bg-surface-1 text-text-primary-alt outline-none focus-visible:ring-3 focus-visible:ring-focus-primary aria-checked:bg-bg-strong-primary'
            >
              {locked && <Check aria-hidden='true' size='sm' />}
            </button>
            Keep 16:9
          </label>
        </div>
        <Video
          locked={locked}
          onBoxesChange={handleBoxesChange}
          className={resizeStageClass}
          data-testid='video'
        >
          <VideoBox
            aria-label='Video'
            className='box-border grid cursor-move touch-none place-items-center rounded-4 bg-bg-strong-primary text-xs font-medium text-text-primary-alt'
          >
            <Play aria-hidden='true' className='size-20' />
            {places.map(([name, place]) => (
              <VideoHandle
                key={name}
                handle={name}
                aria-label={`Resize ${place}`}
                className={resizeHandleClass}
              />
            ))}
          </VideoBox>
        </Video>
      </div>
      <ol data-slot='log' aria-label='Log' className='w-240 font-mono text-xs text-text-secondary'>
        {log.map(line => (
          <li key={line.id}>{line.text}</li>
        ))}
      </ol>
    </div>
  );
};
