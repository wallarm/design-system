// Ported from components/Pagination/Pagination.test.tsx (all 27 scenarios, none dropped: none
// asserts Zag internals) and the interaction and a11y scenarios of Pagination.e2e.ts (:66-93), as
// jsdom tests. The rest pins the lab API (the step 9b `pagination-api` changes, type parity with the
// DS for every unchanged key), look parity with the DS Full and Sizes fixtures, the oracle quirks
// the lab does not copy (O6, O7), the consumer veto and the page size reset end to end.
import { type AriaRole, createRef, type HTMLAttributes, type Ref, useState } from 'react';

import { describe, expect, it, rs } from '@rstest/core';
import { act, render, renderHook, screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import type { ChangeDetails } from '@wallarm-org/behaviors';
import { PaginationFirst, PaginationLast } from '@wallarm-org/behaviors/react';

import type * as DsIndex from '../../../components/Pagination';
import {
  Pagination as DsPagination,
  type PaginationItemProps as DsPaginationItemProps,
  PaginationList as DsPaginationList,
  type PaginationListProps as DsPaginationListProps,
  PaginationNext as DsPaginationNext,
  type PaginationNextProps as DsPaginationNextProps,
  type PaginationPageSizeProps as DsPaginationPageSizeProps,
  PaginationPrevious as DsPaginationPrevious,
  type PaginationPreviousProps as DsPaginationPreviousProps,
  type PaginationProps as DsPaginationProps,
} from '../../../components/Pagination';
import * as DsStories from '../../../components/Pagination/Pagination.stories';
import { VStack } from '../../../components/Stack';
import { lookParity } from '../../testing/lookParity';
import type { Equals, HasKey } from '../../testing/typeEquals';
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
  type PaginationPageChangeReason,
  PaginationPageSize,
  type PaginationPageSizeChangeDetails,
  type PaginationPageSizeChangeReason,
  type PaginationPageSizeProps,
  PaginationPrevious,
  type PaginationPreviousProps,
  type PaginationProps,
  type PaginationSize,
  useClientPagination,
} from './index';
import * as LabStories from './Pagination.stories';

describe('Pagination root', () => {
  it('renders a nav landmark with aria-label, data-slot and align class', () => {
    render(
      <Pagination total={50} pageSize={10} align='center' aria-label='Results' data-testid='pg'>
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
      <Pagination total={50} pageSize={10} data-testid='pg'>
        <span>child</span>
      </Pagination>,
    );
    const nav = screen.getByTestId('pg');
    expect(nav).toBe(screen.getByRole('navigation', { name: 'Pagination' }));
    expect(nav.className).toContain('justify-start');
  });

  it('aligns right when align="right"', () => {
    render(
      <Pagination total={50} pageSize={10} align='right' data-testid='pg'>
        <span>child</span>
      </Pagination>,
    );
    expect(screen.getByTestId('pg').className).toContain('justify-end');
  });

  it('merges a consumer className with the variant classes', () => {
    render(
      <Pagination total={50} pageSize={10} className='custom-class' data-testid='pg'>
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
      <Pagination ref={ref} total={50} pageSize={10}>
        <span>child</span>
      </Pagination>,
    );
    expect(ref.current?.tagName).toBe('NAV');
  });

  it('O7 (not copied): id and data-* on the root land on the nav as given', () => {
    render(
      <Pagination total={50} id='results-pager' data-analytics-id='PAGER' data-testid='pg'>
        <span>child</span>
      </Pagination>,
    );
    const nav = screen.getByTestId('pg');
    expect(nav).toHaveAttribute('id', 'results-pager');
    expect(nav).toHaveAttribute('data-analytics-id', 'PAGER');
  });

  it('emits no Zag markup and no role attribute', () => {
    render(
      <Pagination total={120} defaultPage={2} data-testid='pg'>
        <PaginationPrevious />
        <PaginationList />
        <PaginationNext />
      </Pagination>,
    );
    const nav = screen.getByTestId('pg');
    for (const el of [nav, ...nav.querySelectorAll('*')]) {
      for (const attr of ['data-scope', 'data-part', 'dir', 'style', 'role']) {
        expect(el.hasAttribute(attr)).toBe(false);
      }
    }
    // Each li is the kernel's item part: its data-slot and test id, nothing else.
    for (const li of nav.querySelectorAll('li')) {
      expect([...li.attributes].map(attr => attr.name).sort()).toEqual([
        'data-slot',
        'data-testid',
      ]);
      expect(li.getAttribute('data-slot')).toBe('pagination-list-item');
      expect(li.getAttribute('data-testid')).toBe('pg--list-item');
    }
  });
});

describe('Pagination size context', () => {
  it('propagates the default medium size to items and ellipsis', () => {
    render(
      <Pagination total={500} pageSize={10} page={1} data-testid='pg'>
        <ul>
          <PaginationItem value={1}>1</PaginationItem>
          <PaginationEllipsis />
        </ul>
      </Pagination>,
    );
    expect(screen.getByRole('button', { name: 'page 1' }).className).toContain('size-32');
    expect(screen.getByTestId('pg--ellipsis').className).toContain('size-32');
  });

  it('propagates the small size to items and ellipsis', () => {
    render(
      <Pagination total={500} pageSize={10} page={1} size='small' data-testid='pg'>
        <ul>
          <PaginationItem value={1}>1</PaginationItem>
          <PaginationEllipsis />
        </ul>
      </Pagination>,
    );
    expect(screen.getByRole('button', { name: 'page 1' }).className).toContain('size-24');
    expect(screen.getByTestId('pg--ellipsis').className).toContain('size-24');
  });

  it('maps size to the matching Button height on prev/next', () => {
    const { rerender } = render(
      <Pagination total={50} pageSize={10} size='medium'>
        <PaginationPrevious />
      </Pagination>,
    );
    expect(screen.getByRole('button', { name: /previous/i }).className).toContain('h-32');

    rerender(
      <Pagination total={50} pageSize={10} size='small'>
        <PaginationPrevious />
      </Pagination>,
    );
    expect(screen.getByRole('button', { name: /previous/i }).className).toContain('h-24');
  });
});

describe('PaginationItem', () => {
  it('renders a page button and marks the active page with aria-current', () => {
    render(
      <Pagination total={50} pageSize={10} page={2} size='small'>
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
      <Pagination total={50} pageSize={10}>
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
      <Pagination total={50} pageSize={10} defaultPage={1} onPageChange={onPageChange}>
        <ul>
          <PaginationItem value={1}>1</PaginationItem>
          <PaginationItem value={3}>3</PaginationItem>
        </ul>
      </Pagination>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'page 3' }));
    expect(onPageChange).toHaveBeenCalledWith(3, expect.objectContaining({ reason: 'item-press' }));
  });

  it('merges a consumer className', () => {
    render(
      <Pagination total={50} pageSize={10}>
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
      <Pagination total={50} data-testid='pg'>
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

  it('calls onPageChange(page, details) with the page size, reason, event and veto', async () => {
    const onPageChange = rs.fn();
    render(
      <Pagination total={50} defaultPageSize={5} onPageChange={onPageChange}>
        <PaginationList />
      </Pagination>,
    );
    expect(onPageChange).not.toHaveBeenCalled(); // never on mount
    await userEvent.click(screen.getByRole('button', { name: 'page 3' }));
    expect(onPageChange).toHaveBeenCalledTimes(1);
    expect(onPageChange).toHaveBeenCalledWith(
      3,
      expect.objectContaining({
        pageSize: 5,
        reason: 'item-press',
        event: expect.any(Event),
        cancel: expect.any(Function),
        canceled: false,
      }),
    );
  });

  it('Review Focus 1: a consumer cancel() keeps an uncontrolled page and aria-current', async () => {
    const veto = (_page: number, details: PaginationPageChangeDetails) => details.cancel();
    const onPageChange = rs.fn(veto);
    render(
      <Pagination total={50} defaultPage={2} onPageChange={onPageChange}>
        <PaginationPrevious />
        <PaginationList />
        <PaginationNext />
      </Pagination>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'page 4' }));
    await userEvent.click(screen.getByRole('button', { name: /next/i }));
    await userEvent.click(screen.getByRole('button', { name: /previous/i }));
    expect(onPageChange).toHaveBeenCalledTimes(3);
    expect(onPageChange.mock.calls.map(([, details]) => details.canceled)).toEqual([
      true,
      true,
      true,
    ]);
    expect(screen.getByRole('button', { name: 'page 2' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: 'page 4' })).not.toHaveAttribute('aria-current');
  });
});

describe('PaginationEllipsis', () => {
  it('renders a non-interactive, aria-hidden indicator', () => {
    render(
      <Pagination total={500} pageSize={10} data-testid='pg'>
        <ul>
          <PaginationEllipsis />
        </ul>
      </Pagination>,
    );
    const el = screen.getByTestId('pg--ellipsis');
    expect(el).toHaveAttribute('aria-hidden', 'true');
    expect(el.tagName).toBe('DIV');
    // not exposed as an interactive element
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('renders no index attribute, and index is no longer a prop (pagination-api #6)', () => {
    // The DS's required, ignored `index` is gone.
    const removed: HasKey<PaginationEllipsisProps, 'index'> = false;
    expect(removed).toBe(false);
    render(
      <Pagination total={500} data-testid='pg'>
        <PaginationEllipsis data-analytics-id='GAP' />
      </Pagination>,
    );
    const el = screen.getByTestId('pg--ellipsis');
    expect(el).not.toHaveAttribute('index');
    expect(el).toHaveAttribute('data-analytics-id', 'GAP');
  });
});

describe('PaginationList', () => {
  it('auto-renders boundary pages, sibling pages and a single ellipsis', () => {
    render(
      <Pagination
        total={200}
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
      <Pagination total={200} pageSize={10} page={1} data-testid='pg'>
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
        total={500}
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
      <Pagination total={200} pageSize={10} page={1} data-testid='pg'>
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

  it('forwards data-analytics-id, aria-* and ref to the ul', () => {
    const ref = createRef<HTMLUListElement>();
    render(
      <Pagination total={50} data-testid='pg'>
        <PaginationList ref={ref} data-analytics-id='PAGES' aria-describedby='hint' />
      </Pagination>,
    );
    const list = screen.getByTestId('pg--list');
    expect(list.tagName).toBe('UL');
    expect(list).toHaveAttribute('data-analytics-id', 'PAGES');
    expect(list).toHaveAttribute('aria-describedby', 'hint');
    expect(ref.current).toBe(list);
  });

  it('keeps focus on a clicked page while the range reorders (keyed li)', async () => {
    render(
      <Pagination total={120} defaultPage={2} data-testid='pg'>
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
      <Pagination total={30} pageSize={10} page={2}>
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
      <Pagination total={30} pageSize={10} page={2}>
        <PaginationPrevious>Go back</PaginationPrevious>
      </Pagination>,
    );
    // O2 (copied): the step keeps its "previous page" aria-label, so assert on the visible text
    expect(screen.getByText('Go back')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'previous page' })).toHaveTextContent('Go back');
  });

  it('a consumer aria-label on a step wins, as with Ark asChild', () => {
    render(
      <Pagination total={30} page={2}>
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
      <Pagination total={30} pageSize={10} page={1}>
        <PaginationPrevious />
        <PaginationNext />
      </Pagination>,
    );
    expect(screen.getByRole('button', { name: /previous/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /next/i })).toBeEnabled();

    rerender(
      <Pagination total={30} pageSize={10} page={3}>
        <PaginationPrevious />
        <PaginationNext />
      </Pagination>,
    );
    expect(screen.getByRole('button', { name: /next/i })).toBeDisabled();
  });

  it('a bound step gets native disabled and data-disabled only, as Ark', () => {
    render(
      <Pagination total={30} page={1}>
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
      <Pagination total={30} pageSize={10} defaultPage={1} onPageChange={onPageChange}>
        <PaginationPrevious />
        <PaginationNext />
      </Pagination>,
    );
    await userEvent.click(screen.getByRole('button', { name: /next/i }));
    expect(onPageChange).toHaveBeenCalledWith(
      2,
      expect.objectContaining({ pageSize: 10, reason: 'next-press', event: expect.any(Event) }),
    );
  });

  it('calls onPageChange with the previous page when Previous is clicked', async () => {
    const onPageChange = rs.fn();
    render(
      <Pagination total={30} pageSize={10} defaultPage={2} onPageChange={onPageChange}>
        <PaginationPrevious />
        <PaginationNext />
      </Pagination>,
    );
    await userEvent.click(screen.getByRole('button', { name: /previous/i }));
    expect(onPageChange).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ pageSize: 10, reason: 'previous-press', event: expect.any(Event) }),
    );
  });

  it('forwards data-analytics-id to the real buttons', () => {
    render(
      <Pagination total={30} pageSize={10} page={2}>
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
      <Pagination total={30} defaultPage={2}>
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
      <Pagination total={50} pageSize={10} defaultPage={1}>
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
      <Pagination total={120} pageSize={10} defaultPage={2} onPageChange={onPageChange}>
        <PaginationPrevious />
        <PaginationList />
        <PaginationNext />
      </Pagination>,
    );
    expect(screen.getByRole('button', { name: /previous/i })).toBeInTheDocument();
    expect(screen.getByRole('list')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /next/i })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'page 3' }));
    expect(onPageChange).toHaveBeenCalledWith(3, expect.objectContaining({ reason: 'item-press' }));
  });
});

describe('PaginationPageSize', () => {
  it('renders the label and the current page size, and changes it', async () => {
    const onPageSizeChange = rs.fn();
    render(
      <Pagination total={200} defaultPageSize={25} onPageSizeChange={onPageSizeChange}>
        <PaginationPageSize options={[10, 25, 50]} data-testid='pg-page-size' />
      </Pagination>,
    );
    expect(screen.getByText('Rows per page')).toBeInTheDocument();
    // the label is exposed as the combobox accessible name
    const trigger = screen.getByRole('combobox', { name: /rows per page/i });
    expect(trigger).toHaveTextContent('25');

    await userEvent.click(trigger);
    await userEvent.click(await screen.findByRole('option', { name: '50' }));
    expect(onPageSizeChange).toHaveBeenCalledTimes(1);
    expect(onPageSizeChange).toHaveBeenCalledWith(
      50,
      expect.objectContaining({
        reason: 'item-press',
        event: expect.any(Event),
        cancel: expect.any(Function),
      }),
    );
  });

  it('forwards rest props and ref to the combobox, className to the wrapper', () => {
    const ref = createRef<HTMLButtonElement>();
    render(
      <Pagination total={200} data-testid='pg'>
        <PaginationPageSize
          ref={ref}
          options={[10, 25]}
          className='custom-size'
          data-analytics-id='PAGE_SIZE'
          aria-describedby='hint'
        />
      </Pagination>,
    );
    const combobox = screen.getByRole('combobox', { name: /rows per page/i });
    expect(combobox).toHaveAttribute('data-analytics-id', 'PAGE_SIZE');
    expect(combobox).toHaveAttribute('aria-describedby', 'hint');
    expect(ref.current).toBe(combobox);
    expect(combobox.className).not.toContain('custom-size');
    // The label's parent is the wrapper div.
    expect(screen.getByText('Rows per page').parentElement?.className).toContain('custom-size');
    expect(screen.getByTestId('pg--page-size')).toBeInTheDocument();
  });

  it('a consumer aria-label on the combobox wins over the label', () => {
    render(
      <Pagination total={200}>
        <PaginationPageSize options={[10, 25]} aria-label='Items per page' />
      </Pagination>,
    );
    expect(screen.getByRole('combobox', { name: 'Items per page' })).toBeInTheDocument();
  });

  it('renders a custom label', () => {
    render(
      <Pagination total={200} defaultPageSize={25}>
        <PaginationPageSize options={[10, 25]} label='Per page' />
      </Pagination>,
    );
    expect(screen.getByText('Per page')).toBeInTheDocument();
    expect(screen.queryByText('Rows per page')).toBeNull();
  });

  it('renders every provided option in the dropdown', async () => {
    render(
      <Pagination total={200} defaultPageSize={25}>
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
      <Pagination total={200} data-testid='pg'>
        <PaginationPageSize options={[10, 25]} />
      </Pagination>,
    );
    expect(screen.getByTestId('pg--page-size')).toBeInTheDocument();
  });
});

// The DS Playground, controlled page and page size, as the e2e drives it.
function Controlled({
  onPageChange,
  onPageSizeChange,
  initialPage = 1,
}: {
  onPageChange?: (page: number, details: PaginationPageChangeDetails) => void;
  onPageSizeChange?: (pageSize: number, details: PaginationPageSizeChangeDetails) => void;
  initialPage?: number;
}) {
  const [page, setPage] = useState(initialPage);
  const [pageSize, setPageSize] = useState(10);
  const handlePageChange = (nextPage: number, details: PaginationPageChangeDetails) => {
    onPageChange?.(nextPage, details);
    setPage(nextPage);
  };
  const handlePageSizeChange = (nextSize: number, details: PaginationPageSizeChangeDetails) => {
    onPageSizeChange?.(nextSize, details);
    setPageSize(nextSize);
  };
  return (
    <Pagination
      total={120}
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
      <Pagination total={120} defaultPage={2} align='center' aria-label='Search results'>
        <PaginationList />
      </Pagination>,
    );
    expect(screen.getByRole('navigation', { name: 'Search results' })).toBeInTheDocument();
  });
});

describe('Review Focus 5: the page size reset, end to end', () => {
  it('page 12, then 50 rows per page: onPageSizeChange, then one page-size-reset to page 1', async () => {
    const onPageChange = rs.fn();
    const onPageSizeChange = rs.fn();
    render(
      <Controlled
        initialPage={12}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />,
    );
    expect(onPageChange).not.toHaveBeenCalled(); // never on mount
    expect(onPageSizeChange).not.toHaveBeenCalled();
    expect(shown()).toBe('1 8 9 10 11 [12]'); // 1 … 8 9 10 11 [12]: the ellipsis is no button

    await userEvent.click(screen.getByRole('combobox', { name: /rows per page/i }));
    await userEvent.click(await screen.findByRole('option', { name: '50' }));

    expect(onPageSizeChange).toHaveBeenCalledTimes(1);
    expect(onPageSizeChange).toHaveBeenCalledWith(
      50,
      expect.objectContaining({ reason: 'item-press', event: expect.any(Event) }),
    );
    expect(onPageChange).toHaveBeenCalledTimes(1);
    expect(onPageChange).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ pageSize: 50, reason: 'page-size-reset' }),
    );
    expect(shown()).toBe('[1] 2 3');
  });

  // O5 no longer copied: the kernel reads a page past the end as the last (UI SDK), where the DS
  // (Zag) marks no page current.
  it('a consumer cancel() on the reset leaves page 12, which reads as the last (O5)', async () => {
    const vetoReset = (_page: number, details: PaginationPageChangeDetails) => {
      if (details.reason === 'page-size-reset') details.cancel();
    };
    const onPageChange = rs.fn(vetoReset);
    render(
      <Pagination total={120} defaultPage={12} onPageChange={onPageChange}>
        <PaginationPageSize options={[10, 25, 50]} />
        <PaginationPrevious />
        <PaginationList />
        <PaginationNext />
      </Pagination>,
    );
    await userEvent.click(screen.getByRole('combobox', { name: /rows per page/i }));
    await userEvent.click(await screen.findByRole('option', { name: '50' }));

    expect(onPageChange).toHaveBeenCalledTimes(1);
    expect(onPageChange.mock.calls[0]?.[1]).toMatchObject({
      reason: 'page-size-reset',
      canceled: true,
    });
    // Page 12 of 3 reads as page 3: Previous enabled (page 1 would read [1] and disable it).
    expect(shown()).toBe('1 2 [3]');
    expect(screen.getByRole('button', { name: /previous/i })).toBeEnabled();
  });
});

// The DS stories' markup at a given page (Full, Sizes), on both sides.
const shared = { pageSize: 10, align: 'center', 'aria-label': 'Search results' } as const;
const lab = (page: number, size: PaginationSize = 'medium') => (
  <Pagination total={120} defaultPage={page} size={size} {...shared} data-testid='pg'>
    <PaginationPrevious />
    <PaginationList />
    <PaginationNext />
  </Pagination>
);
const ds = (page: number, size: PaginationSize = 'medium') => (
  <DsPagination count={120} defaultPage={page} size={size} {...shared} data-testid='pg'>
    <DsPaginationPrevious />
    <DsPaginationList />
    <DsPaginationNext />
  </DsPagination>
);

// Lab only: the li is the kernel's item part; the DS renders a bare li.
const LAB_ONLY_SLOTS = ['pagination-list-item'];

describe('Look parity with components/Pagination', () => {
  it('Full (page 2): every slot has the DS classes and state attributes', async () => {
    expect(await lookParity(lab(2), ds(2), { labOnlyAttrs: {}, ignoreSlots: LAB_ONLY_SLOTS })).toBe(
      '',
    );
  });

  it('Sizes (page 2, medium and small)', async () => {
    const sizes = (make: typeof lab) => (
      <VStack gap={24}>
        {make(2, 'medium')}
        {make(2, 'small')}
      </VStack>
    );
    expect(
      await lookParity(sizes(lab), sizes(ds), { labOnlyAttrs: {}, ignoreSlots: LAB_ONLY_SLOTS }),
    ).toBe('');
  });

  it('Full at page 1 (Previous disabled)', async () => {
    expect(await lookParity(lab(1), ds(1), { labOnlyAttrs: {}, ignoreSlots: LAB_ONLY_SLOTS })).toBe(
      '',
    );
  });

  it('Full at the last page (Next disabled)', async () => {
    expect(
      await lookParity(lab(12), ds(12), { labOnlyAttrs: {}, ignoreSlots: LAB_ONLY_SLOTS }),
    ).toBe('');
  });
});

// The compile-time list of every exported type is the `./index` import at the top of this file.
describe('Public API (pagination-api)', () => {
  it('has a lab story for every DS story', () => {
    expect(Object.keys(LabStories).sort()).toEqual(Object.keys(DsStories).sort());
  });

  it('exports exactly these value names (no usePaginationSizeContext)', () => {
    expect(Object.keys(LabIndex).sort()).toEqual([
      'Pagination',
      'PaginationEllipsis',
      'PaginationItem',
      'PaginationList',
      'PaginationNext',
      'PaginationPageSize',
      'PaginationPrevious',
      'useClientPagination',
    ]);
  });

  it('pins the changed props, the callbacks and the reason unions', () => {
    type Drops = 'count' | 'onPageChange' | 'onPageSizeChange' | 'type' | 'getPageUrl';
    type PageSizeExtra = Exclude<keyof PaginationPageSizeProps, keyof DsPaginationPageSizeProps>;
    type ListExtra = Exclude<keyof PaginationListProps, keyof DsPaginationListProps>;
    type Pins = [
      // Unchanged keys keep the DS types.
      Equals<
        Pick<PaginationProps, Exclude<keyof DsPaginationProps, Drops>>,
        Omit<DsPaginationProps, Drops>
      >,
      // #1 count → total; #5 (R118, O1) type and getPageUrl are gone.
      Equals<PaginationProps['total'], number | undefined>,
      Equals<Extract<keyof PaginationProps, 'count' | 'type' | 'getPageUrl'>, never>,
      // #2–#4 (value, details) callbacks, keyed details and reason types.
      Equals<
        Parameters<NonNullable<PaginationProps['onPageChange']>>,
        [number, PaginationPageChangeDetails]
      >,
      Equals<
        Parameters<NonNullable<PaginationProps['onPageSizeChange']>>,
        [number, PaginationPageSizeChangeDetails]
      >,
      Equals<
        PaginationPageChangeReason,
        | 'item-press'
        | 'previous-press'
        | 'next-press'
        | 'first-press'
        | 'last-press'
        | 'page-size-reset'
        | 'imperative'
      >,
      Equals<PaginationPageSizeChangeReason, 'item-press' | 'imperative'>,
      Equals<
        PaginationPageChangeDetails,
        ChangeDetails<PaginationPageChangeReason> & { pageSize: number }
      >,
      Equals<PaginationPageSizeChangeDetails, ChangeDetails<PaginationPageSizeChangeReason>>,
      // Added on purpose (R120, O7): the nav's props.
      Equals<PaginationProps['id'], string | undefined>,
      Equals<PaginationProps['role'], AriaRole | undefined>,
      Equals<PaginationProps['title'], string | undefined>,
      Equals<PaginationProps['ref'], Ref<HTMLElement> | undefined>,
      // Parts: unchanged ones keep the DS types; List and PageSize gain rest props (additive).
      Equals<PaginationItemProps, DsPaginationItemProps>,
      Equals<PaginationPreviousProps, DsPaginationPreviousProps>,
      Equals<PaginationNextProps, DsPaginationNextProps>,
      Equals<Pick<PaginationListProps, keyof DsPaginationListProps>, DsPaginationListProps>,
      Equals<ListExtra, Exclude<keyof HTMLAttributes<HTMLUListElement>, 'children' | 'className'>>,
      Equals<
        Pick<PaginationPageSizeProps, keyof DsPaginationPageSizeProps>,
        DsPaginationPageSizeProps
      >,
      Equals<PaginationPageSizeProps['ref'], Ref<HTMLButtonElement> | undefined>,
      Equals<
        Extract<PageSizeExtra, 'children' | 'color' | 'value' | 'defaultValue' | 'onChange'>,
        never
      >,
      Equals<
        Extract<PageSizeExtra, 'onClick' | 'disabled' | 'aria-describedby'>,
        'onClick' | 'disabled' | 'aria-describedby'
      >,
      // #6 index is gone.
      Equals<Extract<keyof PaginationEllipsisProps, 'index'>, never>,
      Equals<PaginationEllipsisProps['ref'], Ref<HTMLDivElement> | undefined>,
      Equals<Exclude<keyof PaginationEllipsisProps, 'ref'>, keyof HTMLAttributes<HTMLDivElement>>,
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
  });
});

describe('useClientPagination (lab-owned)', () => {
  const data = Array.from({ length: 45 }, (_, i) => i + 1);
  const details = {
    reason: 'item-press',
    source: 'mouse',
    cancel: () => undefined,
    canceled: false,
  } as const;

  it('returns total, the first page and its slice', () => {
    const { result } = renderHook(() => useClientPagination(data));
    expect(result.current.total).toBe(45);
    expect(result.current.page).toBe(1);
    expect(result.current.pageSize).toBe(10);
    expect(result.current.pageData).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(result.current).not.toHaveProperty('count');
  });

  it('onPageChange(3, details) slices page 3', () => {
    const { result } = renderHook(() => useClientPagination(data));
    act(() => result.current.onPageChange(3, { ...details, pageSize: 10 }));
    expect(result.current.page).toBe(3);
    expect(result.current.pageData).toEqual([21, 22, 23, 24, 25, 26, 27, 28, 29, 30]);
  });

  it('onPageSizeChange resets to page 1', () => {
    const { result } = renderHook(() => useClientPagination(data, 5));
    act(() => result.current.onPageChange(4, { ...details, pageSize: 5 }));
    act(() => result.current.onPageSizeChange(20, details));
    expect(result.current.page).toBe(1);
    expect(result.current.pageSize).toBe(20);
    expect(result.current.pageData).toHaveLength(20);
  });

  it('a shrinking data set clamps the page', () => {
    const { result, rerender } = renderHook(({ rows }) => useClientPagination(rows), {
      initialProps: { rows: data },
    });
    act(() => result.current.onPageChange(5, { ...details, pageSize: 10 }));
    expect(result.current.pageData).toEqual([41, 42, 43, 44, 45]);
    rerender({ rows: data.slice(0, 12) });
    expect(result.current.page).toBe(2);
    expect(result.current.pageData).toEqual([11, 12]);
  });

  it('spreads into <Pagination> and drives it', async () => {
    const { result } = renderHook(() => useClientPagination(data));
    const { pageData: _pageData, ...pagination } = result.current;
    render(
      <Pagination {...pagination} data-testid='pg'>
        <PaginationList />
      </Pagination>,
    );
    expect(screen.getByRole('button', { name: 'last page, page 5' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'page 2' }));
    expect(result.current.page).toBe(2);
  });
});

describe('composed behaviors steps', () => {
  it('a composed PaginationFirst / PaginationLast reaches onPageChange with its reason', async () => {
    const onPageChange = rs.fn<(page: number, details: PaginationPageChangeDetails) => void>();
    render(
      <Pagination total={50} pageSize={10} defaultPage={3} onPageChange={onPageChange}>
        <PaginationFirst>First</PaginationFirst>
        <PaginationLast>Last</PaginationLast>
      </Pagination>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'First' }));
    await userEvent.click(screen.getByRole('button', { name: 'Last' }));
    expect(onPageChange.mock.calls.map(([page, details]) => [page, details.reason])).toEqual([
      [1, 'first-press'],
      [5, 'last-press'],
    ]);
  });
});
