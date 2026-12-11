import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import * as DSPagination from '../../../components/Pagination';
import { VStack } from '../../../components/Stack';
import { createTableColumnHelper, Table, type TableColumnDef } from '../../../components/Table';
import { Text } from '../../../components/Text';
import * as DS from '../../../index';
import {
  Pagination,
  PaginationEllipsis,
  PaginationItem,
  PaginationList,
  PaginationNext,
  PaginationPageSize,
  PaginationPrevious,
  useClientPagination,
} from './index';

const DESCRIPTION = [
  'The lab Pagination (behaviors `pagination` primitive, Zag semantics, UI SDK `paginationRange`) above, the DS `Pagination` story (Ark) below, in the same state.',
  'Same markup, classes, labels and range: a `nav` with no role attribute, a `ul` of plain `li`s, page buttons labelled "page N" / "last page, page N" with `aria-current="page"` and `data-selected` on the current one, an `aria-hidden` ellipsis, and Previous/Next on the DS ghost `Button`, natively disabled at the ends. Every button is a native tab stop. A page size change resets an out-of-range page to 1 after its commit; a `total` change does not (O5).',
  'API differences: `count` is `total`; the callbacks are `(page, details)` / `(pageSize, details)` with a cancelable `details` (`reason`, `event`, `cancel()`); `PaginationEllipsis` drops `index`; `useClientPagination` returns `total`; `type` / `getPageUrl` are gone (O1, never worked); the root takes the nav’s props, so `id` and `data-*` land on it (O7); a part’s own `data-testid` wins over the cascade (O6). Copied on purpose: the fixed "previous page"/"next page" labels (O2) and focus dropping to the body when a step disables under the keyboard (O3).',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Pagination',
  component: Pagination,
  subcomponents: {
    PaginationPageSize,
    PaginationPrevious,
    PaginationList,
    PaginationItem,
    PaginationEllipsis,
    PaginationNext,
  },
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof Pagination>;

export default meta;

type Story = StoryFn<typeof meta>;

const label = 'text-xs text-text-secondary mb-8';

export const Full: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Pagination
        total={120}
        pageSize={10}
        defaultPage={2}
        align='center'
        aria-label='Search results'
        data-testid='lab-pagination'
      >
        <PaginationPrevious />
        <PaginationList />
        <PaginationNext />
      </Pagination>
    </div>
    {/* DS: Full (from components/Pagination/Pagination.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Pagination
        count={120}
        pageSize={10}
        defaultPage={2}
        align='center'
        aria-label='Search results'
      >
        <DS.PaginationPrevious />
        <DS.PaginationList />
        <DS.PaginationNext />
      </DS.Pagination>
    </div>
  </DS.VStack>
);

export const Simple: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Pagination
        total={120}
        pageSize={10}
        defaultPage={2}
        align='center'
        data-testid='lab-pagination'
      >
        <PaginationList />
      </Pagination>
    </div>
    {/* DS: Simple (from components/Pagination/Pagination.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Pagination count={120} pageSize={10} defaultPage={2} align='center'>
        <DS.PaginationList />
      </DS.Pagination>
    </div>
  </DS.VStack>
);

export const LinksOnly: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Pagination
        total={120}
        pageSize={10}
        defaultPage={2}
        align='center'
        data-testid='lab-pagination'
      >
        <PaginationPrevious />
        <PaginationNext />
      </Pagination>
    </div>
    {/* DS: LinksOnly (from components/Pagination/Pagination.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Pagination count={120} pageSize={10} defaultPage={2} align='center'>
        <DS.PaginationPrevious />
        <DS.PaginationNext />
      </DS.Pagination>
    </div>
  </DS.VStack>
);

export const WithPageSize: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Pagination
        total={120}
        defaultPageSize={25}
        defaultPage={2}
        align='right'
        data-testid='lab-pagination'
      >
        <PaginationPageSize options={[10, 25, 50]} />
        <PaginationPrevious />
        <PaginationList />
        <PaginationNext />
      </Pagination>
    </div>
    {/* DS: WithPageSize (from components/Pagination/Pagination.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Pagination count={120} defaultPageSize={25} defaultPage={2} align='right'>
        <DS.PaginationPageSize options={[10, 25, 50]} />
        <DS.PaginationPrevious />
        <DS.PaginationList />
        <DS.PaginationNext />
      </DS.Pagination>
    </div>
  </DS.VStack>
);

export const Sizes: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack gap={24}>
        <Pagination
          total={120}
          pageSize={10}
          defaultPage={2}
          size='medium'
          align='center'
          data-testid='lab-pagination-medium'
        >
          <PaginationPrevious />
          <PaginationList />
          <PaginationNext />
        </Pagination>
        <Pagination
          total={120}
          pageSize={10}
          defaultPage={2}
          size='small'
          align='center'
          data-testid='lab-pagination-small'
        >
          <PaginationPrevious />
          <PaginationList />
          <PaginationNext />
        </Pagination>
      </VStack>
    </div>
    {/* DS: Sizes (from components/Pagination/Pagination.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack gap={24}>
        <DS.Pagination count={120} pageSize={10} defaultPage={2} size='medium' align='center'>
          <DS.PaginationPrevious />
          <DS.PaginationList />
          <DS.PaginationNext />
        </DS.Pagination>
        <DS.Pagination count={120} pageSize={10} defaultPage={2} size='small' align='center'>
          <DS.PaginationPrevious />
          <DS.PaginationList />
          <DS.PaginationNext />
        </DS.Pagination>
      </DS.VStack>
    </div>
  </DS.VStack>
);

const ALIGNS = ['left', 'center', 'right'] as const;

export const Alignment: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack gap={24} className='w-600'>
        {ALIGNS.map(align => (
          <Pagination
            key={align}
            total={120}
            pageSize={10}
            defaultPage={2}
            align={align}
            data-testid={`lab-pagination-${align}`}
          >
            <PaginationList />
          </Pagination>
        ))}
      </VStack>
    </div>
    {/* DS: Alignment (from components/Pagination/Pagination.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack gap={24} className='w-600'>
        {(['left', 'center', 'right'] as const).map(align => (
          <DS.Pagination key={align} count={120} pageSize={10} defaultPage={2} align={align}>
            <DS.PaginationList />
          </DS.Pagination>
        ))}
      </DS.VStack>
    </div>
  </DS.VStack>
);

export const ManyPages: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Pagination
        total={500}
        pageSize={10}
        defaultPage={6}
        siblingCount={1}
        boundaryCount={1}
        align='center'
        data-testid='lab-pagination'
      >
        <PaginationPrevious />
        <PaginationList />
        <PaginationNext />
      </Pagination>
    </div>
    {/* DS: ManyPages (from components/Pagination/Pagination.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Pagination
        count={500}
        pageSize={10}
        defaultPage={6}
        siblingCount={1}
        boundaryCount={1}
        align='center'
      >
        <DS.PaginationPrevious />
        <DS.PaginationList />
        <DS.PaginationNext />
      </DS.Pagination>
    </div>
  </DS.VStack>
);

/** Controlled `page` and `pageSize`: page 12, then 50 rows per page, resets to page 1 once. */
export const Playground: Story = () => {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const handlePageChange = (nextPage: number) => setPage(nextPage);
  const handlePageSizeChange = (nextSize: number) => setPageSize(nextSize);
  // DS: Playground (from components/Pagination/Pagination.stories.tsx)
  const [dsPage, setDsPage] = useState(1);
  const [dsPageSize, setDsPageSize] = useState(10);

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Pagination
          total={120}
          page={page}
          pageSize={pageSize}
          align='left'
          onPageChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
          data-testid='lab-pagination'
        >
          <PaginationPageSize options={[10, 25, 50]} />
          <PaginationPrevious />
          <PaginationList />
          <PaginationNext />
        </Pagination>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.Pagination
          count={120}
          page={dsPage}
          pageSize={dsPageSize}
          align='left'
          onPageChange={({ page: dsPage }) => setDsPage(dsPage)}
          onPageSizeChange={({ pageSize: dsPageSize }) => setDsPageSize(dsPageSize)}
        >
          <DS.PaginationPageSize options={[10, 25, 50]} />
          <DS.PaginationPrevious />
          <DS.PaginationList />
          <DS.PaginationNext />
        </DS.Pagination>
      </div>
    </DS.VStack>
  );
};

// --- Table + Pagination footer (the DS InTable data) -----------------------------

interface ApiEndpoint {
  id: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  path: string;
  requests: number;
  status: 'Active' | 'Deprecated';
}

const METHODS = ['GET', 'POST', 'PUT', 'DELETE'] as const;

const apiEndpoints: ApiEndpoint[] = Array.from({ length: 47 }, (_, i) => ({
  id: `ep-${i + 1}`,
  method: METHODS[i % METHODS.length] as ApiEndpoint['method'],
  path: `/api/v2/resource/${i + 1}`,
  requests: (i + 1) * 137,
  status: i % 3 === 0 ? 'Deprecated' : 'Active',
}));

const endpointColumnHelper = createTableColumnHelper<ApiEndpoint>();

const endpointColumns: TableColumnDef<ApiEndpoint>[] = [
  endpointColumnHelper.accessor('method', {
    header: 'Method',
    size: 120,
    cell: ({ getValue }) => <Text size='sm'>{getValue()}</Text>,
  }),
  endpointColumnHelper.accessor('path', {
    header: 'Endpoint',
    size: 320,
    cell: ({ getValue }) => <Text size='sm'>{getValue()}</Text>,
  }),
  endpointColumnHelper.accessor('requests', {
    header: 'Requests',
    size: 160,
    cell: ({ getValue }) => <Text size='sm'>{getValue().toLocaleString()}</Text>,
  }),
  endpointColumnHelper.accessor('status', {
    header: 'Status',
    size: 160,
    cell: ({ getValue }) => <Text size='sm'>{getValue()}</Text>,
  }),
];

const getEndpointId = (row: ApiEndpoint) => row.id;

const dsEndpointColumnHelper = DS.createTableColumnHelper<ApiEndpoint>();

const dsEndpointColumns: DS.TableColumnDef<ApiEndpoint>[] = [
  dsEndpointColumnHelper.accessor('method', {
    header: 'Method',
    size: 120,
    cell: ({ getValue }) => <DS.Text size='sm'>{getValue()}</DS.Text>,
  }),
  dsEndpointColumnHelper.accessor('path', {
    header: 'Endpoint',
    size: 320,
    cell: ({ getValue }) => <DS.Text size='sm'>{getValue()}</DS.Text>,
  }),
  dsEndpointColumnHelper.accessor('requests', {
    header: 'Requests',
    size: 160,
    cell: ({ getValue }) => <DS.Text size='sm'>{getValue().toLocaleString()}</DS.Text>,
  }),
  dsEndpointColumnHelper.accessor('status', {
    header: 'Status',
    size: 160,
    cell: ({ getValue }) => <DS.Text size='sm'>{getValue()}</DS.Text>,
  }),
];

export const InTable: Story = () => {
  const { pageData, ...pagination } = useClientPagination(apiEndpoints, 10);
  // DS: InTable (from components/Pagination/Pagination.stories.tsx)
  const { pageData: dsPageData, ...dsPagination } = DSPagination.useClientPagination(
    apiEndpoints,
    10,
  );

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab' className='w-800'>
        <p className={label}>Lab</p>
        <VStack gap={12}>
          <Table data={pageData} columns={endpointColumns} getRowId={getEndpointId} />
          <Pagination
            {...pagination}
            align='right'
            aria-label='API endpoints'
            data-testid='lab-pagination'
          >
            <PaginationPageSize options={[5, 10, 25]} />
            <PaginationPrevious />
            <PaginationList />
            <PaginationNext />
          </Pagination>
        </VStack>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-800'>
          <DS.VStack gap={12}>
            <DS.Table data={dsPageData} columns={dsEndpointColumns} getRowId={row => row.id} />
            <DS.Pagination {...dsPagination} align='right' aria-label='API endpoints'>
              <DS.PaginationPageSize options={[5, 10, 25]} />
              <DS.PaginationPrevious />
              <DS.PaginationList />
              <DS.PaginationNext />
            </DS.Pagination>
          </DS.VStack>
        </div>
      </div>
    </DS.VStack>
  );
};
