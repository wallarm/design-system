import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  ScrollAreaContent,
  ScrollAreaCorner,
  ScrollAreaRoot,
  ScrollAreaScrollbar,
  ScrollAreaThumb,
  ScrollAreaViewport,
} from '@wallarm-org/behaviors/react';
import { cn, focusRingClasses, scrollbarRecipe, scrollbarThumbRecipe } from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/ScrollArea',
  component: ScrollAreaRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof ScrollAreaRoot>;

export default meta;

const ROWS = Array.from({ length: 50 }, (_, index) => `Row ${index + 1}`);
const COLUMNS = Array.from({ length: 30 }, (_, index) => `Column ${index + 1}`);
const GRID = ROWS.map(row => ({ row, cells: COLUMNS.map(column => `${row}, ${column}`) }));

// The DS ScrollArea look from its recipes. The primitive writes no layout: the bars sit over the
// viewport's end and bottom edges, 4px in from the ends, as the DS scrollbar does. A bar fades out
// while its axis fits; the thumb shows while the pointer is over the area (`data-hover`).
const root = 'relative size-320';
// The viewport hides the native scrollbar inline (`scrollbar-width: none`); old WebKit needs the class.
const viewport = cn(focusRingClasses, 'size-full overflow-auto [&::-webkit-scrollbar]:hidden');
const barY = cn(
  scrollbarRecipe({ orientation: 'vertical' }),
  // `end-3` in place of the recipe's physical `mr-3`, so the bar keeps its gap right to left.
  'absolute end-3 top-4 bottom-4 mr-0 touch-none select-none not-data-overflow-y:opacity-0',
);
const barX = cn(
  scrollbarRecipe({ orientation: 'horizontal' }),
  'absolute start-4 end-4 bottom-4 touch-none select-none not-data-overflow-x:opacity-0',
);
const thumbY = cn(
  scrollbarThumbRecipe({ orientation: 'vertical' }),
  'h-(--thumb-height) data-hover:opacity-50',
);
const thumbX = cn(
  scrollbarThumbRecipe({ orientation: 'horizontal' }),
  'w-(--thumb-width) data-hover:opacity-50',
);
const corner = 'absolute bottom-0 end-0 h-(--corner-height) w-(--corner-width)';
// The DS story's sample boxes: info tokens, so dark mode needs no extra classes.
const box =
  'flex shrink-0 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-8 py-4 font-mono text-xs text-text-info';

const renderRow = (row: string) => (
  <div key={row} className={cn(box, 'h-40')}>
    {row}
  </div>
);
const renderColumn = (column: string) => (
  <div key={column} className={cn(box, 'h-full w-120')}>
    {column}
  </div>
);
const renderCell = (cell: string) => (
  <span key={cell} className={cn(box, 'h-40 w-160')}>
    {cell}
  </span>
);
const renderGridRow = ({ row, cells }: (typeof GRID)[number]) => (
  <div key={row} className='flex gap-4'>
    {cells.map(renderCell)}
  </div>
);

/** Point at the list: the thumb shows. Drag it, press the track to jump there, or wheel over the bar. Tab to the list and press Down Arrow to scroll it. */
export const Vertical: StoryFn<typeof meta> = () => (
  <ScrollAreaRoot data-testid='scroll-area' className={root}>
    <ScrollAreaViewport className={viewport}>
      <ScrollAreaContent className='flex flex-col gap-4'>{ROWS.map(renderRow)}</ScrollAreaContent>
    </ScrollAreaViewport>
    <ScrollAreaScrollbar className={barY}>
      <ScrollAreaThumb className={thumbY} />
    </ScrollAreaScrollbar>
  </ScrollAreaRoot>
);

/** Scroll down and across, or drag either thumb. The bars stop short of the corner where they meet. */
export const BothAxes: StoryFn<typeof meta> = () => (
  <ScrollAreaRoot data-testid='scroll-area' className={root}>
    <ScrollAreaViewport className={viewport}>
      <ScrollAreaContent className='flex w-fit flex-col gap-4'>
        {GRID.map(renderGridRow)}
      </ScrollAreaContent>
    </ScrollAreaViewport>
    <ScrollAreaScrollbar className={cn(barY, 'bottom-12')}>
      <ScrollAreaThumb className={thumbY} />
    </ScrollAreaScrollbar>
    <ScrollAreaScrollbar orientation='horizontal' className={cn(barX, 'end-8')}>
      <ScrollAreaThumb className={thumbX} />
    </ScrollAreaScrollbar>
    <ScrollAreaCorner className={corner} />
  </ScrollAreaRoot>
);

/** Point at the columns: the inner thumb shows too. Drag it to scroll the columns; the outer list stays put. Each area measures its own content. */
export const Nested: StoryFn<typeof meta> = () => (
  <ScrollAreaRoot data-testid='outer' className={root}>
    <ScrollAreaViewport className={viewport}>
      <ScrollAreaContent className='flex flex-col gap-4'>
        {ROWS.slice(0, 5).map(renderRow)}
        <ScrollAreaRoot data-testid='inner' className='relative h-160 shrink-0'>
          <ScrollAreaViewport className={viewport}>
            <ScrollAreaContent className='flex h-full w-fit gap-4'>
              {COLUMNS.map(renderColumn)}
            </ScrollAreaContent>
          </ScrollAreaViewport>
          <ScrollAreaScrollbar orientation='horizontal' className={barX}>
            <ScrollAreaThumb className={thumbX} />
          </ScrollAreaScrollbar>
        </ScrollAreaRoot>
        {ROWS.slice(5).map(renderRow)}
      </ScrollAreaContent>
    </ScrollAreaViewport>
    <ScrollAreaScrollbar className={barY}>
      <ScrollAreaThumb className={thumbY} />
    </ScrollAreaScrollbar>
  </ScrollAreaRoot>
);
