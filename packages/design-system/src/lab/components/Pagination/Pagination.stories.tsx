import { type FC, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import * as ArkStories from '../../../components/Pagination/Pagination.stories';
import { VStack } from '../../../components/Stack';
import { createTableColumnHelper, Table, type TableColumnDef } from '../../../components/Table';
import { Text } from '../../../components/Text';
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

// The Ark stories, rendered as components next to the lab version.
const Ark = ArkStories as unknown as Record<Exclude<keyof typeof ArkStories, 'default'>, FC>;

const label = 'text-xs text-text-secondary mb-8';

export const Full: Story = () => (
  <VStack gap={32}>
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
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.Full />
    </div>
  </VStack>
);

export const Simple: Story = () => (
  <VStack gap={32}>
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
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.Simple />
    </div>
  </VStack>
);

export const LinksOnly: Story = () => (
  <VStack gap={32}>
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
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.LinksOnly />
    </div>
  </VStack>
);

export const WithPageSize: Story = () => (
  <VStack gap={32}>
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
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.WithPageSize />
    </div>
  </VStack>
);

export const Sizes: Story = () => (
  <VStack gap={32}>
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
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.Sizes />
    </div>
  </VStack>
);

const ALIGNS = ['left', 'center', 'right'] as const;

export const Alignment: Story = () => (
  <VStack gap={32}>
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
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.Alignment />
    </div>
  </VStack>
);

export const ManyPages: Story = () => (
  <VStack gap={32}>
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
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.ManyPages />
    </div>
  </VStack>
);

/** Controlled `page` and `pageSize`: page 12, then 50 rows per page, resets to page 1 once. */
export const Playground: Story = () => {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const handlePageChange = (nextPage: number) => setPage(nextPage);
  const handlePageSizeChange = (nextSize: number) => setPageSize(nextSize);

  return (
    <VStack gap={32}>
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
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.Playground />
      </div>
    </VStack>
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

export const InTable: Story = () => {
  const { pageData, ...pagination } = useClientPagination(apiEndpoints, 10);

  return (
    <VStack gap={32}>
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
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.InTable />
      </div>
    </VStack>
  );
};
