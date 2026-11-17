// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { cn } from '../../../utils/cn';
import { buttonClass, noteClass, surfaceClass } from './classes';
import { Board, BoardNote, BoardReset, BoardWorld } from './viewport.primitive';

const meta = {
  title: 'Behaviors Lab/Canvas/Viewport',
  component: Board,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'UI SDK’s `viewport` example on the behaviors kernel (`createViewport`, behavior as UI SDK 220c1a0). The wheel pans, Ctrl or ⌘ with the wheel (and a trackpad pinch) zooms at the pointer, a drag on empty space pans from the first pixel (UI SDK has no threshold here), two fingers pinch, and with the board focused `+`, `-` and `0` zoom at the center and announce “Zoom N%”. Zoom stays within 10%–400%. The world layer is painted in its slot’s `bind`, so panning renders nothing. Reset View goes back to 100% at the origin.',
      },
    },
  },
} satisfies Meta<typeof Board>;

export default meta;

const notes = [
  { value: 'plan', text: 'Plan the launch', x: 24, y: 24 },
  { value: 'copy', text: 'Write the copy', x: 144, y: 80 },
  { value: 'ship', text: 'Ship it', x: 40, y: 136 },
  { value: 'far', text: 'Found me', x: 520, y: 320 },
];

export const Viewport: StoryFn<typeof meta> = () => (
  <Board aria-label='Board' className={surfaceClass} data-testid='board'>
    <BoardWorld className='absolute top-0 left-0'>
      {notes.map(note => (
        <BoardNote key={note.value} value={note.value} x={note.x} y={note.y} className={noteClass}>
          {note.text}
        </BoardNote>
      ))}
    </BoardWorld>
    <BoardReset className={cn(buttonClass, 'absolute end-8 bottom-8')}>Reset View</BoardReset>
  </Board>
);
