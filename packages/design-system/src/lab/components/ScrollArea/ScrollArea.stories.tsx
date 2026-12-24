import { useRef } from 'react';

import { useVirtualizer as useDsVirtualizer } from '@tanstack/react-virtual';
import type { VirtualItem } from '@wallarm-org/behaviors';
import { useVirtualizer } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { HStack, VStack } from '../../../components/Stack';
import * as DS from '../../../index';
import { cn } from '../../../utils/cn';
import {
  ScrollArea,
  ScrollAreaContent,
  ScrollAreaCorner,
  ScrollAreaScrollbar,
  ScrollAreaViewport,
} from './index';

const DESCRIPTION = [
  'The lab ScrollArea (the kernel `scrollArea` primitive, Zag’s model, R156) above, the DS `ScrollArea` story (Ark) below.',
  'Same parts, classes and look: the thumb shows while the pointer is over the area, is at least 20 px, drags, jumps on a track press, and a wheel over a bar scrolls that axis. Zag’s inline geometry is Tailwind.',
  'Fixed and named (API.md): right to left follows the page (O1, no `dir="ltr"`); the viewport is a tab stop while it overflows and holds nothing focusable (O2); content growth, late bars and line-mode wheels are measured (O4, O5, O8); the visibility rules no longer reach a nested area (O6); no first-frame overflow flags (O7). Content keeps `min-width: fit-content` (O3).',
  'Final API: `className` on the viewport, `className` and `style` on the scrollbar, a `--thumb` test id, the root `id` verbatim, no `asChild` / `ids` / `dir`; the root’s `data-testid` is the base of its parts only.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/ScrollArea',
  component: ScrollArea,
  subcomponents: { ScrollAreaViewport, ScrollAreaContent, ScrollAreaScrollbar, ScrollAreaCorner },
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof ScrollArea>;

export default meta;

const label = 'text-xs text-text-secondary mb-8';
// The DS story's `Box`, as classes (no wrapper component).
const box =
  'flex py-4 px-8 items-center justify-center rounded-6 border border-border-info bg-bg-light-info font-mono text-xs text-text-info';

const ITEMS = Array.from({ length: 50 }, (_, index) => `${index + 1}`);
const GRID = Array.from({ length: 30 }, (_, row) =>
  Array.from({ length: 20 }, (_, column) => `${row + 1}·${column + 1}`),
);
/** The default vertical bar, inside a 320px box that gives the fifty rows something to overflow. */
export const Vertical: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='h-320 w-320 overflow-hidden'>
        <ScrollArea data-testid='scroll-area'>
          <ScrollAreaViewport>
            <ScrollAreaContent>
              <VStack>
                {ITEMS.map((value: string) => (
                  <div key={value} className={cn(box, 'h-40 w-full')}>
                    {value}
                  </div>
                ))}
              </VStack>
            </ScrollAreaContent>
          </ScrollAreaViewport>
          <ScrollAreaScrollbar />
          <ScrollAreaCorner />
        </ScrollArea>
      </div>
    </div>
    {/* DS: Vertical (from components/ScrollArea/ScrollArea.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='h-320 w-320 overflow-hidden'>
        <DS.ScrollArea>
          <DS.ScrollAreaViewport>
            <DS.ScrollAreaContent>
              <DS.VStack>
                {new Array(50).fill(null).map((_, index) => {
                  const value = `${index + 1}`;
                  return (
                    <div
                      key={value}
                      className='flex h-40 w-full items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-8 py-4 font-mono text-xs text-text-info'
                    >
                      {value}
                    </div>
                  );
                })}
              </DS.VStack>
            </DS.ScrollAreaContent>
          </DS.ScrollAreaViewport>
          <DS.ScrollAreaScrollbar />
          <DS.ScrollAreaCorner />
        </DS.ScrollArea>
      </div>
    </div>
  </DS.VStack>
);

/** `orientation='horizontal'` puts the bar along the bottom edge. */
export const Horizontal: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='h-320 w-320 overflow-hidden'>
        <ScrollArea data-testid='scroll-area'>
          <ScrollAreaViewport>
            <ScrollAreaContent>
              <HStack>
                {ITEMS.map((value: string) => (
                  <div key={value} className={cn(box, 'h-320 w-40')}>
                    {value}
                  </div>
                ))}
              </HStack>
            </ScrollAreaContent>
          </ScrollAreaViewport>
          <ScrollAreaScrollbar orientation='horizontal' />
          <ScrollAreaCorner />
        </ScrollArea>
      </div>
    </div>
    {/* DS: Horizontal (from components/ScrollArea/ScrollArea.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='h-320 w-320 overflow-hidden'>
        <DS.ScrollArea>
          <DS.ScrollAreaViewport>
            <DS.ScrollAreaContent>
              <DS.HStack>
                {new Array(50).fill(null).map((_, index) => {
                  const value = `${index + 1}`;
                  return (
                    <div
                      key={value}
                      className='flex h-320 w-40 items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-8 py-4 font-mono text-xs text-text-info'
                    >
                      {value}
                    </div>
                  );
                })}
              </DS.HStack>
            </DS.ScrollAreaContent>
          </DS.ScrollAreaViewport>
          <DS.ScrollAreaScrollbar orientation='horizontal' />
          <DS.ScrollAreaCorner />
        </DS.ScrollArea>
      </div>
    </div>
  </DS.VStack>
);
const COUNT = 10_000;
const count = () => COUNT;
const estimate = () => 44;

/**
 * The viewport `ref` is the scroll element, so the kernel `useVirtualizer` binds there. Ten
 * thousand rows, a few dozen in the page. The bar shows for a list that grows after mount (the
 * content's children are measured, O4), unlike the DS story's note.
 */
export const Virtualized: StoryFn<typeof meta> = () => {
  const { items, size, virtualizer } = useVirtualizer({ count, estimate, overscan: 8 });
  // DS: Virtualized (from components/ScrollArea/ScrollArea.stories.tsx)
  const scrollRef = useRef<HTMLDivElement>(null);
  const dsVirtualizer = useDsVirtualizer({
    count: 10_000,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 44,
    overscan: 8,
  });
  return (
    <DS.VStack gap={32} align='start'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='h-320 w-320 overflow-hidden'>
          <ScrollArea data-testid='scroll-area'>
            <ScrollAreaViewport ref={virtualizer.connect}>
              <ScrollAreaContent className='h-auto min-h-full'>
                <div className='relative w-full' style={{ height: size }}>
                  {items.map((item: VirtualItem) => (
                    <div
                      key={item.key}
                      className='absolute top-0 left-0 w-full pb-4'
                      // Virtual geometry (R160).
                      style={{ height: item.size, transform: `translateY(${item.start}px)` }}
                    >
                      <div className={cn(box, 'h-full w-full')}>{item.index + 1}</div>
                    </div>
                  ))}
                </div>
              </ScrollAreaContent>
            </ScrollAreaViewport>
            <ScrollAreaScrollbar />
            <ScrollAreaCorner />
          </ScrollArea>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='h-320 w-320 overflow-hidden'>
          <DS.ScrollArea>
            <DS.ScrollAreaViewport ref={scrollRef}>
              <DS.ScrollAreaContent className='h-auto min-h-full'>
                <div className='relative w-full' style={{ height: dsVirtualizer.getTotalSize() }}>
                  {dsVirtualizer.getVirtualItems().map(item => (
                    <div
                      key={item.key}
                      className='absolute top-0 left-0 w-full pb-4'
                      style={{ height: item.size, transform: `translateY(${item.start}px)` }}
                    >
                      <div className='flex h-full w-full items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-8 py-4 font-mono text-xs text-text-info'>
                        {item.index + 1}
                      </div>
                    </div>
                  ))}
                </div>
              </DS.ScrollAreaContent>
            </DS.ScrollAreaViewport>
            <DS.ScrollAreaScrollbar />
            <DS.ScrollAreaCorner />
          </DS.ScrollArea>
        </div>
      </div>
    </DS.VStack>
  );
};

/** Lab only: both bars and the corner, sized while both axes overflow. */
export const Both: StoryFn<typeof meta> = () => (
  <div className='h-320 w-320 overflow-hidden'>
    <ScrollArea data-testid='scroll-area'>
      <ScrollAreaViewport>
        <ScrollAreaContent>
          <VStack>
            {GRID.map((cells: string[]) => (
              <HStack key={cells[0]} className='w-fit'>
                {cells.map((value: string) => (
                  <div key={value} className={cn(box, 'h-40 w-80 shrink-0')}>
                    {value}
                  </div>
                ))}
              </HStack>
            ))}
          </VStack>
        </ScrollAreaContent>
      </ScrollAreaViewport>
      <ScrollAreaScrollbar />
      <ScrollAreaScrollbar orientation='horizontal' />
      <ScrollAreaCorner />
    </ScrollArea>
  </div>
);

/** Lab only: an area inside an area; each shows its own thumb only (O6). */
export const Nested: StoryFn<typeof meta> = () => (
  <div className='h-320 w-320 overflow-hidden'>
    <ScrollArea data-testid='outer'>
      <ScrollAreaViewport>
        {/* !min-w-0: the content's fit-content min-width (O3) would grow to the inner row. */}
        <ScrollAreaContent className='!min-w-0'>
          <VStack>
            {ITEMS.slice(0, 3).map((value: string) => (
              <div key={value} className={cn(box, 'h-40 w-full')}>
                {value}
              </div>
            ))}
            <div className='h-160 w-full overflow-hidden'>
              <ScrollArea data-testid='inner'>
                <ScrollAreaViewport>
                  <ScrollAreaContent>
                    <HStack>
                      {ITEMS.map((value: string) => (
                        <div key={value} className={cn(box, 'h-320 w-40')}>
                          {value}
                        </div>
                      ))}
                    </HStack>
                  </ScrollAreaContent>
                </ScrollAreaViewport>
                <ScrollAreaScrollbar orientation='horizontal' />
              </ScrollArea>
            </div>
            {ITEMS.slice(3).map((value: string) => (
              <div key={value} className={cn(box, 'h-40 w-full')}>
                {value}
              </div>
            ))}
          </VStack>
        </ScrollAreaContent>
      </ScrollAreaViewport>
      <ScrollAreaScrollbar />
    </ScrollArea>
  </div>
);

/**
 * Lab only, in a `dir="rtl"` wrapper: the lab area follows the page (its bar on the left, O1); the
 * DS one below renders `dir="ltr"` and stays left to right.
 */
export const RTL: StoryFn<typeof meta> = () => (
  <div dir='rtl'>
    <VStack gap={32} align='start'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='h-320 w-320 overflow-hidden'>
          <ScrollArea data-testid='scroll-area'>
            <ScrollAreaViewport>
              <ScrollAreaContent>
                <VStack>
                  {ITEMS.map((value: string) => (
                    <div key={value} className={cn(box, 'h-40 w-full')}>
                      {value}
                    </div>
                  ))}
                </VStack>
              </ScrollAreaContent>
            </ScrollAreaViewport>
            <ScrollAreaScrollbar />
            <ScrollAreaCorner />
          </ScrollArea>
        </div>
      </div>
      {/* DS: Vertical (from components/ScrollArea/ScrollArea.stories.tsx) */}
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='h-320 w-320 overflow-hidden'>
          <DS.ScrollArea>
            <DS.ScrollAreaViewport>
              <DS.ScrollAreaContent>
                <DS.VStack>
                  {new Array(50).fill(null).map((_, index) => {
                    const value = `${index + 1}`;
                    return (
                      <div
                        key={value}
                        className='flex h-40 w-full items-center justify-center rounded-6 border border-border-info bg-bg-light-info px-8 py-4 font-mono text-xs text-text-info'
                      >
                        {value}
                      </div>
                    );
                  })}
                </DS.VStack>
              </DS.ScrollAreaContent>
            </DS.ScrollAreaViewport>
            <DS.ScrollAreaScrollbar />
            <DS.ScrollAreaCorner />
          </DS.ScrollArea>
        </div>
      </div>
    </VStack>
  </div>
);
