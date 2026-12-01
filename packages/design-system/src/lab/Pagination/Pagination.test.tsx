// Ported from components/Pagination/Pagination.test.tsx (all 27 scenarios, none dropped: none
// asserts Zag internals) and the interaction and a11y scenarios of Pagination.e2e.ts (:66-93), as
// jsdom tests. The rest pins the lab API (type and export parity with the DS), look parity with the
// DS Full and Sizes fixtures, the oracle quirks the lab does not copy (O6, O7) and the page size
// reset end to end (Review Focus 1).
import { type AriaRole, createRef, type Ref, useState } from 'react';
import { describe, expect, it, rs } from '@rstest/core';
import { render, screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import type { PaginationReason } from '@wallarm-org/behaviors';
import * as DsIndex from '../../components/Pagination';
import {
  Pagination as DsPagination,
  type PaginationEllipsisProps as DsPaginationEllipsisProps,
  type PaginationItemProps as DsPaginationItemProps,
  PaginationList as DsPaginationList,
  type PaginationListProps as DsPaginationListProps,
  PaginationNext as DsPaginationNext,
  type PaginationNextProps as DsPaginationNextProps,
  type PaginationPageChangeDetails as DsPaginationPageChangeDetails,
  type PaginationPageSizeChangeDetails as DsPaginationPageSizeChangeDetails,
  type PaginationPageSizeProps as DsPaginationPageSizeProps,
  PaginationPrevious as DsPaginationPrevious,
  type PaginationPreviousProps as DsPaginationPreviousProps,
  type PaginationProps as DsPaginationProps,
} from '../../components/Pagination';
import * as DsStories from '../../components/Pagination/Pagination.stories';
import { VStack } from '../../components/Stack';
import { lookParity } from '../testing/lookParity';
import type { Equals } from '../testing/typeEquals';
import * as LabIndex from './index';
import {
  Pagination,
  type PaginationAlign,
  PaginationEllipsis,
  type PaginationEllipsisProps,
  PaginationItem,
  type PaginationItemProps,
  PaginationList,
  type PaginationListProps,
  PaginationNext,
  type PaginationNextProps,
  type PaginationPage,
  type PaginationPageChangeDetails,
  PaginationPageSize,
  type PaginationPageSizeChangeDetails,
  type PaginationPageSizeProps,
  PaginationPrevious,
  type PaginationPreviousProps,
  type PaginationProps,
  type PaginationSize,
} from './index';
import * as LabStories from './Pagination.stories';

describe('Pagination root', () => {
  it('renders a nav landmark with aria-label, data-slot and align class', () => {
    render(
      <Pagination count={50} pageSize={10} align='center' aria-label='Results' data-testid='pg'>
        <span>child</span>
      </Pagination>,
    );
    const nav = screen.getByRole('navigation', { name: 'Results' });
    expect(nav).toHaveAttribute('data-slot', 'pagination');
    expect(nav).toHaveAttribute('data-testid', 'pg');
    expect(nav.className).toContain('justify-center');
    expect(screen.getByText('child')).toBeInTheDocument();
  });

  it('defaults to left alignment and the "Pagination" aria-label', () => {
    render(
      <Pagination count={50} pageSize={10} data-testid='pg'>
        <span>child</span>
      </Pagination>,
    );
    const nav = screen.getByTestId('pg');
    expect(nav).toBe(screen.getByRole('navigation', { name: 'Pagination' }));
    expect(nav.className).toContain('justify-start');
  });

  it('aligns right when align="right"', () => {
    render(
      <Pagination count={50} pageSize={10} align='right' data-testid='pg'>
        <span>child</span>
      </Pagination>,
    );
    expect(screen.getByTestId('pg').className).toContain('justify-end');
  });

  it('merges a consumer className with the variant classes', () => {
    render(
      <Pagination count={50} pageSize={10} className='custom-class' data-testid='pg'>
        <span>child</span>
      </Pagination>,
    );
    const nav = screen.getByTestId('pg');
    expect(nav.className).toContain('custom-class');
    expect(nav.className).toContain('justify-start');
  });

  it('forwards ref to the underlying nav element', () => {
    const ref = createRef<HTMLElement>();
    render(
      <Pagination ref={ref} count={50} pageSize={10}>
        <span>child</span>
      </Pagination>,
    );
    expect(ref.current?.tagName).toBe('NAV');
  });

  it('O7 (not copied): id and data-* on the root land on the nav as given', () => {
    render(
      <Pagination count={50} id='results-pager' data-analytics-id='PAGER' data-testid='pg'>
        <span>child</span>
      </Pagination>,
    );
    const nav = screen.getByTestId('pg');
    expect(nav).toHaveAttribute('id', 'results-pager');
    expect(nav).toHaveAttribute('data-analytics-id', 'PAGER');
  });

  it('emits no Zag markup and no role attribute', () => {
    render(
      <Pagination count={120} defaultPage={2} data-testid='pg'>
        <PaginationPrevious />
        <PaginationList />
        <PaginationNext />
      </Pagination>,
    );
    const nav = screen.getByTestId('pg');
    for (const el of [nav, ...nav.querySelectorAll('*')]) {
      for (const attr of ['data-scope', 'data-part', 'dir', 'style', 'role'])
        expect(el.hasAttribute(attr)).toBe(false);
    }
    for (const li of nav.querySelectorAll('li')) expect(li.attributes).toHaveLength(0);
  });
});

describe('Pagination size context', () => {
  it('propagates the default medium size to items and ellipsis', () => {
    render(
      <Pagination count={500} pageSize={10} page={1} data-testid='pg'>
        <ul>
          <PaginationItem value={1}>1</PaginationItem>
          <PaginationEllipsis index={0} />
        </ul>
      </Pagination>,
    );
    expect(screen.getByRole('button', { name: 'page 1' }).className).toContain('size-32');
    expect(screen.getByTestId('pg--ellipsis').className).toContain('size-32');
  });

  it('propagates the small size to items and ellipsis', () => {
    render(
      <Pagination count={500} pageSize={10} page={1} size='small' data-testid='pg'>
        <ul>
          <PaginationItem value={1}>1</PaginationItem>
          <PaginationEllipsis index={0} />
        </ul>
      </Pagination>,
    );
    expect(screen.getByRole('button', { name: 'page 1' }).className).toContain('size-24');
    expect(screen.getByTestId('pg--ellipsis').className).toContain('size-24');
  });

  it('maps size to the matching Button height on prev/next', () => {
    const { rerender } = render(
      <Pagination count={50} pageSize={10} size='medium'>
        <PaginationPrevious />
      </Pagination>,
    );
    expect(screen.getByRole('button', { name: /previous/i }).className).toContain('h-32');

    rerender(
      <Pagination count={50} pageSize={10} size='small'>
        <PaginationPrevious />
      </Pagination>,
    );
    expect(screen.getByRole('button', { name: /previous/i }).className).toContain('h-24');
  });
});

describe('PaginationItem', () => {
  it('renders a page button and marks the active page with aria-current', () => {
    render(
      <Pagination count={50} pageSize={10} page={2} size='small'>
        <ul>
          <PaginationItem value={1}>1</PaginationItem>
          <PaginationItem value={2}>2</PaginationItem>
        </ul>
      </Pagination>,
    );
    const active = screen.getByRole('button', { name: 'page 2' });
    expect(active).toHaveAttribute('aria-current', 'page');
    expect(active).toHaveAttribute('data-slot', 'pagination-item');
    expect(active.className).toContain('size-24'); // small
    expect(screen.getByRole('button', { name: 'page 1' })).not.toHaveAttribute('aria-current');
  });

  it('forwards data-analytics-id to the real button', () => {
    render(
      <Pagination count={50} pageSize={10}>
        <ul>
          <PaginationItem value={3} data-analytics-id='PAGE_3'>
            3
          </PaginationItem>
        </ul>
      </Pagination>,
    );
    expect(screen.getByRole('button', { name: 'page 3' })).toHaveAttribute(
      'data-analytics-id',
      'PAGE_3',
    );
  });

  it('navigates to the clicked page', async () => {
    const onPageChange = rs.fn();
    render(
      <Pagination count={50} pageSize={10} defaultPage={1} onPageChange={onPageChange}>
        <ul>
          <PaginationItem value={1}>1</PaginationItem>
          <PaginationItem value={3}>3</PaginationItem>
        </ul>
      </Pagination>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'page 3' }));
    expect(onPageChange).toHaveBeenCalledWith(expect.objectContaining({ page: 3 }));
  });

  it('merges a consumer className', () => {
    render(
      <Pagination count={50} pageSize={10}>
        <ul>
          <PaginationItem value={1} className='custom-item'>
            1
          </PaginationItem>
        </ul>
      </Pagination>,
    );
    const button = screen.getByRole('button', { name: 'page 1' });
    expect(button.className).toContain('custom-item');
    expect(button.className).toContain('rounded-8');
  });

  it('O6 (not copied): a consumer data-testid wins over the cascade', () => {
    render(
      <Pagination count={50} data-testid='pg'>
        <ul>
          <PaginationItem value={1} data-testid='first-page'>
            1
          </PaginationItem>
          <PaginationItem value={2}>2</PaginationItem>
        </ul>
        <PaginationNext data-testid='forward' />
      </Pagination>,
    );
    expect(screen.getByRole('button', { name: 'page 1' })).toHaveAttribute(
      'data-testid',
      'first-page',
    );
    expect(screen.getByRole('button', { name: 'page 2' })).toHaveAttribute(
      'data-testid',
      'pg--item',
    );
    expect(screen.getByRole('button', { name: /next/i })).toHaveAttribute('data-testid', 'forward');
  });

  it('gives the onPageChange details the page size and the reason', async () => {
    const onPageChange = rs.fn();
    render(
      <Pagination count={50} defaultPageSize={5} onPageChange={onPageChange}>
        <PaginationList />
      </Pagination>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'page 3' }));
    expect(onPageChange).toHaveBeenCalledTimes(1);
    expect(onPageChange).toHaveBeenCalledWith({ page: 3, pageSize: 5, reason: 'item-press' });
  });
});

describe('PaginationEllipsis', () => {
  it('renders a non-interactive, aria-hidden indicator', () => {
    render(
      <Pagination count={500} pageSize={10} data-testid='pg'>
        <ul>
          <PaginationEllipsis index={0} />
        </ul>
      </Pagination>,
    );
    const el = screen.getByTestId('pg--ellipsis');
    expect(el).toHaveAttribute('aria-hidden', 'true');
    expect(el.tagName).toBe('DIV');
    // not exposed as an interactive element
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('takes index without forwarding it to the DOM', () => {
    render(
      <Pagination count={500} data-testid='pg'>
        <PaginationEllipsis index={4} />
      </Pagination>,
    );
    expect(screen.getByTestId('pg--ellipsis')).not.toHaveAttribute('index');
  });
});

describe('PaginationList', () => {
  it('auto-renders boundary pages, sibling pages and a single ellipsis', () => {
    render(
      <Pagination
        count={200}
        pageSize={10}
        page={1}
        siblingCount={1}
        boundaryCount={1}
        data-testid='pg'
      >
        <PaginationList />
      </Pagination>,
    );
    // 20 total pages: [1] 2 3 4 5 … 20
    const list = screen.getByRole('list');
    expect(list).toHaveAttribute('data-slot', 'pagination-list');
    expect(list).toHaveAttribute('data-testid', 'pg--list');
    expect(screen.getByRole('button', { name: 'page 1' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: 'page 2' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'last page, page 20' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'page 10' })).toBeNull();
    // exactly one ellipsis between sibling group and the trailing boundary
    expect(within(list).getAllByTestId('pg--ellipsis')).toHaveLength(1);
  });

  it('wraps every page entry in its own <li>', () => {
    render(
      <Pagination count={200} pageSize={10} page={1} data-testid='pg'>
        <PaginationList />
      </Pagination>,
    );
    const list = screen.getByRole('list');
    const items = within(list).getAllByRole('listitem');
    // one <li> per rendered page button + one per ellipsis
    const buttons = within(list).getAllByRole('button');
    const ellipses = within(list).getAllByTestId('pg--ellipsis');
    expect(items).toHaveLength(buttons.length + ellipses.length);
  });

  it('renders two ellipses when the active page is in the middle', () => {
    render(
      <Pagination
        count={500}
        pageSize={10}
        page={25}
        siblingCount={1}
        boundaryCount={1}
        data-testid='pg'
      >
        <PaginationList />
      </Pagination>,
    );
    const list = screen.getByRole('list');
    expect(within(list).getAllByTestId('pg--ellipsis')).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'page 25' })).toHaveAttribute('aria-current', 'page');
  });

  it('uses the render-prop override to render custom page entries', () => {
    render(
      <Pagination count={200} pageSize={10} page={1} data-testid='pg'>
        <PaginationList>
          {(pageItem, index) =>
            pageItem.type === 'ellipsis' ? (
              <span data-testid={`custom-ellipsis-${index}`}>gap</span>
            ) : (
              <span data-testid={`custom-page-${pageItem.value}`}>{pageItem.value}</span>
            )
          }
        </PaginationList>
      </Pagination>,
    );
    // custom render is used...
    expect(screen.getByTestId('custom-page-1')).toBeInTheDocument();
    expect(screen.getByTestId('custom-ellipsis-5')).toHaveTextContent('gap');
    // ...and the default PaginationItem buttons are NOT rendered
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByTestId('pg--item')).toBeNull();
  });

  it('keeps focus on a clicked page while the range reorders (keyed li)', async () => {
    render(
      <Pagination count={120} defaultPage={2} data-testid='pg'>
        <PaginationList />
      </Pagination>,
    );
    const five = screen.getByRole('button', { name: 'page 5' });
    await userEvent.click(five);
    expect(within(screen.getByRole('list')).getAllByRole('listitem')).toHaveLength(7);
    expect(screen.getByRole('button', { name: 'page 5' })).toBe(five);
    expect(five).toHaveFocus();
  });
});

describe('Pagination prev/next', () => {
  it('renders default labels and arrow icons', () => {
    render(
      <Pagination count={30} pageSize={10} page={2}>
        <PaginationPrevious />
        <PaginationNext />
      </Pagination>,
    );
    const prev = screen.getByRole('button', { name: /previous/i });
    const next = screen.getByRole('button', { name: /next/i });
    expect(prev).toHaveTextContent('Previous');
    expect(next).toHaveTextContent('Next');
    expect(prev.querySelector('svg')).not.toBeNull();
    expect(next.querySelector('svg')).not.toBeNull();
    expect(prev).toHaveAttribute('data-slot', 'pagination-previous');
    expect(next).toHaveAttribute('data-slot', 'pagination-next');
  });

  it('renders a custom label via children', () => {
    render(
      <Pagination count={30} pageSize={10} page={2}>
        <PaginationPrevious>Go back</PaginationPrevious>
      </Pagination>,
    );
    // O2 (copied): the step keeps its "previous page" aria-label, so assert on the visible text
    expect(screen.getByText('Go back')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'previous page' })).toHaveTextContent('Go back');
  });

  it('a consumer aria-label on a step wins, as with Ark asChild', () => {
    render(
      <Pagination count={30} page={2}>
        <PaginationPrevious aria-label='Go back'>Go back</PaginationPrevious>
      </Pagination>,
    );
    expect(screen.getByRole('button', { name: 'Go back' })).toHaveAttribute(
      'data-slot',
      'pagination-previous',
    );
  });

  it('disables Previous on the first page and Next on the last', () => {
    const { rerender } = render(
      <Pagination count={30} pageSize={10} page={1}>
        <PaginationPrevious />
        <PaginationNext />
      </Pagination>,
    );
    expect(screen.getByRole('button', { name: /previous/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /next/i })).toBeEnabled();

    rerender(
      <Pagination count={30} pageSize={10} page={3}>
        <PaginationPrevious />
        <PaginationNext />
      </Pagination>,
    );
    expect(screen.getByRole('button', { name: /next/i })).toBeDisabled();
  });

  it('a bound step gets native disabled and data-disabled only, as Ark', () => {
    render(
      <Pagination count={30} page={1}>
        <PaginationPrevious />
      </Pagination>,
    );
    const prev = screen.getByRole('button', { name: /previous/i });
    expect(prev).toHaveAttribute('disabled');
    expect(prev).toHaveAttribute('data-disabled', '');
    expect(prev).toHaveAttribute('type', 'button');
    expect(prev).not.toHaveAttribute('aria-disabled');
  });

  it('calls onPageChange when Next is clicked', async () => {
    const onPageChange = rs.fn();
    render(
      <Pagination count={30} pageSize={10} defaultPage={1} onPageChange={onPageChange}>
        <PaginationPrevious />
        <PaginationNext />
      </Pagination>,
    );
    await userEvent.click(screen.getByRole('button', { name: /next/i }));
    expect(onPageChange).toHaveBeenCalledWith(expect.objectContaining({ page: 2 }));
  });

  it('calls onPageChange with the previous page when Previous is clicked', async () => {
    const onPageChange = rs.fn();
    render(
      <Pagination count={30} pageSize={10} defaultPage={2} onPageChange={onPageChange}>
        <PaginationPrevious />
        <PaginationNext />
      </Pagination>,
    );
    await userEvent.click(screen.getByRole('button', { name: /previous/i }));
    expect(onPageChange).toHaveBeenCalledWith(expect.objectContaining({ page: 1 }));
  });

  it('forwards data-analytics-id to the real buttons', () => {
    render(
      <Pagination count={30} pageSize={10} page={2}>
        <PaginationPrevious data-analytics-id='PREV' />
        <PaginationNext data-analytics-id='NEXT' />
      </Pagination>,
    );
    expect(screen.getByRole('button', { name: /previous/i })).toHaveAttribute(
      'data-analytics-id',
      'PREV',
    );
    expect(screen.getByRole('button', { name: /next/i })).toHaveAttribute(
      'data-analytics-id',
      'NEXT',
    );
  });

  // jsdom keeps focus on a node that turns disabled; the browser drops it to the body (O3), which
  // the probe checks. Here: Enter steps onto the last page and Next turns natively disabled.
  it('O3 (copied): Enter on Next onto the last page leaves Next natively disabled', async () => {
    render(
      <Pagination count={30} defaultPage={2}>
        <PaginationNext />
      </Pagination>,
    );
    const next = screen.getByRole('button', { name: /next/i });
    next.focus();
    await userEvent.keyboard('{Enter}');
    expect(next).toBeDisabled();
    expect(next).not.toHaveAttribute('aria-disabled');
  });
});

describe('Pagination uncontrolled navigation', () => {
  it('updates the active page on its own when no controlled page prop is given', async () => {
    render(
      <Pagination count={50} pageSize={10} defaultPage={1}>
        <PaginationList />
        <PaginationNext />
      </Pagination>,
    );
    expect(screen.getByRole('button', { name: 'page 1' })).toHaveAttribute('aria-current', 'page');
    await userEvent.click(screen.getByRole('button', { name: /next/i }));
    expect(screen.getByRole('button', { name: 'page 2' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: 'page 1' })).not.toHaveAttribute('aria-current');
  });
});

describe('Pagination full composition', () => {
  it('renders prev + list + next together and navigates on page click', async () => {
    const onPageChange = rs.fn();
    render(
      <Pagination count={120} pageSize={10} defaultPage={2} onPageChange={onPageChange}>
        <PaginationPrevious />
        <PaginationList />
        <PaginationNext />
      </Pagination>,
    );
    expect(screen.getByRole('button', { name: /previous/i })).toBeInTheDocument();
    expect(screen.getByRole('list')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /next/i })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'page 3' }));
    expect(onPageChange).toHaveBeenCalledWith(expect.objectContaining({ page: 3 }));
  });
});

describe('PaginationPageSize', () => {
  it('renders the label and the current page size, and changes it', async () => {
    const onPageSizeChange = rs.fn();
    render(
      <Pagination count={200} defaultPageSize={25} onPageSizeChange={onPageSizeChange}>
        <PaginationPageSize options={[10, 25, 50]} data-testid='pg-page-size' />
      </Pagination>,
    );
    expect(screen.getByText('Rows per page')).toBeInTheDocument();
    // the label is exposed as the combobox accessible name
    const trigger = screen.getByRole('combobox', { name: /rows per page/i });
    expect(trigger).toHaveTextContent('25');

    await userEvent.click(trigger);
    await userEvent.click(await screen.findByRole('option', { name: '50' }));
    expect(onPageSizeChange).toHaveBeenCalledWith(expect.objectContaining({ pageSize: 50 }));
  });

  it('renders a custom label', () => {
    render(
      <Pagination count={200} defaultPageSize={25}>
        <PaginationPageSize options={[10, 25]} label='Per page' />
      </Pagination>,
    );
    expect(screen.getByText('Per page')).toBeInTheDocument();
    expect(screen.queryByText('Rows per page')).toBeNull();
  });

  it('renders every provided option in the dropdown', async () => {
    render(
      <Pagination count={200} defaultPageSize={25}>
        <PaginationPageSize options={[10, 25, 50]} />
      </Pagination>,
    );
    await userEvent.click(screen.getByRole('combobox', { name: /rows per page/i }));
    expect(await screen.findByRole('option', { name: '10' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: '25' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: '50' })).toBeInTheDocument();
  });

  it('takes the --page-size cascade without its own data-testid', () => {
    render(
      <Pagination count={200} data-testid='pg'>
        <PaginationPageSize options={[10, 25]} />
      </Pagination>,
    );
    expect(screen.getByTestId('pg--page-size')).toBeInTheDocument();
  });
});

// The DS Playground, controlled page and page size, as the e2e drives it.
function Controlled({
  onPageChange,
  initialPage = 1,
}: {
  onPageChange?: (details: PaginationPageChangeDetails) => void;
  initialPage?: number;
}) {
  const [page, setPage] = useState(initialPage);
  const [pageSize, setPageSize] = useState(10);
  const handlePageChange = (details: PaginationPageChangeDetails) => {
    onPageChange?.(details);
    setPage(details.page);
  };
  const handlePageSizeChange = (details: PaginationPageSizeChangeDetails) =>
    setPageSize(details.pageSize);
  return (
    <Pagination
      count={120}
      page={page}
      pageSize={pageSize}
      onPageChange={handlePageChange}
      onPageSizeChange={handlePageSizeChange}
      data-testid='pg'
    >
      <PaginationPageSize options={[10, 25, 50]} />
      <PaginationPrevious />
      <PaginationList />
      <PaginationNext />
    </Pagination>
  );
}

const shown = () =>
  within(screen.getByRole('list'))
    .getAllByRole('button')
    .map(el => (el.getAttribute('aria-current') ? `[${el.textContent}]` : el.textContent))
    .join(' ');

describe('Pagination.e2e.ts scenarios (as unit tests)', () => {
  it('Playground: Next makes page 2 current', async () => {
    render(<Controlled />);
    await userEvent.click(screen.getByRole('button', { name: /next/i }));
    expect(screen.getByRole('button', { name: /page 2/i })).toHaveAttribute('aria-current', 'page');
  });

  it('Playground: Previous is disabled on the first page', () => {
    render(<Controlled />);
    expect(screen.getByRole('button', { name: /previous/i })).toBeDisabled();
  });

  it('Playground: picking 50 rows per page shows 50 in the trigger', async () => {
    render(<Controlled />);
    const trigger = screen.getByRole('combobox', { name: /rows per page/i });
    await userEvent.click(trigger);
    await userEvent.click(await screen.findByRole('option', { name: '50' }));
    expect(trigger).toHaveTextContent(/50/);
  });

  it('Full: the navigation landmark is named "Search results"', () => {
    render(
      <Pagination count={120} defaultPage={2} align='center' aria-label='Search results'>
        <PaginationList />
      </Pagination>,
    );
    expect(screen.getByRole('navigation', { name: 'Search results' })).toBeInTheDocument();
  });
});

describe('Review Focus 1: the page size reset, end to end', () => {
  it('page 12, then 50 rows per page: one onPageChange to page 1, the list reads [1] 2 3', async () => {
    const onPageChange = rs.fn();
    render(<Controlled initialPage={12} onPageChange={onPageChange} />);
    expect(onPageChange).not.toHaveBeenCalled(); // never on mount
    expect(shown()).toBe('1 8 9 10 11 [12]'); // 1 … 8 9 10 11 [12]: the ellipsis is no button

    await userEvent.click(screen.getByRole('combobox', { name: /rows per page/i }));
    await userEvent.click(await screen.findByRole('option', { name: '50' }));

    expect(onPageChange).toHaveBeenCalledTimes(1);
    expect(onPageChange).toHaveBeenCalledWith({
      page: 1,
      pageSize: 50,
      reason: 'page-size-reset',
    });
    expect(shown()).toBe('[1] 2 3');
  });
});

// The DS stories' markup at a given page (Full, Sizes), on both sides.
const full = (
  Root: typeof Pagination | typeof DsPagination,
  Prev: typeof PaginationPrevious | typeof DsPaginationPrevious,
  List: typeof PaginationList | typeof DsPaginationList,
  Next: typeof PaginationNext | typeof DsPaginationNext,
  page: number,
  size: PaginationSize = 'medium',
) => (
  <Root
    count={120}
    pageSize={10}
    defaultPage={page}
    size={size}
    align='center'
    aria-label='Search results'
    data-testid='pg'
  >
    <Prev />
    <List />
    <Next />
  </Root>
);
const lab = (page: number, size?: PaginationSize) =>
  full(Pagination, PaginationPrevious, PaginationList, PaginationNext, page, size);
const ds = (page: number, size?: PaginationSize) =>
  full(DsPagination, DsPaginationPrevious, DsPaginationList, DsPaginationNext, page, size);

describe('Look parity with components/Pagination', () => {
  it('Full (page 2): every slot has the DS classes and state attributes', async () => {
    expect(await lookParity(lab(2), ds(2), { labOnlyAttrs: {} })).toBe('');
  });

  it('Sizes (page 2, medium and small)', async () => {
    const sizes = (make: typeof lab) => (
      <VStack gap={24}>
        {make(2, 'medium')}
        {make(2, 'small')}
      </VStack>
    );
    expect(await lookParity(sizes(lab), sizes(ds), { labOnlyAttrs: {} })).toBe('');
  });

  it('Full at page 1 (Previous disabled)', async () => {
    expect(await lookParity(lab(1), ds(1), { labOnlyAttrs: {} })).toBe('');
  });

  it('Full at the last page (Next disabled)', async () => {
    expect(await lookParity(lab(12), ds(12), { labOnlyAttrs: {} })).toBe('');
  });
});

describe('Public API parity with components/Pagination', () => {
  it('has a lab story for every DS story', () => {
    expect(Object.keys(LabStories).sort()).toEqual(Object.keys(DsStories).sort());
  });

  it('exports the DS value names', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
  });

  it('keeps the DS props, callback shapes and types (R115)', () => {
    type Drops = 'onPageChange' | 'onPageSizeChange' | 'type' | 'getPageUrl';
    type Pins = [
      Equals<
        Pick<PaginationProps, Exclude<keyof DsPaginationProps, Drops>>,
        Omit<DsPaginationProps, Drops>
      >,
      // R118 (O1): type='link' and getPageUrl are gone.
      Equals<Extract<keyof PaginationProps, 'type' | 'getPageUrl'>, never>,
      Equals<
        PaginationProps['onPageChange'],
        ((details: PaginationPageChangeDetails) => void) | undefined
      >,
      Equals<
        PaginationProps['onPageSizeChange'],
        ((details: PaginationPageSizeChangeDetails) => void) | undefined
      >,
      Equals<
        PaginationPageChangeDetails,
        DsPaginationPageChangeDetails & { reason: PaginationReason }
      >,
      Equals<
        PaginationPageSizeChangeDetails,
        DsPaginationPageSizeChangeDetails & { reason: PaginationReason }
      >,
      // Added on purpose (R120, O7): the nav's props.
      Equals<PaginationProps['id'], string | undefined>,
      Equals<PaginationProps['role'], AriaRole | undefined>,
      Equals<PaginationProps['title'], string | undefined>,
      Equals<PaginationProps['ref'], Ref<HTMLElement> | undefined>,
      Equals<PaginationItemProps, DsPaginationItemProps>,
      Equals<PaginationListProps, DsPaginationListProps>,
      Equals<PaginationEllipsisProps, DsPaginationEllipsisProps>,
      Equals<PaginationEllipsisProps['index'], number>,
      Equals<PaginationPreviousProps, DsPaginationPreviousProps>,
      Equals<PaginationNextProps, DsPaginationNextProps>,
      Equals<PaginationPageSizeProps, DsPaginationPageSizeProps>,
      Equals<PaginationAlign, DsIndex.PaginationAlign>,
      Equals<PaginationPage, DsIndex.PaginationPage>,
      Equals<PaginationSize, DsIndex.PaginationSize>,
    ];
    const pins: Pins = [
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
    ];
    expect(pins.every(Boolean)).toBe(true);

    // Every DS prop set is a lab prop set, and a handler typed with the DS details compiles.
    const dsProps: Omit<DsPaginationProps, Drops> = { count: 1 };
    const labProps: PaginationProps = dsProps;
    const onPageChange = (details: DsPaginationPageChangeDetails) => details.page;
    const onPageSizeChange = (details: DsPaginationPageSizeChangeDetails) => details.pageSize;
    render(
      <Pagination {...labProps} onPageChange={onPageChange} onPageSizeChange={onPageSizeChange} />,
    );
    expect(screen.getByRole('navigation')).toBeInTheDocument();
  });
});
