// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import type { ChangeDetails, ResizeBox, ResizeHandle, ResizeReason } from '@wallarm-org/behaviors';
import { resizeHandleClass, resizeStageClass } from './classes';
import { Frame, FrameBox, FrameHandle } from './resize.primitive';

const meta = {
  title: 'Behaviors Lab/Canvas/Resize',
  component: Frame,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'UI SDK’s `resize` example on the behaviors kernel (`createResize`, behavior as UI SDK 220c1a0). Each of the eight handles drags its own edges once the pointer moves 3 px (a shorter press stays a click); the frame lands on a 4 px grid, stays at least 60 × 40 and inside the stage, and Shift on a corner keeps the ratio it had. Dragging the frame itself moves it; Escape mid-drag puts it back. With a handle focused an arrow along its axis moves its edge 4 px, Shift 40 px. Screen readers hear “frame resized to 84 by 40.” or “frame moved to 128, 116.”, and each change is logged with its reason. The draft box is painted in the frame’s `bind`, so a drag renders nothing.',
      },
    },
  },
} satisfies Meta<typeof Frame>;

export default meta;

const handles: Partial<Record<ResizeHandle, string>> = {
  nw: 'top left',
  n: 'top',
  ne: 'top right',
  e: 'right',
  se: 'bottom right',
  s: 'bottom',
  sw: 'bottom left',
  w: 'left',
};

const start: ResizeBox = { x: 68, y: 40, width: 136, height: 96 };

export const Resize: StoryFn<typeof meta> = () => {
  const [log, setLog] = useState<{ id: number; text: string }[]>([]);
  const handleBoxesChange = (
    { frame }: Record<string, ResizeBox>,
    details: ChangeDetails<ResizeReason>,
  ) => {
    if (!frame) return;
    const text = `${frame.width} × ${frame.height} at ${frame.x}, ${frame.y} (${details.reason})`;
    setLog(lines => [...lines, { id: lines.length, text }]);
  };
  return (
    <div className='flex items-start gap-16'>
      <Frame
        defaultBox={start}
        onBoxesChange={handleBoxesChange}
        className={resizeStageClass}
        data-testid='frame'
      >
        <FrameBox
          aria-label='Frame'
          className='box-border cursor-move touch-none border border-border-strong-primary bg-bg-light-primary'
        >
          {(Object.keys(handles) as ResizeHandle[]).map(name => (
            <FrameHandle
              key={name}
              handle={name}
              aria-label={`Resize ${handles[name]}`}
              className={resizeHandleClass}
            />
          ))}
        </FrameBox>
      </Frame>
      <ol data-slot='log' aria-label='Log' className='w-240 font-mono text-xs text-text-secondary'>
        {log.map(line => (
          <li key={line.id}>{line.text}</li>
        ))}
      </ol>
    </div>
  );
};
