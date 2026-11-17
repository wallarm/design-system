// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { cn } from '../../../utils/cn';
import { buttonClass, noteClass, surfaceClass } from './classes';
import {
  FindMap,
  FindMapNote,
  FindMapPane,
  FindMapReset,
  FindMapWorld,
} from './viewportFind.primitive';

const meta = {
  title: 'Behaviors Lab/Canvas/ViewportFind',
  component: FindMap,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'UI SDK’s `viewport-find` example on the behaviors kernel (`createViewport` with `bindFindable`, behavior as UI SDK 220c1a0). The map’s pane rests scrolled 100 000 px from its origin with the world offset to match, so find in page (⌘F or Ctrl+F “lighthouse”) scrolls to a lighthouse anywhere on the canvas, and that scroll becomes a pan; the pane then goes back to rest. The wheel, a drag on empty space and the zoom keys work as in the Viewport example.',
      },
    },
  },
} satisfies Meta<typeof FindMap>;

export default meta;

const notes = [
  { value: 'harbor', text: 'Harbor', x: 112, y: 88 },
  { value: 'east', text: 'East lighthouse', x: 760, y: 96 },
  { value: 'south', text: 'South lighthouse', x: 120, y: 640 },
  { value: 'west', text: 'West lighthouse', x: -560, y: 80 },
  { value: 'north', text: 'North lighthouse', x: 104, y: -480 },
];

export const ViewportFind: StoryFn<typeof meta> = () => (
  <div data-slot='stack' className='flex w-320 max-w-full flex-col items-start gap-12'>
    <p data-slot='hint' className='text-sm text-text-secondary'>
      Search{' '}
      <span data-slot='viewport-term' className='font-medium text-text-primary'>
        lighthouse
      </span>{' '}
      with ⌘F or Ctrl+F
    </p>
    <FindMap aria-label='Map' className={cn(surfaceClass, 'overflow-clip')} data-testid='map'>
      <FindMapPane className='pointer-events-none absolute inset-0 touch-none overflow-scroll [scrollbar-width:none]'>
        <FindMapWorld className='pointer-events-auto absolute top-0 left-0'>
          {notes.map(note => (
            <FindMapNote
              key={note.value}
              value={note.value}
              x={note.x}
              y={note.y}
              className={noteClass}
            >
              {note.text}
            </FindMapNote>
          ))}
        </FindMapWorld>
      </FindMapPane>
      <FindMapReset className={cn(buttonClass, 'absolute end-8 bottom-8')}>Reset View</FindMapReset>
    </FindMap>
  </div>
);
