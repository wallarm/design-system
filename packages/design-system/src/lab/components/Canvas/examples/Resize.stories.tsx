// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { useState } from 'react';

import type { ChangeDetails, ResizeBox, ResizeHandle, ResizeReason } from '@wallarm-org/behaviors';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { cn } from '../../../../utils/cn';
import { buttonClass, resizeHandleClass, resizeStageClass } from './classes';
import { Frame, FrameBox, FrameHandle } from './resize.primitive';
import { Marks, MarksAdd, MarksDrawing, MarksItem, MarksStage } from './resizeDraw.primitive';

const meta = {
  title: 'Behaviors/Canvas/Resize',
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

const handles = [
  ['nw', 'top left'],
  ['n', 'top'],
  ['ne', 'top right'],
  ['e', 'right'],
  ['se', 'bottom right'],
  ['s', 'bottom'],
  ['sw', 'bottom left'],
  ['w', 'left'],
] as const satisfies readonly (readonly [ResizeHandle, string])[];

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
          {handles.map(([name, place]) => (
            <FrameHandle
              key={name}
              handle={name}
              aria-label={`Resize ${place}`}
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

const firstMark: Record<string, ResizeBox> = { 1: { x: 24, y: 24, width: 72, height: 56 } };

/** A drag on empty space draws a new mark, Shift keeps it square, Escape drops it; Add Mark adds one from the keyboard. */
export const Draw: StoryFn<typeof meta> = () => {
  const [boxes, setBoxes] = useState(firstMark);
  return (
    <Marks
      defaultBoxes={firstMark}
      onBoxesChange={setBoxes}
      className='flex flex-col items-start gap-8'
      data-testid='marks'
    >
      <MarksAdd className={buttonClass}>Add Mark</MarksAdd>
      <MarksStage
        aria-label='Screenshot'
        className={cn(resizeStageClass, 'cursor-crosshair touch-none')}
      >
        {Object.keys(boxes).map(mark => (
          <MarksItem
            key={mark}
            value={mark}
            role='group'
            aria-label={`Mark ${mark}`}
            className='box-border grid cursor-move touch-none place-items-center border border-border-strong-primary bg-bg-light-primary text-sm text-text-primary select-none focus-visible:ring-3 focus-visible:ring-focus-primary focus-visible:outline-none'
          >
            {mark}
          </MarksItem>
        ))}
        <MarksDrawing className='pointer-events-none absolute box-border border border-border-strong-primary bg-bg-light-primary/60' />
      </MarksStage>
    </Marks>
  );
};
