import { describe, expect, it, rs } from '@rstest/core';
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
