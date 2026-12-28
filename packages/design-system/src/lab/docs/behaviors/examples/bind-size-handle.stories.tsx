import { useEffect, useRef, useState } from 'react';

import { bindSizeHandle } from '@wallarm-org/behaviors';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { cn } from '../../../../recipes';

// The example of the "bindSizeHandle" page: a side panel sized by its edge.

const meta = {
  title: 'Behaviors/Examples/Behaviors/Moving and resizing/bindSizeHandle',
  tags: ['!dev', '!autodocs'],
} satisfies Meta;

export default meta;

const edge = cn(
  'w-4 shrink-0 cursor-col-resize touch-none bg-border-primary-light outline-none',
  'hover:bg-border-strong-primary focus-visible:bg-border-strong-brand',
);

/** Drag the line between Filters and Results, or Tab to it and press Left or Right Arrow: Filters gets narrower or wider, from 120 to 320 pixels. Home and End go to the ends. */
export const SidePanel: StoryFn = () => {
  const [width, setWidth] = useState(200);
  const handle = useRef<HTMLDivElement>(null);
  const latest = useRef(width);
  const bound = useRef<ReturnType<typeof bindSizeHandle> | null>(null);
  useEffect(() => {
    latest.current = width;
    bound.current?.update();
  }, [width]);
  useEffect(() => {
    if (!handle.current) return;
    bound.current = bindSizeHandle(handle.current, {
      value: () => latest.current,
      min: () => 120,
      max: () => 320,
      onChange: next => {
        latest.current = next;
        setWidth(next);
      },
    });
    return () => bound.current?.disconnect();
  }, []);
  return (
    <div
      data-testid='bind-size-handle'
      className='flex h-160 w-560 overflow-hidden rounded-12 border-1 border-border-primary-light text-sm'
    >
      <div className='shrink-0 p-12 text-text-primary' style={{ width }}>
        Filters ({width}px)
      </div>
      <div ref={handle} aria-label='Resize Filters' className={edge} />
      <div className='flex-1 p-12 text-text-secondary'>Results</div>
    </div>
  );
};
