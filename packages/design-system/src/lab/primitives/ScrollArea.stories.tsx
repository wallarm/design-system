import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  ScrollAreaContent,
  ScrollAreaCorner,
  ScrollAreaRoot,
  ScrollAreaScrollbar,
  ScrollAreaThumb,
  ScrollAreaViewport,
} from '@wallarm-org/behaviors/react';
import { cn } from '../../utils/cn';

const meta = {
  title: 'Behaviors Lab/Primitives/ScrollArea',
  component: ScrollAreaRoot,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          "Unstyled ScrollArea primitive on the behaviors kernel, Zag's model: a native scroller whose bars show the thumb while the pointer is over the area (`data-hover`). The thumb is at least 20 px; dragging it scrolls, a press on the track jumps there and keeps dragging, and a wheel over a bar scrolls that bar's axis. Overflow flags are measured before the first paint; edges (`data-at-*`), `data-scrolling` (1000 ms) and the thumb and corner geometry are written without a render. The viewport is a tab stop only while it overflows and holds nothing focusable. The primitive writes no layout: utility classes place the bars and are only for readability.",
      },
    },
  },
} satisfies Meta<typeof ScrollAreaRoot>;

export default meta;

const ROWS = Array.from({ length: 50 }, (_, index) => `Row ${index + 1}`);
const COLUMNS = Array.from({ length: 30 }, (_, index) => `Column ${index + 1}`);

const rootClass = 'relative size-320 border border-border-primary';
const viewportClass =
  'size-full overflow-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden';
const barYClass = 'absolute end-0 top-4 bottom-4 mr-3 w-4 touch-none select-none';
const barXClass = 'absolute start-4 end-4 bottom-4 mb-3 h-4 touch-none select-none';
const thumbClass =
  'bg-badge-slate-dark-alt opacity-0 transition-opacity data-hover:opacity-50 rounded-8';
const cornerClass = 'absolute bottom-0 end-0 h-(--corner-height) w-(--corner-width)';

const renderRow = (row: string) => (
  <div key={row} className='h-40 px-12 leading-40'>
    {row}
  </div>
);
const renderColumn = (column: string) => (
  <div key={column} className='h-full w-120 shrink-0 px-12'>
    {column}
  </div>
);
const GRID = ROWS.map(row => ({ row, cells: COLUMNS.map(column => `${row}, ${column}`) }));
const renderCell = (cell: string) => (
  <span key={cell} className='w-120 shrink-0 px-12'>
    {cell}
  </span>
);
const renderGridRow = ({ row, cells }: (typeof GRID)[number]) => (
  <div key={row} className='flex h-40 leading-40'>
    {cells.map(renderCell)}
  </div>
);

/** One vertical bar: hover to see the thumb, drag it, press the track, wheel over the bar. */
export const Vertical: StoryFn<typeof meta> = () => (
  <ScrollAreaRoot data-testid='scroll-area' className={rootClass}>
    <ScrollAreaViewport className={viewportClass}>
      <ScrollAreaContent>{ROWS.map(renderRow)}</ScrollAreaContent>
    </ScrollAreaViewport>
    <ScrollAreaScrollbar className={barYClass}>
      <ScrollAreaThumb className={cn(thumbClass, 'w-4 h-(--thumb-height)')} />
    </ScrollAreaScrollbar>
  </ScrollAreaRoot>
);

/** Both axes and the corner, sized only while both overflow (`data-state`). */
export const BothAxes: StoryFn<typeof meta> = () => (
  <ScrollAreaRoot data-testid='scroll-area' className={rootClass}>
    <ScrollAreaViewport className={viewportClass}>
      <ScrollAreaContent className='w-fit'>{GRID.map(renderGridRow)}</ScrollAreaContent>
    </ScrollAreaViewport>
    <ScrollAreaScrollbar className={barYClass}>
      <ScrollAreaThumb className={cn(thumbClass, 'w-4 h-(--thumb-height)')} />
    </ScrollAreaScrollbar>
    <ScrollAreaScrollbar orientation='horizontal' className={barXClass}>
      <ScrollAreaThumb className={cn(thumbClass, 'h-4 w-(--thumb-width)')} />
    </ScrollAreaScrollbar>
    <ScrollAreaCorner className={cornerClass} />
  </ScrollAreaRoot>
);

/** An area inside an area: each measures and shows its own thumb. */
export const Nested: StoryFn<typeof meta> = () => (
  <ScrollAreaRoot data-testid='outer' className={rootClass}>
    <ScrollAreaViewport className={viewportClass}>
      <ScrollAreaContent>
        {ROWS.slice(0, 5).map(renderRow)}
        <ScrollAreaRoot
          data-testid='inner'
          className='relative mx-12 h-160 border border-border-primary'
        >
          <ScrollAreaViewport className={viewportClass}>
            <ScrollAreaContent className='flex h-full w-fit'>
              {COLUMNS.map(renderColumn)}
            </ScrollAreaContent>
          </ScrollAreaViewport>
          <ScrollAreaScrollbar orientation='horizontal' className={barXClass}>
            <ScrollAreaThumb className={cn(thumbClass, 'h-4 w-(--thumb-width)')} />
          </ScrollAreaScrollbar>
        </ScrollAreaRoot>
        {ROWS.slice(5).map(renderRow)}
      </ScrollAreaContent>
    </ScrollAreaViewport>
    <ScrollAreaScrollbar className={barYClass}>
      <ScrollAreaThumb className={cn(thumbClass, 'w-4 h-(--thumb-height)')} />
    </ScrollAreaScrollbar>
  </ScrollAreaRoot>
);
