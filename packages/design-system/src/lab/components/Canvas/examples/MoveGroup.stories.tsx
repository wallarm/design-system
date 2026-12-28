// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { useRef, useState } from 'react';

import type { MovePoint } from '@wallarm-org/behaviors';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Pin } from '../../../../icons';
import { cn } from '../../../../utils/cn';
import { moveBoardClass, moveItemClass } from './classes';
import { Notes, NotesNote, titles } from './moveGroup.primitive';

const meta = {
  title: 'Behaviors/Canvas/MoveGroup',
  component: Notes,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'UI SDK’s `move-group` example on the behaviors kernel (`createMove` with `group`, `disabled`, `label` and `message`, behavior as UI SDK 220c1a0). A press selects a note, Shift+press or Space adds or removes it, a press on empty board clears. A drag moves every selected note together on a 20 px grid, inside the board; the pinned Ship note can’t be dragged or nudged. With a note focused Alt with an arrow moves its group 20 px, Alt+Shift 200 px, and the arrows alone move focus to the nearest note that way. Screen readers hear “Moved 2 notes.” or “Draft is at 80, 120.”.',
      },
    },
  },
} satisfies Meta<typeof Notes>;

export default meta;

const start: Record<string, MovePoint> = {
  plan: { x: 20, y: 20 },
  draft: { x: 100, y: 60 },
  ship: { x: 180, y: 120 },
};

export const MoveGroup: StoryFn<typeof meta> = () => {
  const positions = useRef(start);
  const [log, setLog] = useState<{ id: number; text: string }[]>([]);
  const handlePositionsChange = (next: Record<string, MovePoint>) => {
    const lines: string[] = [];
    for (const [key, at] of Object.entries(next)) {
      const was = positions.current[key];
      if (was?.x !== at.x || was?.y !== at.y) {
        lines.push(`${titles[key]} moved to ${at.x}, ${at.y}`);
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
      <Notes
        aria-label='Notes'
        defaultPositions={start}
        onPositionsChange={handlePositionsChange}
        className={moveBoardClass}
        data-testid='notes'
      >
        {Object.entries(titles).map(([key, title]) => (
          <NotesNote
            key={key}
            value={key}
            className={cn(
              moveItemClass,
              'flex w-80 items-center justify-between px-12 py-8 text-sm aria-disabled:cursor-default aria-disabled:text-text-secondary aria-disabled:ring-border-primary-light aria-selected:bg-bg-surface-3 aria-selected:ring-2',
            )}
          >
            {title}
            {key === 'ship' && <Pin aria-hidden='true' className='size-16' />}
          </NotesNote>
        ))}
      </Notes>
      <ol data-slot='log' aria-label='Log' className='w-240 font-mono text-xs text-text-secondary'>
        {log.map(line => (
          <li key={line.id}>{line.text}</li>
        ))}
      </ol>
    </div>
  );
};
