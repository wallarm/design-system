import { type ComponentProps, StrictMode, useState } from 'react';
import { describe, expect, it, rs } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Ellipsis, Item, List, Next, Previous, Root, usePaginationState } from './Pagination';

type FixtureProps = ComponentProps<typeof Root> & {
  previousProps?: ComponentProps<typeof Previous>;
  nextProps?: ComponentProps<typeof Next>;
};

// The DS markup: nav > previous, ul > li > (item | ellipsis), next. The `li` is plain markup.
function Fixture({ previousProps, nextProps, ...props }: FixtureProps) {
  return (
    <Root data-testid='pg' aria-label='Pagination' {...props}>
      <Previous {...previousProps}>Previous</Previous>
      <List>
        {(entry, index) => (
          <li
            key={entry.type === 'page' ? `page-${entry.value}` : `ellipsis-${index}`}
            data-testid='pg-li'
          >
            {entry.type === 'page' ? (
              <Item value={entry.value}>{entry.value}</Item>
            ) : (
              <Ellipsis>…</Ellipsis>
            )}
          </li>
        )}
      </List>
      <Next {...nextProps}>Next</Next>
      <SizeButtons />
    </Root>
  );
}

// The native event of the last 'press 25' / 'press 50' click.
let pressed: Event | undefined;

function SizeButtons() {
  const api = usePaginationState((_state, api) => api);
  return (
    <>
      <button type='button' onClick={() => api?.setPageSize(50)}>
        size 50
      </button>
      <button
        type='button'
        onClick={event => {
          pressed = event.nativeEvent;
          api?.setPageSize(25, 'item-press', event.nativeEvent);
        }}
      >
        press 25
      </button>
      <button
        type='button'
        onClick={event => {
          pressed = event.nativeEvent;
          api?.setPageSize(50, 'item-press', event.nativeEvent);
        }}
      >
        press 50
      </button>
      <button type='button' onClick={() => api?.setPage(12)}>
        go 12
      </button>
    </>
  );
}

const items = () => screen.queryAllByTestId('pg--item');
const item = (page: number) => {
  const found = items().find(el => el.textContent === String(page));
  if (!found) throw new Error(`no item ${page}`);
  return found;
};
const previous = () => screen.getByTestId('pg--previous');
const next = () => screen.getByTestId('pg--next');
const current = () =>
  items()
    .filter(el => el.getAttribute('aria-current') === 'page')
    .map(el => el.textContent);
const labels = () => items().map(el => el.textContent);

describe('Pagination primitive', () => {
  it('total=0: no items, and both steps are disabled', () => {
    render(<Fixture total={0} />);
    expect(items()).toHaveLength(0);
    expect(previous()).toBeDisabled();
    expect(previous()).toHaveAttribute('data-disabled', '');
    expect(next()).toBeDisabled();
    expect(next()).toHaveAttribute('data-disabled', '');
  });

  it('gives items and steps the Zag attributes', () => {
    render(<Fixture total={120} />);
    expect(labels()).toEqual(['1', '2', '3', '4', '5', '12']);
    const first = item(1);
    expect(first).toHaveAttribute('type', 'button');
    expect(first).toHaveAttribute('data-index', '1');
    expect(first).toHaveAttribute('aria-current', 'page');
    expect(first).toHaveAttribute('data-selected', '');
    expect(first).toHaveAttribute('aria-label', 'page 1');
    expect(item(2)).not.toHaveAttribute('aria-current');
    expect(item(2)).not.toHaveAttribute('data-selected');
    expect(item(2)).toHaveAttribute('aria-label', 'page 2');
    expect(item(12)).toHaveAttribute('aria-label', 'last page, page 12');
    expect(previous()).toHaveAttribute('type', 'button');
    expect(previous()).toHaveAttribute('aria-label', 'previous page');
    expect(next()).toHaveAttribute('type', 'button');
    expect(next()).toHaveAttribute('aria-label', 'next page');
    expect(previous()).toBeDisabled();
    expect(next()).not.toBeDisabled();
    expect(next()).not.toHaveAttribute('data-disabled');
  });

  it('one page is "page 1", not the last-page label', () => {
    render(<Fixture total={5} />);
    expect(item(1)).toHaveAttribute('aria-label', 'page 1');
  });

  it('pressing a page changes to it, with the page size; the current page does nothing', async () => {
    const onPageChange = rs.fn();
    render(<Fixture total={120} onPageChange={onPageChange} />);
    await userEvent.click(item(3));
    expect(onPageChange).toHaveBeenCalledTimes(1);
    expect(onPageChange.mock.calls[0]?.[0]).toBe(3);
    expect(onPageChange.mock.calls[0]?.[1]).toMatchObject({ reason: 'item-press', pageSize: 10 });
    expect(current()).toEqual(['3']);
    await userEvent.click(item(3));
    expect(onPageChange).toHaveBeenCalledTimes(1);
  });

  it('steps move one page; Next on the last page does nothing', async () => {
    const onPageChange = rs.fn();
    render(<Fixture total={120} defaultPage={11} onPageChange={onPageChange} />);
    await userEvent.click(next());
    expect(onPageChange).toHaveBeenLastCalledWith(
      12,
      expect.objectContaining({ reason: 'next-press' }),
    );
    expect(next()).toBeDisabled();
    act(() => next().click());
    expect(onPageChange).toHaveBeenCalledTimes(1);
    await userEvent.click(previous());
    expect(onPageChange).toHaveBeenLastCalledWith(
      11,
      expect.objectContaining({ reason: 'previous-press' }),
    );
  });

  it('a controlled page out of range is shown raw; steps are guarded and clamped', async () => {
    const onPageChange = rs.fn();
    const { rerender } = render(<Fixture total={120} page={99} onPageChange={onPageChange} />);
    expect(current()).toEqual([]);
    expect(previous()).not.toBeDisabled();
    expect(next()).toBeDisabled();
    await userEvent.click(previous());
    expect(onPageChange).toHaveBeenCalledTimes(1);
    expect(onPageChange.mock.calls[0]?.[0]).toBe(12);

    onPageChange.mockClear();
    rerender(<Fixture total={120} page={0} onPageChange={onPageChange} />);
    expect(previous()).not.toBeDisabled();
    expect(previous()).not.toHaveAttribute('data-disabled');
    await userEvent.click(previous());
    expect(onPageChange).not.toHaveBeenCalled();
  });

  it('Next from a controlled page below 1 is clamped to page 1', async () => {
    const onPageChange = rs.fn();
    render(<Fixture total={120} page={-1} onPageChange={onPageChange} />);
    await userEvent.click(next());
    expect(onPageChange).toHaveBeenCalledTimes(1);
    expect(onPageChange).toHaveBeenCalledWith(1, expect.objectContaining({ reason: 'next-press' }));
  });

  it('a controlled page stays put until the parent updates it', async () => {
    const onPageChange = rs.fn();
    const { rerender } = render(<Fixture total={120} page={1} onPageChange={onPageChange} />);
    await userEvent.click(item(3));
    expect(onPageChange).toHaveBeenCalledWith(3, expect.anything());
    expect(current()).toEqual(['1']);
    rerender(<Fixture total={120} page={3} onPageChange={onPageChange} />);
    expect(current()).toEqual(['3']);
  });

  it('setPage outside [1, pageCount] does nothing', () => {
    const onPageChange = rs.fn();
    render(<Fixture total={20} onPageChange={onPageChange} />);
    act(() => screen.getByRole('button', { name: 'go 12' }).click());
    expect(onPageChange).not.toHaveBeenCalled();
    expect(current()).toEqual(['1']);
  });

  describe('setPageSize passes the reason and event (step 9b)', () => {
    it('setPageSize(25, item-press, event) hands both to onPageSizeChange', async () => {
      const onPageSizeChange = rs.fn();
      render(<Fixture total={120} onPageSizeChange={onPageSizeChange} />);
      await userEvent.click(screen.getByRole('button', { name: 'press 25' }));
      expect(pressed).toBeInstanceOf(Event);
      expect(onPageSizeChange).toHaveBeenCalledTimes(1);
      expect(onPageSizeChange).toHaveBeenCalledWith(
        25,
        expect.objectContaining({ reason: 'item-press', event: pressed }),
      );
    });

    it('setPageSize(25) defaults to imperative with no event', async () => {
      const onPageSizeChange = rs.fn();
      render(<Fixture total={120} onPageSizeChange={onPageSizeChange} />);
      await userEvent.click(screen.getByRole('button', { name: 'size 50' }));
      expect(onPageSizeChange.mock.calls[0]?.[1]).toMatchObject({ reason: 'imperative' });
      expect(onPageSizeChange.mock.calls[0]?.[1].event).toBeUndefined();
    });

    it('page 12, item-press size 50: one page-size-reset to 1 after the commit (Review Focus 5)', async () => {
      const onPageChange = rs.fn();
      const onPageSizeChange = rs.fn();
      render(
        <Fixture
          total={120}
          defaultPage={12}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
        />,
      );
      await userEvent.click(screen.getByRole('button', { name: 'press 50' }));
      expect(onPageSizeChange).toHaveBeenCalledWith(
        50,
        expect.objectContaining({ reason: 'item-press', event: pressed }),
      );
      expect(onPageChange).toHaveBeenCalledTimes(1);
      expect(onPageChange).toHaveBeenCalledWith(
        1,
        expect.objectContaining({ reason: 'page-size-reset', pageSize: 50 }),
      );
      expect(current()).toEqual(['1']);
    });

    it('a consumer cancel() on the reset leaves page 12', async () => {
      const onPageChange = rs.fn((_page: number, details: { cancel(): void }) => details.cancel());
      render(<Fixture total={120} defaultPage={12} onPageChange={onPageChange} />);
      await userEvent.click(screen.getByRole('button', { name: 'press 50' }));
      expect(onPageChange).toHaveBeenCalledTimes(1);
      expect(onPageChange.mock.calls[0]?.[1]).toMatchObject({ reason: 'page-size-reset' });
      // Page 12 of 3 is out of range, so no item is current: the page did not move.
      expect(current()).toEqual([]);
    });
  });

  describe('the page size reset (Review Focus 1)', () => {
    it('uncontrolled: page 12 then size 50 resets to page 1 once, after the commit', async () => {
      const shownItems: number[] = [];
      const onPageChange = rs.fn((_page: number, _details: object) =>
        shownItems.push(items().length),
      );
      const onPageSizeChange = rs.fn();
      render(
        <Fixture
          total={120}
          defaultPage={12}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
        />,
      );
      await userEvent.click(screen.getByRole('button', { name: 'size 50' }));
      expect(onPageSizeChange).toHaveBeenCalledTimes(1);
      expect(onPageSizeChange.mock.calls[0]?.[0]).toBe(50);
      expect(onPageChange).toHaveBeenCalledTimes(1);
      expect(onPageChange.mock.calls[0]?.[0]).toBe(1);
      expect(onPageChange.mock.calls[0]?.[1]).toMatchObject({
        reason: 'page-size-reset',
        pageSize: 50,
      });
      // The 3-page range was already on screen when the reset ran.
      expect(shownItems).toEqual([3]);
      expect(current()).toEqual(['1']);
    });

    it('controlled page and page size (the DS Playground): one reset, after the commit', async () => {
      const onPageChange = rs.fn();
      const shownItems: number[] = [];
      function Playground() {
        const [page, setPage] = useState(12);
        const [pageSize, setPageSize] = useState(10);
        const handlePageChange = (value: number, details: { reason: string; pageSize: number }) => {
          shownItems.push(items().length);
          onPageChange(value, details);
          setPage(value);
        };
        return (
          <Fixture
            total={120}
            page={page}
            pageSize={pageSize}
            onPageChange={handlePageChange}
            onPageSizeChange={setPageSize}
          />
        );
      }
      render(
        <StrictMode>
          <Playground />
        </StrictMode>,
      );
      await userEvent.click(screen.getByRole('button', { name: 'size 50' }));
      expect(onPageChange).toHaveBeenCalledTimes(1);
      expect(onPageChange).toHaveBeenCalledWith(
        1,
        expect.objectContaining({ reason: 'page-size-reset', pageSize: 50 }),
      );
      expect(shownItems).toEqual([3]);
      expect(current()).toEqual(['1']);
    });

    it('never on mount with an out-of-range page, and never on a total change', () => {
      const onPageChange = rs.fn();
      const { unmount } = render(
        <StrictMode>
          <Fixture total={120} defaultPage={50} onPageChange={onPageChange} />
        </StrictMode>,
      );
      unmount();
      const view = render(
        <StrictMode>
          <Fixture total={120} page={12} onPageChange={onPageChange} />
        </StrictMode>,
      );
      view.rerender(
        <StrictMode>
          <Fixture total={20} page={12} onPageChange={onPageChange} />
        </StrictMode>,
      );
      expect(current()).toEqual([]);
      expect(onPageChange).not.toHaveBeenCalled();
    });

    it('a page size change with the page still in range does nothing', async () => {
      const onPageChange = rs.fn();
      render(<Fixture total={120} defaultPage={2} onPageChange={onPageChange} />);
      await userEvent.click(screen.getByRole('button', { name: 'size 50' }));
      expect(onPageChange).not.toHaveBeenCalled();
      expect(current()).toEqual(['2']);
    });
  });

  it('markup: no role attributes, the ellipsis is aria-hidden, the DS data-slots', () => {
    render(<Fixture total={120} />);
    const root = screen.getByTestId('pg');
    const list = screen.getByTestId('pg--list');
    expect(root.tagName).toBe('NAV');
    expect(list.tagName).toBe('UL');
    expect(root).not.toHaveAttribute('role');
    expect(list).not.toHaveAttribute('role');
    expect(root).toHaveAttribute('data-slot', 'pagination');
    expect(list).toHaveAttribute('data-slot', 'pagination-list');
    expect(item(1)).toHaveAttribute('data-slot', 'pagination-item');
    expect(previous()).toHaveAttribute('data-slot', 'pagination-previous');
    expect(next()).toHaveAttribute('data-slot', 'pagination-next');
    const ellipsis = screen.getByTestId('pg--ellipsis');
    expect(ellipsis.tagName).toBe('DIV');
    expect(ellipsis).toHaveAttribute('aria-hidden', 'true');
    expect(ellipsis).toHaveAttribute('data-slot', 'pagination-ellipsis');
    for (const li of screen.getAllByTestId('pg-li')) {
      expect(li).not.toHaveAttribute('data-slot');
      expect(li).not.toHaveAttribute('role');
    }
  });

  it('a consumer disabled wins off the bound; a child disabled={false} does not at the bound', () => {
    render(
      <Root data-testid='pg' total={120} defaultPage={5}>
        <Previous asChild>
          <button type='button'>Previous</button>
        </Previous>
        <Next disabled>Next</Next>
      </Root>,
    );
    expect(next()).toBeDisabled();
    const { unmount } = render(
      <Root data-testid='pg2' total={120}>
        <Previous asChild>
          <button type='button' disabled={false}>
            Previous
          </button>
        </Previous>
      </Root>,
    );
    expect(screen.getByTestId('pg2--previous')).toBeDisabled();
    unmount();
  });
});
