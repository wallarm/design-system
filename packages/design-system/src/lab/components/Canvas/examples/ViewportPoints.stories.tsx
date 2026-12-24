// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { useState } from 'react';

import type { ChangeDetails, Viewport, ViewportReason } from '@wallarm-org/behaviors';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { cn } from '../../../../utils/cn';
import { surfaceClass } from './classes';
import {
  Dots,
  DotsDot,
  DotsLabel,
  DotsView,
  DotsWorld,
  type Point,
} from './viewportPoints.primitive';

const meta = {
  title: 'Behaviors/Canvas/ViewportPoints',
  component: Dots,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'UI SDK’s `viewport-points` example on the behaviors kernel (`createViewport` with a controlled viewport, behavior as UI SDK 220c1a0). A double-click on empty space drops a dot at its canvas point (`toCanvas`); a label shows the last dot’s canvas point and follows it on screen (`toScreen`); the readout shows the canvas part in view (`visible`). The log lists each new reason and zoom from `onViewportChange`. Not copied from UI SDK: its readout starts at “0, 0 to 0, 0” until the first change (read before the surface exists), and its zoom keys announce the zoom before the key on a controlled viewport (it reads the store, which the parent updates later); here the readout is right at once and the announcement says the new zoom.',
      },
    },
  },
} satisfies Meta<typeof Dots>;

export default meta;

const chipClass =
  'pointer-events-none whitespace-nowrap rounded-4 bg-bg-surface-1 px-6 py-2 font-mono text-xs leading-20';

export const ViewportPoints: StoryFn<typeof meta> = () => {
  const [viewport, setViewport] = useState<Viewport>({ x: 0, y: 0, zoom: 1 });
  const [dots, setDots] = useState<Point[]>([]);
  const [log, setLog] = useState<{ id: number; text: string }[]>([]);
  const handleViewportChange = (next: Viewport, details: ChangeDetails<ViewportReason>) => {
    setViewport(next);
    const message = `Moved by ${details.reason}, zoom ${Math.round(next.zoom * 100)}%`;
    setLog(lines =>
      lines.at(-1)?.text === message ? lines : [...lines, { id: lines.length, text: message }],
    );
  };
  const handleDotsChange = (next: Point[]) => setDots(next);
  return (
    <div className='flex items-start gap-16'>
      <Dots
        aria-label='Dots'
        viewport={viewport}
        onViewportChange={handleViewportChange}
        dots={dots}
        onDotsChange={handleDotsChange}
        className={cn(surfaceClass, 'cursor-crosshair overflow-clip active:cursor-crosshair')}
        data-testid='dots'
      >
        <DotsWorld className='pointer-events-none absolute top-0 left-0'>
          {dots.map(dot => (
            <DotsDot
              key={`${dot.x},${dot.y}`}
              x={dot.x}
              y={dot.y}
              className='absolute -mt-4 -ml-4 size-8 rounded-full bg-bg-strong-primary'
            />
          ))}
        </DotsWorld>
        <DotsView
          className={cn(
            chipClass,
            'absolute bottom-8 left-8 text-text-secondary ring-1 ring-border-primary-light ring-inset before:content-["In_view:_"] after:content-[attr(data-view)]',
          )}
        />
        <DotsLabel
          className={cn(
            chipClass,
            'absolute ms-8 -translate-y-1/2 ring-1 ring-border-primary ring-inset after:content-[attr(data-at)]',
          )}
        />
      </Dots>
      <ol data-slot='log' aria-label='Log' className='w-240 font-mono text-xs text-text-secondary'>
        {log.map(line => (
          <li key={line.id}>{line.text}</li>
        ))}
      </ol>
    </div>
  );
};
