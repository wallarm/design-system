import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { captureAnalyticsClicks } from '../../testUtils/captureAnalyticsClicks';
import { Breadcrumbs } from './Breadcrumbs';
import { BreadcrumbsEllipsis } from './BreadcrumbsEllipsis';
import { BreadcrumbsItem } from './BreadcrumbsItem';

describe('Attribute pass-through', () => {
  it('forwards data-analytics-id to the link branch <a>', () => {
    render(
      <Breadcrumbs>
        <BreadcrumbsItem href='/products' data-testid='item-link' data-analytics-id='NAV_PRODUCTS'>
          Products
        </BreadcrumbsItem>
        <BreadcrumbsItem data-testid='item-current'>Current</BreadcrumbsItem>
      </Breadcrumbs>,
    );

    const link = screen.getByTestId('item-link');
    expect(link.tagName).toBe('A');
    expect(link).toHaveAttribute('href', '/products');
    expect(link).toHaveAttribute('data-analytics-id', 'NAV_PRODUCTS');
  });

  it('forwards data-analytics-id to the button branch <button>', () => {
    render(
      <Breadcrumbs>
        <BreadcrumbsItem data-testid='item-button' data-analytics-id='NAV_ROOT' onClick={rs.fn()}>
          Root
        </BreadcrumbsItem>
        <BreadcrumbsItem data-testid='item-current'>Current</BreadcrumbsItem>
      </Breadcrumbs>,
    );

    const btn = screen.getByTestId('item-button');
    expect(btn.tagName).toBe('BUTTON');
    expect(btn).toHaveAttribute('data-analytics-id', 'NAV_ROOT');
  });

  it('forwards data-analytics-id to the current item (rendered as <button>)', () => {
    render(
      <Breadcrumbs>
        <BreadcrumbsItem href='/home' data-testid='item-home'>
          Home
        </BreadcrumbsItem>
        <BreadcrumbsItem data-testid='item-current' data-analytics-id='NAV_CURRENT'>
          Current
        </BreadcrumbsItem>
      </Breadcrumbs>,
    );

    const current = screen.getByTestId('item-current');
    expect(current.tagName).toBe('BUTTON');
    expect(current).toHaveAttribute('aria-current', 'page');
    expect(current).toHaveAttribute('data-analytics-id', 'NAV_CURRENT');
  });

  it('forwards data-analytics-props JSON payload verbatim on both branches', () => {
    const linkPayload = JSON.stringify({ branch: 'link' });
    const buttonPayload = JSON.stringify({ branch: 'button' });

    render(
      <Breadcrumbs>
        <BreadcrumbsItem
          href='/products'
          data-testid='item-link'
          data-analytics-id='NAV_PRODUCTS'
          data-analytics-props={linkPayload}
        >
          Products
        </BreadcrumbsItem>
        <BreadcrumbsItem
          data-testid='item-current'
          data-analytics-id='NAV_CURRENT'
          data-analytics-props={buttonPayload}
        >
          Current
        </BreadcrumbsItem>
      </Breadcrumbs>,
    );

    expect(screen.getByTestId('item-link')).toHaveAttribute('data-analytics-props', linkPayload);
    expect(screen.getByTestId('item-current')).toHaveAttribute(
      'data-analytics-props',
      buttonPayload,
    );
  });

  it('composes consumer onClick on the link branch', async () => {
    const onClick = rs.fn();

    render(
      <Breadcrumbs>
        <BreadcrumbsItem
          href='/products'
          data-testid='item-link'
          data-analytics-id='NAV_PRODUCTS'
          onClick={e => {
            e.preventDefault();
            onClick();
          }}
        >
          Products
        </BreadcrumbsItem>
        <BreadcrumbsItem data-testid='item-current'>Current</BreadcrumbsItem>
      </Breadcrumbs>,
    );

    await userEvent.click(screen.getByTestId('item-link'));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('each item captures its own data-analytics-id via closest()', async () => {
    const captured = captureAnalyticsClicks();

    render(
      <Breadcrumbs>
        <BreadcrumbsItem
          href='/products'
          data-testid='item-products'
          data-analytics-id='NAV_PRODUCTS'
          onClick={e => e.preventDefault()}
        >
          Products
        </BreadcrumbsItem>
        <BreadcrumbsItem
          onClick={rs.fn()}
          data-testid='item-category'
          data-analytics-id='NAV_CATEGORY'
        >
          Category
        </BreadcrumbsItem>
        <BreadcrumbsItem data-testid='item-current' data-analytics-id='NAV_CURRENT'>
          Current
        </BreadcrumbsItem>
      </Breadcrumbs>,
    );

    await userEvent.click(screen.getByTestId('item-products'));
    await userEvent.click(screen.getByTestId('item-category'));
    await userEvent.click(screen.getByTestId('item-current'));

    expect(captured).toHaveBeenCalledWith('NAV_PRODUCTS');
    expect(captured).toHaveBeenCalledWith('NAV_CATEGORY');
    expect(captured).toHaveBeenCalledWith('NAV_CURRENT');
  });
});

describe('Folding a trail that does not fit', () => {
  /** jsdom lays nothing out: every `<li>` is 100px wide and the trail has `available` px. */
  const layout = (available: number) => {
    const spies = [
      rs.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (
        this: HTMLElement,
      ) {
        return this.tagName === 'LI' ? 100 : 0;
      }),
      rs.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(function (
        this: Element,
      ) {
        return this.tagName === 'OL' ? this.children.length * 100 : 0;
      }),
      rs.spyOn(Element.prototype, 'clientWidth', 'get').mockImplementation(function (
        this: Element,
      ) {
        return this.tagName === 'NAV' ? available : 0;
      }),
    ];
    return () => {
      for (const spy of spies) spy.mockRestore();
    };
  };

  const trail = (
    <Breadcrumbs data-testid='trail'>
      <BreadcrumbsItem href='/home'>Home</BreadcrumbsItem>
      <BreadcrumbsItem href='/a' data-analytics-id='NAV_A'>
        Level A
      </BreadcrumbsItem>
      <BreadcrumbsItem href='/b'>Level B</BreadcrumbsItem>
      <BreadcrumbsItem href='/c'>Level C</BreadcrumbsItem>
      <BreadcrumbsItem>Current</BreadcrumbsItem>
    </Breadcrumbs>
  );

  it('keeps every level when the trail fits', () => {
    const restore = layout(900);
    render(trail);
    expect(screen.queryByTestId('trail--ellipsis')).not.toBeInTheDocument();
    expect(screen.getAllByTestId('trail--item')).toHaveLength(5);
    restore();
  });

  it('folds the middle levels, nearest to the root first, until the rest fits', () => {
    // 9 <li> = 900px. Two levels folded: Home > … > Level C > Current = 7 <li> = 700px.
    const restore = layout(750);
    render(trail);
    expect(screen.getByTestId('trail--ellipsis')).toBeInTheDocument();
    expect(screen.getAllByTestId('trail--item').map(item => item.textContent)).toEqual([
      'Home',
      'Level C',
      'Current',
    ]);
    restore();
  });

  it('never folds the first level or the current page', () => {
    const restore = layout(100);
    render(trail);
    expect(screen.getAllByTestId('trail--item').map(item => item.textContent)).toEqual([
      'Home',
      'Current',
    ]);
    expect(screen.getByText('Current')).toHaveAttribute('aria-current', 'page');
    restore();
  });

  it('lists the folded levels in a menu as the same links, attributes included', async () => {
    const restore = layout(750);
    const user = userEvent.setup();
    render(trail);

    await user.click(screen.getByRole('button', { name: 'Show more breadcrumbs' }));
    const levelA = await screen.findByRole('menuitem', { name: 'Level A' });
    expect(levelA.tagName).toBe('A');
    expect(levelA).toHaveAttribute('href', '/a');
    expect(levelA).toHaveAttribute('data-analytics-id', 'NAV_A');
    expect(screen.getByRole('menuitem', { name: 'Level B' })).toHaveAttribute('href', '/b');
    restore();
  });

  it('runs the onClick of a folded level picked in the menu', async () => {
    const restore = layout(100);
    const user = userEvent.setup();
    const onClick = rs.fn();
    render(
      <Breadcrumbs>
        <BreadcrumbsItem href='/home'>Home</BreadcrumbsItem>
        <BreadcrumbsItem onClick={onClick}>Level A</BreadcrumbsItem>
        <BreadcrumbsItem>Current</BreadcrumbsItem>
      </Breadcrumbs>,
    );

    await user.click(screen.getByRole('button', { name: 'Show more breadcrumbs' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Level A' }));
    expect(onClick).toHaveBeenCalledTimes(1);
    restore();
  });

  it('folds nothing when the trail is folded by hand', () => {
    const restore = layout(100);
    render(
      <Breadcrumbs data-testid='trail'>
        <BreadcrumbsItem href='/home'>Home</BreadcrumbsItem>
        <BreadcrumbsEllipsis />
        <BreadcrumbsItem href='/c'>Level C</BreadcrumbsItem>
        <BreadcrumbsItem>Current</BreadcrumbsItem>
      </Breadcrumbs>,
    );
    expect(screen.getAllByTestId('trail--item')).toHaveLength(3);
    expect(screen.getAllByTestId('trail--ellipsis')).toHaveLength(1);
    restore();
  });
});

describe('Unfolding and changing a folded trail', () => {
  /** Like `layout` above, with a room that can change: the "…" is `fold` px, a level `widths[text]`, the rest 100px. */
  const room = { available: 0, fold: 100, widths: {} as Record<string, number> };
  const liWidth = (li: Element) =>
    li.getAttribute('data-slot') === 'breadcrumbs-fold'
      ? room.fold
      : (room.widths[li.textContent ?? ''] ?? 100);
  let spies: { mockRestore: () => void }[] = [];

  beforeEach(() => {
    room.fold = 100;
    room.widths = {};
    spies = [
      rs.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (
        this: HTMLElement,
      ) {
        return this.tagName === 'LI' ? liWidth(this) : 0;
      }),
      rs.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(function (
        this: Element,
      ) {
        return this.tagName === 'OL'
          ? Array.from(this.children).reduce((sum, li) => sum + liWidth(li), 0)
          : 0;
      }),
      rs.spyOn(Element.prototype, 'clientWidth', 'get').mockImplementation(function (
        this: Element,
      ) {
        return this.tagName === 'NAV' ? room.available : 0;
      }),
    ];
  });

  afterEach(() => {
    for (const spy of spies) spy.mockRestore();
  });

  const visible = () => screen.getAllByTestId('trail--item').map(item => item.textContent);

  const Trail = ({ middle }: { middle: string[] }) => (
    <Breadcrumbs data-testid='trail'>
      <BreadcrumbsItem href='/'>Home</BreadcrumbsItem>
      {middle.map(label => (
        <BreadcrumbsItem key={label} href={`/${label}`}>
          {label}
        </BreadcrumbsItem>
      ))}
      <BreadcrumbsItem>Current</BreadcrumbsItem>
    </Breadcrumbs>
  );

  it('brings the folded levels back one by one as the room grows', () => {
    // The "…" is 40px. Home > … > C > Current: 6 × 100 + 40 = 640px.
    room.fold = 40;
    room.available = 700;
    const { rerender } = render(<Trail middle={['A', 'B', 'C']} />);
    expect(visible()).toEqual(['Home', 'C', 'Current']);

    // B comes back with its chevron: 200px and the 2px slack, 842 in all.
    room.available = 850;
    rerender(<Trail middle={['A', 'B', 'C']} />);
    expect(visible()).toEqual(['Home', 'B', 'C', 'Current']);

    // A, the last one, takes the "…" away: 100 - 40 + 2 = 62px more than 840.
    room.available = 901;
    rerender(<Trail middle={['A', 'B', 'C']} />);
    expect(screen.getByTestId('trail--ellipsis')).toBeInTheDocument();

    room.available = 902;
    rerender(<Trail middle={['A', 'B', 'C']} />);
    expect(visible()).toEqual(['Home', 'A', 'B', 'C', 'Current']);
    expect(screen.queryByTestId('trail--ellipsis')).not.toBeInTheDocument();
  });

  it('does not reuse the width of a level from another trail', () => {
    // A wide level folds on one route...
    room.widths = { 'Acme International Holdings': 400 };
    room.available = 700;
    const { rerender } = render(<Trail middle={['Acme International Holdings', 'Staging']} />);
    expect(visible()).toEqual(['Home', 'Staging', 'Current']);

    // ...and the level at its place on the next route is short and fits.
    room.available = 1000;
    rerender(<Trail middle={['Logs', 'Staging']} />);
    expect(visible()).toEqual(['Home', 'Logs', 'Staging', 'Current']);
  });

  it('lets only a trail that can fold get narrower than its levels', () => {
    room.available = 900;
    const { rerender } = render(<Trail middle={['A']} />);
    expect(screen.getByTestId('trail')).toHaveClass('min-w-0');

    rerender(<Trail middle={[]} />);
    expect(screen.getByTestId('trail')).not.toHaveClass('min-w-0');
  });
});
