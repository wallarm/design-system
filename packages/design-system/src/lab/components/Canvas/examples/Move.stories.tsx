// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { useRef, useState } from 'react';

import type { ChangeDetails, MovePoint, MoveReason } from '@wallarm-org/behaviors';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { cn } from '../../../../utils/cn';
import { moveBoardClass, moveItemClass } from './classes';
import { Stickers, StickersSticker } from './move.primitive';
import { Widgets, WidgetsGuide, WidgetsItem } from './moveSnap.primitive';

const meta = {
  title: 'Behaviors/Canvas/Move',
  component: Stickers,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'UI SDK’s `move` example on the behaviors kernel (`createMove` with `spatialMove` roving focus, behavior as UI SDK 220c1a0). A sticker follows the pointer once it moves 3 px (a shorter press stays a click and only focuses it) and lands on a 4 px grid inside the board; Escape mid-drag puts it back. With a sticker focused, Alt with an arrow nudges it 4 px, Alt+Shift 40 px, and the arrows alone move focus to the nearest sticker that way. Each move is announced (“Cactus moved to 64, 60.”) and logged with its reason. The draft offset is painted in the sticker’s `bind`, so a drag renders nothing.',
      },
    },
  },
} satisfies Meta<typeof Stickers>;

export default meta;

const emoji: Record<string, string> = { Cactus: '🌵', Lemon: '🍋', Rocket: '🚀' };

const start: Record<string, MovePoint> = {
  Cactus: { x: 24, y: 28 },
  Lemon: { x: 108, y: 96 },
  Rocket: { x: 192, y: 20 },
};

export const Move: StoryFn<typeof meta> = () => {
  const positions = useRef(start);
  const [log, setLog] = useState<{ id: number; text: string }[]>([]);
  const handlePositionsChange = (
    next: Record<string, MovePoint>,
    details: ChangeDetails<MoveReason>,
  ) => {
    const lines: string[] = [];
    for (const [sticker, at] of Object.entries(next)) {
      const was = positions.current[sticker];
      if (was?.x !== at.x || was?.y !== at.y) {
        lines.push(`${sticker} moved to ${at.x}, ${at.y} (${details.reason})`);
      }
    }
    positions.current = next;
    setLog(current => [
      ...current,
      ...lines.map((text, index) => ({ id: current.length + index, text })),
    ]);
  };
  return (
    <div className='flex items-start gap-16'>
      <Stickers
        aria-label='Stickers'
        defaultPositions={start}
        onPositionsChange={handlePositionsChange}
        className={moveBoardClass}
        data-testid='stickers'
      >
        {Object.keys(start).map(sticker => (
          <StickersSticker
            key={sticker}
            value={sticker}
            aria-label={sticker}
            className={cn(moveItemClass, 'grid size-56 place-items-center text-2xl')}
          >
            {emoji[sticker]}
          </StickersSticker>
        ))}
      </Stickers>
      <ol data-slot='log' aria-label='Log' className='w-240 font-mono text-xs text-text-secondary'>
        {log.map(line => (
          <li key={line.id}>{line.text}</li>
        ))}
      </ol>
    </div>
  );
};

const widgetPositions: Record<string, MovePoint> = {
  Requests: { x: 16, y: 16 },
  Attacks: { x: 168, y: 28 },
  Hosts: { x: 60, y: 112 },
};

const guideClass =
  'pointer-events-none absolute z-2 box-content border-0 border-border-strong-brand';

/** A dragged widget snaps to another's edges and middles, with a guide along the line; hold Alt to place it freely. */
export const Snap: StoryFn<typeof meta> = () => (
  <Widgets
    aria-label='Dashboard'
    defaultPositions={widgetPositions}
    className={moveBoardClass}
    data-testid='widgets'
  >
    {Object.keys(widgetPositions).map(widget => (
      <WidgetsItem
        key={widget}
        value={widget}
        aria-label={widget}
        className={cn(moveItemClass, 'grid place-items-center text-sm')}
      >
        {widget}
      </WidgetsItem>
    ))}
    <WidgetsGuide axis='x' className={cn(guideClass, 'border-l')} />
    <WidgetsGuide axis='y' className={cn(guideClass, 'border-t')} />
  </Widgets>
);
