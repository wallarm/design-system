// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { type MouseEvent, useState } from 'react';

import type { MovePoint } from '@wallarm-org/behaviors';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { cn } from '../../../../utils/cn';
import { buttonClass, moveBoardClass } from './classes';
import { Canvas, CanvasAction, CanvasShape, CanvasSurface } from './moveZoom.primitive';

const meta = {
  title: 'Behaviors/Canvas/MoveZoom',
  component: Canvas,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'UI SDK’s `move-zoom` example on the behaviors kernel (`createMove` with `scale`, behavior as UI SDK 220c1a0). The surface is scaled to 50%, 100% or 150%, and a dragged shape still follows the pointer exactly: screen deltas are divided by the zoom, so 30 px at 50% moves it 60 units. Shapes stay inside the surface. Center calls `moveTo`, Nudge `moveBy` by 10; with a shape focused Alt with an arrow nudges 1, Alt+Shift 10. The log shows both positions after each change.',
      },
    },
  },
} satisfies Meta<typeof Canvas>;

export default meta;

const zooms = [0.5, 1, 1.5];

export const MoveZoom: StoryFn<typeof meta> = () => {
  const [zoom, setZoom] = useState(1);
  const [log, setLog] = useState<{ id: number; text: string }[]>([]);
  const handlePositionsChange = ({ circle, square }: Record<string, MovePoint>) => {
    const text = `Circle at ${circle?.x}, ${circle?.y} · Square at ${square?.x}, ${square?.y}`;
    setLog(lines => [...lines, { id: lines.length, text }]);
  };
  const handleZoomClick = (event: MouseEvent<HTMLButtonElement>) =>
    setZoom(Number(event.currentTarget.value));
  return (
    <div className='flex items-start gap-16'>
      <Canvas
        aria-label='Canvas'
        zoom={zoom}
        onPositionsChange={handlePositionsChange}
        className='flex flex-col gap-24'
        data-testid='canvas'
      >
        <div data-slot='controls' className='flex gap-4'>
          {zooms.map(option => (
            <button
              key={option}
              type='button'
              value={option}
              aria-pressed={zoom === option}
              onClick={handleZoomClick}
              className={cn(buttonClass, 'aria-pressed:bg-bg-surface-3')}
            >
              {option * 100}%
            </button>
          ))}
          <CanvasAction value='center' className={buttonClass}>
            Center
          </CanvasAction>
          <CanvasAction value='nudge' className={buttonClass}>
            Nudge
          </CanvasAction>
        </div>
        <div data-slot='move-area' className={cn(moveBoardClass, 'overflow-hidden')}>
          <CanvasSurface className='relative h-176 w-272 origin-top-left bg-[radial-gradient(var(--color-border-primary-light)_1px,transparent_1px)] bg-size-[16px_16px]'>
            <CanvasShape
              value='circle'
              aria-label='Circle'
              data-shape='round'
              className='absolute box-border size-48 cursor-grab touch-none rounded-full bg-bg-strong-primary shadow-xs focus-visible:ring-3 focus-visible:ring-focus-primary focus-visible:outline-none'
            />
            <CanvasShape
              value='square'
              aria-label='Square'
              className='absolute box-border size-48 cursor-grab touch-none rounded-8 bg-bg-surface-2 shadow-xs ring-1 ring-border-strong-primary ring-inset focus-visible:ring-3 focus-visible:ring-focus-primary focus-visible:outline-none'
            />
          </CanvasSurface>
        </div>
      </Canvas>
      <ol data-slot='log' aria-label='Log' className='w-240 font-mono text-xs text-text-secondary'>
        {log.map(line => (
          <li key={line.id}>{line.text}</li>
        ))}
      </ol>
    </div>
  );
};
