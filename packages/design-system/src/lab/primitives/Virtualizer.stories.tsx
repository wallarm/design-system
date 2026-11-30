// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { useVirtualizer } from '@wallarm-org/behaviors/react';

const meta = {
  title: 'Behaviors Lab/Primitives/Virtualizer',
  parameters: {
    docs: {
      description: {
        component:
          'The bare kernel virtualizer (`createVirtualizer` through `useVirtualizer`), after UI SDK `examples/behaviors/react/virtualizer.tsx`: a scroller bound by `ref={virtualizer.connect}`, a sizer as tall as every row, and only the rows in view at their offset. The count under the list shows how few of the 10 000 rows are in the page. Utility classes are only for readability.',
      },
    },
  },
} satisfies Meta;

export default meta;

const COUNT = 10000;
const ROW = 32;

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const amount = (index: number) => ((index * 7919) % 100000) / 100;

/** 10 000 fixed 32 px rows; scroll it, or Tab in and use the keys a scroller takes. */
export const Ledger: StoryFn<typeof meta> = () => {
  const { items, size, virtualizer } = useVirtualizer({
    count: () => COUNT,
    estimate: () => ROW,
  });

  return (
    <div className='flex w-320 flex-col gap-8'>
      <div
        ref={virtualizer.connect}
        data-testid='ledger'
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a scroller takes focus for its keys, as UI SDK's
        tabIndex={0}
        className='h-320 overflow-auto border border-border-primary'
      >
        <div role='list' aria-label='Ledger' className='relative' style={{ height: size }}>
          {items.map(item => (
            <div
              key={item.key}
              role='listitem'
              aria-setsize={COUNT}
              aria-posinset={item.index + 1}
              className='absolute inset-x-0 flex items-center justify-between px-8 text-text-primary'
              style={{ top: item.start, height: ROW }}
            >
              <span className='text-text-secondary'>Entry {item.index + 1}</span>
              <span>{money.format(amount(item.index))}</span>
            </div>
          ))}
        </div>
      </div>
      <p
        data-testid='rendered'
        data-rendered={items.length}
        className='text-xs text-text-secondary'
      >
        {items.length} of 10,000 rows in the page
      </p>
    </div>
  );
};
