// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { cn } from '../../../../utils/cn';
import { lassoClass, lassoItemClass, lassoSurfaceClass } from './classes';
import { Shapes, ShapesItem, ShapesLasso } from './lasso.primitive';

const meta = {
  title: 'Behaviors/Canvas/Lasso',
  component: Shapes,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'UI SDK’s `lasso` example on the behaviors kernel (`createLasso`, behavior as UI SDK 220c1a0). Drag on empty space (the shapes let presses through) and a rectangle follows the pointer once it moves 3 px; every shape it touches is outlined, and the selection commits once, when the pointer lifts. Shift adds to the selection, a plain drag replaces it, and a drag on nothing clears it. Escape mid-drag lets go without selecting. A press under 3 px is a click: it draws nothing and, as in UI SDK, leaves the selection as it was. The rectangle may run past the surface. Screen readers hear “2 items selected.”, and each change is logged. The rectangle and the touched outlines are painted in `bind`, so drawing renders nothing.',
      },
    },
  },
} satisfies Meta<typeof Shapes>;

export default meta;

const items = [
  { key: 'Circle', x: 24, y: 24, round: true },
  { key: 'Square', x: 134, y: 36, round: false },
  { key: 'Dot', x: 70, y: 130, round: true },
  { key: 'Tile', x: 206, y: 116, round: false },
];

export const Lasso: StoryFn<typeof meta> = () => {
  const [log, setLog] = useState<{ id: number; text: string }[]>([]);
  const handleSelectedChange = (selected: string[]) => {
    const text = `Selected: ${selected.join(', ') || 'none'}`;
    setLog(lines => [...lines, { id: lines.length, text }]);
  };
  return (
    <div className='flex items-start gap-16'>
      <Shapes
        aria-label='Shapes'
        onSelectedChange={handleSelectedChange}
        className={cn(lassoSurfaceClass, 'h-208')}
        data-testid='shapes'
      >
        {items.map(item => (
          <ShapesItem
            key={item.key}
            value={item.key}
            x={item.x}
            y={item.y}
            data-shape={item.round ? 'round' : undefined}
            className={cn(
              lassoItemClass,
              'absolute size-56 bg-bg-surface-1 data-[shape=round]:rounded-full',
            )}
          />
        ))}
        <ShapesLasso className={lassoClass} />
      </Shapes>
      <ol data-slot='log' aria-label='Log' className='w-240 font-mono text-xs text-text-secondary'>
        {log.map(line => (
          <li key={line.id}>{line.text}</li>
        ))}
      </ol>
    </div>
  );
};
