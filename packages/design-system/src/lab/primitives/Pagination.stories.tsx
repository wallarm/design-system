import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import type { PaginationEntry } from '@wallarm-org/behaviors';
import {
  PaginationEllipsis,
  PaginationItem,
  PaginationList,
  PaginationNext,
  PaginationPrevious,
  PaginationRoot,
} from '@wallarm-org/behaviors/react';

const meta = {
  title: 'Behaviors Lab/Primitives/Pagination',
  component: PaginationRoot,
  parameters: {
    docs: {
      description: {
        component:
          'Unstyled Pagination primitive on the behaviors kernel, with Zag semantics: `ceil(total / pageSize)` pages (0 allowed), page buttons labelled "page N" / "last page, page N" with `aria-current="page"` on the current one, and Previous/Next natively disabled at the ends. Every button is a native tab stop; there is no keyboard model. A page size change resets an out-of-range page to 1 after its commit. Utility classes are only for readability.',
      },
    },
  },
} satisfies Meta<typeof PaginationRoot>;

export default meta;

const buttonClass =
  'min-w-32 px-8 py-4 border border-border-primary text-text-secondary aria-[current=page]:bg-states-primary-active aria-[current=page]:text-text-primary disabled:opacity-50 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus-primary';

const renderEntry = (entry: PaginationEntry, index: number) => (
  <li key={entry.type === 'page' ? `page-${entry.value}` : `ellipsis-${index}`}>
    {entry.type === 'page' ? (
      <PaginationItem value={entry.value} className={buttonClass}>
        {entry.value}
      </PaginationItem>
    ) : (
      <PaginationEllipsis className='px-8 text-text-secondary'>…</PaginationEllipsis>
    )}
  </li>
);

/** Uncontrolled, 120 items at 10 a page: 12 pages. */
export const Basic: StoryFn<typeof meta> = () => (
  <PaginationRoot
    data-testid='pagination'
    aria-label='Pagination'
    total={120}
    className='flex items-center gap-4'
  >
    <PaginationPrevious className={buttonClass}>Previous</PaginationPrevious>
    <PaginationList className='flex items-center gap-4'>{renderEntry}</PaginationList>
    <PaginationNext className={buttonClass}>Next</PaginationNext>
  </PaginationRoot>
);
