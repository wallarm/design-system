import { useState } from 'react';

import type { ListStatus } from '@wallarm-org/behaviors';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { buttonBaseRecipe, buttonRecipe, cn } from '../../../recipes';
import {
  DataTableActionBar,
  type DataTableColumn,
  DataTable as DataTableRoot,
  selectColumn,
} from './index';

const meta = {
  title: 'Behaviors/Recipes/DataTable',
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'The DS Table’s interactions on behaviors over TanStack Table: the page scrolls the rows (`useVirtualizer` on `document.scrollingElement`), a previous page loads at the top and keeps what’s in view still (`createLoadMore` `edge: "start"`, `virtualizer.prepend()`), Shift-click ranges take the pressed row’s new state (`createKeySelection` `toggle`), a column edge is a keyboard separator (`bindSizeHandle`), and the action bar sits on a virtual anchor (`autoPosition`) with Escape through the layer stack.',
      },
    },
  },
} satisfies Meta;

export default meta;

interface Hit {
  id: string;
  ip: string;
  path: string;
  hits: number;
}

const hit = (n: number): Hit => ({
  id: String(n),
  ip: `10.0.${Math.abs(n) % 256}.${(Math.abs(n) * 7) % 256}`,
  path: `/api/v1/items/${n}`,
  hits: (Math.abs(n) * 37) % 1000,
});

const page = (from: number) => Array.from({ length: 50 }, (_, i) => hit(from + i));

const columns: DataTableColumn<Hit>[] = [
  selectColumn<Hit>(),
  { accessorKey: 'id', header: 'Request', size: 120 },
  { accessorKey: 'ip', header: 'Source IP', size: 180 },
  { accessorKey: 'path', header: 'Path', size: 260 },
  { accessorKey: 'hits', header: 'Hits', size: 100 },
];

const getRowId = (row: Hit) => row.id;

/** Scroll up past the first row to load an older page; Shift-click a selected row to clear a range. */
export const DataTable: StoryFn<typeof meta> = () => {
  const [rows, setRows] = useState(() => [...page(1000), ...page(1050)]);
  const [status, setStatus] = useState<ListStatus>('idle');
  const loadPrevious = () => {
    setStatus('loading');
    setTimeout(() => {
      setRows(was => [...page(Number(was[0]?.id ?? 0) - 50), ...was]);
      setStatus('idle');
    }, 400);
  };
  const remove = () => setRows(was => was.slice(1));
  return (
    <div data-slot='data-table' data-testid='data-table'>
      <h2 className='mb-16 h-120 text-lg text-text-primary'>Requests</h2>
      <DataTableRoot
        rows={rows}
        columns={columns}
        getRowId={getRowId}
        onLoadPrevious={loadPrevious}
        status={status}
        initialRow={20}
        aria-label='Requests'
        data-testid='data-table'
      >
        <DataTableActionBar>
          <button
            type='button'
            className={cn(
              buttonBaseRecipe({ size: 'small' }),
              buttonRecipe({ variant: 'outline', color: 'neutral-alt' }),
            )}
            onClick={remove}
          >
            Export
          </button>
        </DataTableActionBar>
      </DataTableRoot>
    </div>
  );
};
