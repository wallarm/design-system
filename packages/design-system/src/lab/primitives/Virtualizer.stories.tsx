// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { useVirtualizer } from '@wallarm-org/behaviors/react';
import { cn, focusRingClasses, listPanelClasses } from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/Virtualizer',
} satisfies Meta;

export default meta;

const COUNT = 10000;
// The DS Table body row: 40px of cell and its 1px bottom border.
const ROW = 41;

// The DS Table look: its container frame from `listPanelClasses`, and the body cell tokens on each
// row. `tableBodyCellRecipe` styles a table cell (an end border, a row-group hover), not a whole
// row, so the row takes its tokens.
const scroller = cn(listPanelClasses, focusRingClasses, 'h-320 overflow-auto bg-bg-surface-2');
const row = cn(
  'absolute inset-x-0 flex items-center justify-between gap-16 px-16',
  'border-b border-border-primary-light bg-bg-surface-2 text-sm text-text-primary',
  'hover:overlay-states-primary-hover',
);
const value = 'tabular-nums';
const note = 'text-xs text-text-secondary';

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const amount = (index: number) => ((index * 7919) % 100000) / 100;

/** Scroll the list, or press Tab to focus it and press End: Entry 10000 shows. The count under the list stays small, because only the rows in view and a few past each edge are in the page. */
export const Ledger: StoryFn<typeof meta> = () => {
  const { items, size, virtualizer } = useVirtualizer({
    count: () => COUNT,
    estimate: () => ROW,
  });

  return (
    <div className='flex w-360 flex-col gap-8'>
      <div
        ref={virtualizer.connect}
        data-testid='ledger'
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a scroller takes focus for its keys, as UI SDK's
        tabIndex={0}
        className={scroller}
      >
        <div role='list' aria-label='Ledger' className='relative' style={{ height: size }}>
          {items.map(item => (
            <div
              key={item.key}
              role='listitem'
              aria-setsize={COUNT}
              aria-posinset={item.index + 1}
              className={cn(row, item.index === COUNT - 1 && 'border-b-0')}
              style={{ top: item.start, height: ROW }}
            >
              <span>Entry {item.index + 1}</span>
              <span className={value}>{money.format(amount(item.index))}</span>
            </div>
          ))}
        </div>
      </div>
      <p data-testid='rendered' data-rendered={items.length} className={note}>
        {items.length} of 10,000 rows in the page
      </p>
    </div>
  );
};
