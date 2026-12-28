// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// packages/core/test/timeline.test.ts (titles upstream's). Ours: an instance is `timeline.create`,
// parts are read with `partAttrs`/`partState`, and what needs bound parts renders through React;
// before items bind every item is a tab stop (our roving focus), not only the first. The last
// describe (`interactive`, the marker's `decorative`, keys, the controller) is ours.
import { describe, expect, test } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { createTimelineController, timeline } from '../../../primitives/timeline/timelinePrimitive';
import { partAttrs, partState } from '../../../testing/parts';
import { Connector, Description, Item, Marker, Root, Time, Title } from './Timeline';

const make = (options: Parameters<typeof timeline.create>[0] = {}) => timeline.create(options, 'c');
const settle = () => act(async () => undefined);

describe('timeline', () => {
  test('the root is a vertical list by default', () => {
    expect(partAttrs(make(), 'root')).toMatchObject({
      role: 'list',
      'aria-busy': undefined,
      'data-orientation': 'vertical',
    });
  });

  test('an unknown orientation is vertical', () => {
    // An untyped caller's value: the type only takes the two orientations.
    const options: Parameters<typeof make>[0] = {};
    Reflect.set(options, 'orientation', 'Horizontal');
    const root = partAttrs(make(options), 'root');
    expect(root['data-orientation']).toBe('vertical');
  });

  test('a feed is busy only while busy is set', () => {
    const instance = make({ feed: true });
    expect(partAttrs(instance, 'root')).toMatchObject({ role: 'feed', 'aria-busy': undefined });
    instance.setOptions({ feed: true, busy: true });
    expect(partAttrs(instance, 'root')).toMatchObject({ 'aria-busy': 'true', 'data-busy': '' });
  });

  test('a list ignores busy', () => {
    expect(partAttrs(make({ busy: true }), 'root')['aria-busy']).toBeUndefined();
  });

  test('items are list items in a list and articles in a feed', () => {
    expect(partAttrs(make(), 'item', { value: 'a' }).role).toBe('listitem');
    expect(partAttrs(make({ feed: true }), 'item', { value: 'a' }).role).toBe('article');
  });

  test('every item is a tab stop before items bind (ours: upstream, only the first)', () => {
    const instance = make();
    expect(partAttrs(instance, 'item', { value: 'a' }).tabIndex).toBe(0);
    expect(partAttrs(instance, 'item', { value: 'b' }).tabIndex).toBe(0);
  });

  test("the current item says it's the current step", () => {
    const instance = make();
    expect(partAttrs(instance, 'item', { value: 'a', status: 'current' })).toMatchObject({
      'aria-current': 'step',
      'data-current': '',
      'data-complete': undefined,
    });
    expect(partState(instance, 'item', { value: 'a', status: 'current' })).toEqual({
      status: 'current',
      orientation: 'vertical',
    });
  });

  test('markers and connectors are hidden from assistive technology', () => {
    const instance = make();
    for (const slot of ['marker', 'connector']) {
      expect(partAttrs(instance, slot, { value: 'a', status: 'complete' })).toMatchObject({
        'aria-hidden': 'true',
        'data-complete': '',
      });
    }
  });

  test('the current item takes the tab stop once items bind', async () => {
    render(
      <Root>
        <Item value='a' status='complete'>
          A
        </Item>
        <Item value='b' status='current'>
          B
        </Item>
        <Item value='c' status='complete'>
          C
        </Item>
      </Root>,
    );
    await settle();
    const [a, b, c] = screen.getAllByRole('listitem');
    expect(b).toHaveAttribute('tabindex', '0');
    expect(a).toHaveAttribute('tabindex', '-1');
    expect(a).toHaveAttribute('data-first', '');
    expect(c).toHaveAttribute('data-last', '');
  });

  test('an item is named by its title and described by its time and description', async () => {
    render(
      <Root>
        <Item value='a' data-testid='a'>
          <Title>Deployed</Title>
          <Time dateTime='2026-12-08'>Dec 8</Time>
        </Item>
      </Root>,
    );
    await settle();
    const item = screen.getByTestId('a');
    expect(screen.getByRole('listitem', { name: 'Deployed' })).toBe(item);
    expect(item.getAttribute('aria-describedby')).toBe(screen.getByText('Dec 8').id);
    expect(item).toHaveAttribute('data-first', '');
    expect(item).toHaveAttribute('data-last', '');
    expect(item).not.toHaveAttribute('aria-posinset');
  });

  test("a feed's articles say where they sit", async () => {
    render(
      <Root feed aria-label='Activity'>
        <Item value='a'>A</Item>
        <Item value='b'>B</Item>
      </Root>,
    );
    await settle();
    const [, second] = screen.getAllByRole('article');
    expect(second).toHaveAttribute('aria-posinset', '2');
    expect(second).toHaveAttribute('aria-setsize', '2');
  });
});

describe('timeline, ours', () => {
  test('interactive: false is a static list: no tab stop, no keys', async () => {
    render(
      <Root interactive={false}>
        <Item value='a' status='current'>
          A
        </Item>
        <Item value='b'>B</Item>
      </Root>,
    );
    await settle();
    for (const item of screen.getAllByRole('listitem')) {
      expect(item).not.toHaveAttribute('tabindex');
    }
    expect(screen.getAllByRole('listitem')[0]).toHaveAttribute('aria-current', 'step');
  });

  test('a marker with decorative={false} is read', () => {
    render(
      <Root>
        <Item value='a'>
          <Marker decorative={false} data-testid='m'>
            1
          </Marker>
          <Connector data-testid='line' />
          <Description>Desc</Description>
        </Item>
      </Root>,
    );
    expect(screen.getByTestId('m')).not.toHaveAttribute('aria-hidden');
    expect(screen.getByTestId('line')).toHaveAttribute('aria-hidden', 'true');
  });

  test('arrows move between events, and the controller focuses one', async () => {
    const controller = createTimelineController();
    render(
      <Root controller={controller}>
        <Item value='a'>A</Item>
        <Item value='b'>B</Item>
      </Root>,
    );
    await settle();
    const [a, b] = screen.getAllByRole('listitem');
    if (!a || !b) throw new Error('No items');
    act(() => controller.focus('a'));
    expect(a).toHaveFocus();
    fireEvent.keyDown(a, { key: 'ArrowDown' });
    expect(b).toHaveFocus();
    fireEvent.keyDown(b, { key: 'ArrowDown' });
    expect(a).toHaveFocus();
  });

  test('a feed moves by Page Down from inside an event', async () => {
    render(
      <Root feed aria-label='Activity'>
        <Item value='a'>
          <button type='button'>Open</button>
        </Item>
        <Item value='b'>B</Item>
      </Root>,
    );
    await settle();
    fireEvent.keyDown(screen.getByText('Open'), { key: 'PageDown' });
    expect(screen.getAllByRole('article')[1]).toHaveFocus();
  });
});
