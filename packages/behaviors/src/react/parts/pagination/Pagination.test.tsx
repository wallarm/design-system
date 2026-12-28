// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
import { type ComponentProps, type MouseEvent, StrictMode, useState } from 'react';

import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { pagination } from '../../../primitives/pagination/paginationPrimitive';
import { checkComponent } from '../../../testing/checkComponent';
import {
  Ellipsis,
  First,
  Item,
  Last,
  Link,
  List,
  Next,
  Previous,
  Root,
  usePaginationState,
} from './Pagination';

afterEach(cleanup);

type FixtureProps = ComponentProps<typeof Root> & { sizes?: boolean };

// The UI SDK composition: nav > ul > li > (step | link | ellipsis). Item is the li.
function Fixture({ sizes = true, ...props }: FixtureProps) {
  return (
    <Root data-testid='pg' aria-label='Pagination' {...props}>
      <List>
        {({ items }) => (
          <>
            <Item>
              <First>First</First>
            </Item>
            <Item>
              <Previous>Previous</Previous>
            </Item>
            {items.map(item => (
              <Item key={item}>
                {typeof item === 'number' ? <Link page={item} /> : <Ellipsis />}
              </Item>
            ))}
            <Item>
              <Next>Next</Next>
            </Item>
            <Item>
              <Last>Last</Last>
            </Item>
          </>
        )}
      </List>
      {sizes && <SizeButtons />}
    </Root>
  );
}

// The native event of the last 'press 50' click.
let pressed: Event | undefined;

function SizeButtons() {
  const api = usePaginationState((_state, api) => api);
  const press50 = (event: MouseEvent) => {
    pressed = event.nativeEvent;
    api?.setPageSize(50, { reason: 'item-press', event: event.nativeEvent });
  };
  return (
    <>
      <button type='button' onClick={() => api?.setPageSize(50)}>
        size 50
      </button>
      <button type='button' onClick={press50}>
        press 50
      </button>
    </>
  );
}

const links = () => screen.queryAllByTestId('pg--link');
const link = (page: number) => {
  const found = links().find(el => el.textContent === String(page));
  if (!found) throw new Error(`no link ${page}`);
  return found;
};
const step = (name: 'first' | 'previous' | 'next' | 'last') => screen.getByTestId(`pg--${name}`);
const current = () =>
  links()
    .filter(el => el.getAttribute('aria-current') === 'page')
    .map(el => el.textContent);
const shown = () => [...screen.getByTestId('pg--list').children].map(li => li.textContent);

describe('pagination primitive (api)', () => {
  const create = (options: Parameters<typeof pagination.create>[0]) =>
    pagination.create(options, 'p');

  it('starts on page 1, or the default page', () => {
    expect(create({ pageCount: 5 }).api.getPage()).toBe(1);
    expect(create({ pageCount: 5, defaultPage: 3 }).api.getPage()).toBe(3);
  });

  it('pageCount comes from total and pageSize, at least 1', () => {
    expect(create({ total: 95, pageSize: 20 }).api.getPageCount()).toBe(5);
    expect(create({ total: 95 }).api.getPageCount()).toBe(10);
    expect(create({ total: 0 }).api.getPageCount()).toBe(1);
    expect(create({}).api.getPageCount()).toBe(1);
  });

  it('next, previous, first and last stop at the ends', () => {
    const onPageChange = rs.fn();
    const { api } = create({ pageCount: 3, onPageChange });
    expect(api.previous()).toBe(false);
    expect(api.next()).toBe(true);
    expect(api.last()).toBe(true);
    expect(api.next()).toBe(false);
    expect(api.getPage()).toBe(3);
    expect(api.first()).toBe(true);
    expect(onPageChange.mock.calls.map(([page, details]) => [page, details.reason])).toEqual([
      [2, 'imperative'],
      [3, 'imperative'],
      [1, 'imperative'],
    ]);
  });

  it('setPage clamps, and does nothing for the current page', () => {
    const onPageChange = rs.fn();
    const { api } = create({ pageCount: 4, onPageChange });
    expect(api.setPage(9)).toBe(true);
    expect(api.getPage()).toBe(4);
    expect(api.setPage(4)).toBe(false);
    expect(onPageChange).toHaveBeenCalledTimes(1);
  });

  it('a canceled change keeps the page', () => {
    const { api } = create({ pageCount: 4, onPageChange: (_, details) => details.cancel() });
    expect(api.next()).toBe(false);
    expect(api.getPage()).toBe(1);
  });

  it('a controlled page waits for the owner', () => {
    const instance = create({ pageCount: 4, page: 2, onPageChange: rs.fn() });
    instance.api.next({ reason: 'next-press' });
    expect(instance.api.getPage()).toBe(2);
    instance.setOptions({ pageCount: 4, page: 3 });
    expect(instance.api.getPage()).toBe(3);
  });

  it('a controlled page past a shrinking count shows the last page', () => {
    const instance = create({ pageCount: 10, page: 9 });
    instance.setOptions({ pageCount: 4, page: 9 });
    expect(instance.api.getPage()).toBe(4);
    expect(instance.api.items()).toEqual([1, 2, 3, 4]);
  });

  it('the range is the same array until it changes', () => {
    const { api } = create({ pageCount: 20, defaultPage: 10 });
    const first = api.items();
    expect(api.items()).toBe(first);
    api.next();
    expect(api.items()).not.toBe(first);
  });

  it('a disabled pagination still pages through its api', () => {
    const { api } = create({ pageCount: 5, defaultPage: 2, disabled: true });
    expect(api.next()).toBe(true);
    expect(api.getPage()).toBe(3);
  });

  it('an api step in the same task as a step link press goes from the new page', () => {
    const { api } = create({ pageCount: 5, getHref: page => `?page=${page}` });
    const anchor = document.createElement('a');
    anchor.href = '?page=2';
    api.press('next', { page: 2 }, undefined, anchor);
    expect(api.getPage()).toBe(2);
    expect(api.next()).toBe(true);
    expect(api.getPage()).toBe(3);
  });
});

describe('Pagination parts', () => {
  it('renders the range in items: links show their page, the ellipsis "…" hidden', () => {
    render(<Fixture pageCount={10} defaultPage={5} />);
    expect(shown()).toEqual([
      'First',
      'Previous',
      '1',
      '…',
      '4',
      '5',
      '6',
      '…',
      '10',
      'Next',
      'Last',
    ]);
    const ellipsis = screen.getAllByTestId('pg--ellipsis')[0];
    expect(ellipsis?.tagName).toBe('SPAN');
    expect(ellipsis).toHaveAttribute('aria-hidden', 'true');
    expect(current()).toEqual(['5']);
    expect(link(5)).toHaveAttribute('data-current', '');
    expect(link(4)).not.toHaveAttribute('aria-current');
  });

  it('markup: nav > ul > li, the UI SDK data-slots, no roles', () => {
    render(<Fixture pageCount={3} />);
    const root = screen.getByTestId('pg');
    expect(root.tagName).toBe('NAV');
    expect(root).toHaveAttribute('data-slot', 'pagination');
    const list = screen.getByTestId('pg--list');
    expect(list.tagName).toBe('UL');
    expect(list).toHaveAttribute('data-slot', 'pagination-list');
    for (const li of list.children) {
      expect(li.tagName).toBe('LI');
      expect(li).toHaveAttribute('data-slot', 'pagination-item');
    }
    expect(link(1)).toHaveAttribute('data-slot', 'pagination-link');
    expect(link(1)).toHaveAttribute('type', 'button');
    for (const name of ['first', 'previous', 'next', 'last'] as const) {
      expect(step(name)).toHaveAttribute('data-slot', `pagination-${name}`);
    }
    for (const el of [root, ...root.querySelectorAll('*')]) expect(el).not.toHaveAttribute('role');
  });

  it('pressing a page changes to it, with the page size; the current page does nothing', async () => {
    const onPageChange = rs.fn();
    render(<Fixture total={120} onPageChange={onPageChange} />);
    await userEvent.click(link(3));
    expect(onPageChange).toHaveBeenCalledTimes(1);
    expect(onPageChange.mock.calls[0]?.[0]).toBe(3);
    expect(onPageChange.mock.calls[0]?.[1]).toMatchObject({ reason: 'item-press', pageSize: 10 });
    expect(current()).toEqual(['3']);
    await userEvent.click(link(3));
    expect(onPageChange).toHaveBeenCalledTimes(1);
  });

  it('each step reports its reason', async () => {
    const onPageChange = rs.fn();
    render(<Fixture pageCount={5} defaultPage={3} onPageChange={onPageChange} />);
    for (const name of ['next', 'previous', 'last', 'first'] as const) {
      await userEvent.click(step(name));
    }
    expect(onPageChange.mock.calls.map(([page, details]) => [page, details.reason])).toEqual([
      [4, 'next-press'],
      [3, 'previous-press'],
      [5, 'last-press'],
      [1, 'first-press'],
    ]);
  });

  it('a step at its end is aria-disabled, stays focusable and does nothing', async () => {
    const onPageChange = rs.fn();
    render(<Fixture pageCount={5} onPageChange={onPageChange} />);
    for (const name of ['first', 'previous'] as const) {
      expect(step(name)).toHaveAttribute('aria-disabled', 'true');
      expect(step(name)).toHaveAttribute('data-disabled', '');
      expect(step(name)).not.toBeDisabled();
    }
    expect(step('next')).not.toHaveAttribute('aria-disabled');
    expect(step('next')).not.toHaveAttribute('data-disabled');
    await userEvent.click(step('previous'));
    expect(step('previous')).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(onPageChange).not.toHaveBeenCalled();
  });

  it('a controlled page stays put until the parent updates it', async () => {
    const onPageChange = rs.fn();
    const { rerender } = render(<Fixture total={120} page={1} onPageChange={onPageChange} />);
    await userEvent.click(link(3));
    expect(onPageChange).toHaveBeenCalledWith(3, expect.anything());
    expect(current()).toEqual(['1']);
    rerender(<Fixture total={120} page={3} onPageChange={onPageChange} />);
    expect(current()).toEqual(['3']);
  });

  it('a disabled root disables every page and step, and marks itself', async () => {
    const onPageChange = rs.fn();
    render(<Fixture pageCount={5} defaultPage={2} disabled onPageChange={onPageChange} />);
    expect(screen.getByTestId('pg')).toHaveAttribute('data-disabled', '');
    for (const el of [link(3), step('next'), step('previous')]) {
      expect(el).toHaveAttribute('aria-disabled', 'true');
      await userEvent.click(el);
    }
    expect(onPageChange).not.toHaveBeenCalled();
    expect(current()).toEqual(['2']);
  });

  it('keeps focus on a clicked page while the range moves (items keyed by value)', async () => {
    render(<Fixture pageCount={12} defaultPage={2} />);
    const five = link(5);
    await userEvent.click(five);
    expect(link(5)).toBe(five);
    expect(five).toHaveFocus();
  });
});

describe('Pagination links (getHref)', () => {
  const getHref = (page: number) => `#page-${page}`;
  // jsdom doesn't navigate; a click's default is what a browser would do.
  const click = (el: HTMLElement, init: MouseEventInit = {}) => {
    const event = new MouseEvent('click', { bubbles: true, cancelable: true, ...init });
    act(() => {
      el.dispatchEvent(event);
    });
    return event;
  };

  it('pages and steps are anchors; a step at its end has no href, a link role and tabindex -1', () => {
    render(<Fixture pageCount={5} getHref={getHref} />);
    expect(link(3).tagName).toBe('A');
    expect(link(3)).toHaveAttribute('href', '#page-3');
    expect(link(3)).not.toHaveAttribute('type');
    expect(step('next')).toHaveAttribute('href', '#page-2');
    expect(step('last')).toHaveAttribute('href', '#page-5');
    const previous = step('previous');
    expect(previous).not.toHaveAttribute('href');
    expect(previous).toHaveAttribute('role', 'link');
    expect(previous).toHaveAttribute('tabindex', '-1');
    expect(previous).toHaveAttribute('aria-disabled', 'true');
    expect(click(previous).defaultPrevented).toBe(true);
  });

  it('a click changes the page and follows the link; a modified or middle click leaves the page', () => {
    const onPageChange = rs.fn();
    render(<Fixture pageCount={5} getHref={getHref} onPageChange={onPageChange} />);
    expect(click(link(3), { ctrlKey: true }).defaultPrevented).toBe(false);
    expect(click(link(3), { metaKey: true }).defaultPrevented).toBe(false);
    fireEvent(link(3), new MouseEvent('click', { bubbles: true, button: 1 }));
    expect(onPageChange).not.toHaveBeenCalled();
    expect(click(link(3)).defaultPrevented).toBe(false);
    expect(onPageChange).toHaveBeenCalledWith(3, expect.objectContaining({ reason: 'item-press' }));
    expect(current()).toEqual(['3']);
  });

  it('a canceled change stops the link (and a router link through asChild)', () => {
    const onPageChange = (_page: number, details: { cancel(): void }) => details.cancel();
    // A router's link runs the given onClick first and navigates unless it was prevented.
    const navigated: boolean[] = [];
    function RouterLink({ onClick, ...props }: ComponentProps<'a'>) {
      const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
        onClick?.(event);
        navigated.push(!event.defaultPrevented);
      };
      // oxlint-disable-next-line jsx-a11y/anchor-has-content, jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- a router's link: the part gives it its href and children
      return <a {...props} onClick={handleClick} />;
    }
    render(
      <Root
        aria-label='Pages'
        data-testid='pg'
        pageCount={5}
        getHref={getHref}
        onPageChange={onPageChange}
      >
        <Link page={2} asChild>
          <RouterLink>2</RouterLink>
        </Link>
      </Root>,
    );
    const two = link(2);
    expect(two).toHaveAttribute('href', '#page-2');
    expect(click(two).defaultPrevented).toBe(true);
    expect(navigated).toEqual([false]);
    expect(two).not.toHaveAttribute('aria-current');
  });

  it('a step link keeps its href until the browser has followed it', async () => {
    render(<Fixture pageCount={5} getHref={getHref} />);
    const next = step('next');
    click(next);
    expect(current()).toEqual(['2']);
    expect(next).toHaveAttribute('href', '#page-2');
    await act(() => new Promise(resolve => setTimeout(resolve)));
    expect(next).toHaveAttribute('href', '#page-3');
  });
});

describe('the page size (ours)', () => {
  it('setPageSize hands its reason and event to onPageSizeChange', async () => {
    const onPageSizeChange = rs.fn();
    render(<Fixture total={120} onPageSizeChange={onPageSizeChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'press 50' }));
    expect(onPageSizeChange).toHaveBeenCalledWith(
      50,
      expect.objectContaining({ reason: 'item-press', event: pressed }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'size 50' }));
    expect(onPageSizeChange).toHaveBeenCalledTimes(1);
  });

  it('uncontrolled: page 12 then size 50 resets to page 1 once, after the commit', async () => {
    const shownLinks: number[] = [];
    const onPageChange = rs.fn((_page: number, _details: object) =>
      shownLinks.push(links().length),
    );
    render(<Fixture total={120} defaultPage={12} onPageChange={onPageChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'size 50' }));
    expect(onPageChange).toHaveBeenCalledTimes(1);
    expect(onPageChange.mock.calls[0]?.[0]).toBe(1);
    expect(onPageChange.mock.calls[0]?.[1]).toMatchObject({
      reason: 'page-size-reset',
      pageSize: 50,
    });
    // The 3-page range was already on screen when the reset ran.
    expect(shownLinks).toEqual([3]);
    expect(current()).toEqual(['1']);
  });

  it('controlled page and page size: one reset, after the commit', async () => {
    const onPageChange = rs.fn();
    function Playground() {
      const [page, setPage] = useState(12);
      const [pageSize, setPageSize] = useState(10);
      const handlePageChange = (value: number, details: { reason: string }) => {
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
    expect(current()).toEqual(['1']);
  });

  it('a canceled reset leaves the page, which reads as the last', async () => {
    const onPageChange = rs.fn((_page: number, details: { cancel(): void }) => details.cancel());
    render(<Fixture total={120} defaultPage={12} onPageChange={onPageChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'press 50' }));
    expect(onPageChange).toHaveBeenCalledTimes(1);
    expect(current()).toEqual(['3']);
  });

  it('never on mount, never on a total change, nor with the page still in range', async () => {
    const onPageChange = rs.fn();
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
    expect(onPageChange).not.toHaveBeenCalled();
    view.unmount();
    render(<Fixture total={120} defaultPage={2} onPageChange={onPageChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'size 50' }));
    expect(onPageChange).not.toHaveBeenCalled();
    expect(current()).toEqual(['2']);
  });
});

describe('checkComponent', () => {
  it('names, test ids, analytics and conventions hold', async () => {
    const report = await checkComponent(
      extra => {
        render(<Fixture pageCount={10} defaultPage={5} sizes={false} {...extra} />);
        return screen.getByRole('navigation');
      },
      // Parts repeat their test ids (a consumer keys them), and the root's analytics id is the nav's.
      { name: 'Pagination', exempt: ['add the key to each repeated part', '(wrapper)'] },
    );
    expect(report.problems).toEqual([]);
  });
});
