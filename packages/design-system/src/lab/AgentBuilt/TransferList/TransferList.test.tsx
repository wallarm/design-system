import { useState } from 'react';

import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';
import { setAnnouncer } from '@wallarm-org/behaviors';
import { createAgent } from '@wallarm-org/behaviors/agent';
import {
  checkComponent,
  checkPattern,
  click,
  drag,
  fixture,
  formatReport,
  keys,
} from '@wallarm-org/behaviors/testing';

import { defined } from '../../testing/dom';
import {
  TransferList,
  TransferListActions,
  TransferListList,
  TransferListMoveButton,
  TransferListOption,
  type TransferListProps,
  type TransferListValue,
  transferList,
} from './index';

const LABELS: Record<string, string> = { a: 'Alpha', b: 'Bravo', c: 'Charlie' };
const START: TransferListValue = { available: ['a', 'b'], chosen: ['c'] };
const root = (element: { container: Element }) =>
  defined(element.container.firstElementChild, 'root');
const renderItems = (items: string[]) =>
  items.map(id => (
    <TransferListOption key={id} value={id}>
      {LABELS[id]}
    </TransferListOption>
  ));

function Example(props: Partial<TransferListProps>) {
  return (
    <TransferList aria-label='Rules' data-testid='tl' defaultValue={START} {...props}>
      <TransferListList side='available' aria-label='Available'>
        {renderItems}
      </TransferListList>
      <TransferListActions>
        <TransferListMoveButton from='available' aria-label='Add selected'>
          →
        </TransferListMoveButton>
        <TransferListMoveButton from='chosen' aria-label='Remove selected'>
          ←
        </TransferListMoveButton>
      </TransferListActions>
      <TransferListList side='chosen' aria-label='Chosen'>
        {renderItems}
      </TransferListList>
    </TransferList>
  );
}

const names = (list: string) =>
  Array.from(
    screen.getByRole('listbox', { name: list }).querySelectorAll('[role="option"]'),
    option => option.textContent,
  );
const option = (side: string, id: string) => screen.getByTestId(`tl--list-${side}--option-${id}`);
const press = (...names: string[]) => act(() => keys(document, names));
const tick = () => act(() => new Promise(resolve => setTimeout(resolve, 0)));
let said: string[] = [];
const live = () => said.join(' ');

describe('TransferList', () => {
  beforeEach(() => {
    said = [];
    setAnnouncer(text => said.push(text));
  });
  afterEach(() => setAnnouncer(undefined));

  it('passes checkComponent', async () => {
    const report = await checkComponent(extra => root(render(<Example {...extra} />)), {
      name: 'TransferList',
      act,
      parts: {
        TransferListList: (extra, part) =>
          root(
            render(
              <TransferList aria-label='Rules' defaultValue={START} {...extra}>
                <TransferListList side='available' aria-label='Available' {...part}>
                  {renderItems}
                </TransferListList>
              </TransferList>,
            ),
          ),
        TransferListOption: (extra, part) =>
          root(
            render(
              <TransferList aria-label='Rules' defaultValue={START} {...extra}>
                <TransferListList side='available' aria-label='Available'>
                  <TransferListOption value='a' {...part}>
                    Alpha
                  </TransferListOption>
                </TransferListList>
              </TransferList>,
            ),
          ),
        TransferListActions: (extra, part) =>
          root(
            render(
              <TransferList aria-label='Rules' {...extra}>
                <TransferListActions {...part}>
                  <TransferListMoveButton from='available' aria-label='Add selected' />
                </TransferListActions>
              </TransferList>,
            ),
          ),
        TransferListMoveButton: (extra, part) =>
          root(
            render(
              <TransferList aria-label='Rules' {...extra}>
                <TransferListMoveButton from='available' aria-label='Add selected' {...part} />
              </TransferList>,
            ),
          ),
      },
      primitive: fixture(
        transferList,
        { defaultValue: START },
        '<root aria-label="Rules"><move-button from="available" aria-label="Add selected">→</move-button></root>',
      ),
    });
    expect(formatReport(report)).not.toMatch(/^(FAIL|SKIP parts)/m);
  });

  it('each list is an APG listbox with its own tab stop', async () => {
    render(<Example />);
    await tick();
    checkPattern(screen.getByRole('listbox', { name: 'Available' }), 'listbox');
    checkPattern(screen.getByRole('listbox', { name: 'Chosen' }), 'listbox');
  });

  it('the move buttons send the focused item across, and the next one takes its place', async () => {
    const onValueChange = rs.fn();
    render(<Example onValueChange={onValueChange} />);
    await tick();
    const add = screen.getByTestId('tl--move-available');
    expect(add.getAttribute('aria-disabled')).toBe('true');

    await act(() => click(option('available', 'a')));
    expect(option('available', 'a').getAttribute('aria-selected')).toBe('true');
    expect(add.hasAttribute('aria-disabled')).toBe(false);

    await act(() => click(add));
    expect(names('Available')).toEqual(['Bravo']);
    expect(names('Chosen')).toEqual(['Charlie', 'Alpha']);
    expect(onValueChange).toHaveBeenLastCalledWith(
      { available: ['b'], chosen: ['c', 'a'] },
      expect.objectContaining({
        reason: 'move-to-chosen',
        source: 'mouse',
        keys: ['a'],
        from: 'available',
        to: 'chosen',
        index: 1,
      }),
    );
    expect(live()).toContain('Moved Alpha to Chosen.');
    expect(option('available', 'b').getAttribute('aria-selected')).toBe('true');

    await act(() => click(add));
    expect(names('Available')).toEqual([]);
    expect(add.getAttribute('aria-disabled')).toBe('true');
  });

  it('Space picks an item up, arrows move it across, Space drops it: one change', async () => {
    const onValueChange = rs.fn();
    render(<Example onValueChange={onValueChange} />);
    await tick();
    act(() => option('available', 'b').focus());
    await press('Space');
    expect(option('available', 'b').hasAttribute('data-moving')).toBe(true);
    expect(live()).toContain('Picked up Bravo, Available, position 2 of 2.');

    await press('ArrowRight');
    // The draft shows it in the other list; nothing is committed yet.
    expect(names('Chosen')).toEqual(['Charlie', 'Bravo']);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(option('chosen', 'b'));

    await press('ArrowUp', 'Enter');
    await tick();
    expect(names('Chosen')).toEqual(['Bravo', 'Charlie']);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenLastCalledWith(
      { available: ['a'], chosen: ['b', 'c'] },
      expect.objectContaining({ reason: 'move-key', keys: ['b'], from: 'available', to: 'chosen' }),
    );
    expect(live()).toContain('Dropped Bravo in Chosen, position 1 of 2.');
    expect(option('chosen', 'b').hasAttribute('data-moving')).toBe(false);
  });

  it('Escape puts a picked-up item back', async () => {
    const onValueChange = rs.fn();
    render(<Example onValueChange={onValueChange} />);
    await tick();
    act(() => option('available', 'a').focus());
    await press('Enter', 'ArrowRight', 'Escape');
    await tick();
    expect(names('Available')).toEqual(['Alpha', 'Bravo']);
    expect(names('Chosen')).toEqual(['Charlie']);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(option('available', 'a'));
  });

  it('right to left: Left goes to the next list', async () => {
    render(
      <div dir='rtl'>
        <Example />
      </div>,
    );
    await tick();
    act(() => option('available', 'a').focus());
    await press('Space', 'ArrowLeft', 'Space');
    await tick();
    // It keeps its height: first in Available, first in Chosen.
    expect(names('Chosen')).toEqual(['Alpha', 'Charlie']);
  });

  it('a drag onto the other list moves the item where the pointer drops it', async () => {
    const onValueChange = rs.fn();
    render(<Example onValueChange={onValueChange} />);
    await tick();
    const box = (el: Element, x: number, y: number, w: number, h: number) => {
      el.getBoundingClientRect = () => DOMRect.fromRect({ x, y, width: w, height: h });
    };
    box(screen.getByRole('listbox', { name: 'Available' }), 0, 0, 240, 240);
    box(screen.getByRole('listbox', { name: 'Chosen' }), 300, 0, 240, 240);
    box(option('available', 'a'), 8, 8, 224, 32);
    box(option('available', 'b'), 8, 40, 224, 32);
    box(option('chosen', 'c'), 308, 8, 224, 32);

    act(() => option('available', 'a').focus());
    // Above the middle of Charlie: it lands first.
    await act(() => drag(option('available', 'a'), { by: { x: 300, y: -10 } }));
    await tick();
    expect(names('Chosen')).toEqual(['Alpha', 'Charlie']);
    // Focus follows the item to its new element, and no neighbour takes it (or the pick) meanwhile.
    expect(document.activeElement).toBe(option('chosen', 'a'));
    expect(option('available', 'b').getAttribute('aria-selected')).toBe('false');
    // Left and Right move focus between the lists, at about the same height.
    box(option('chosen', 'a'), 308, 8, 224, 32);
    await press('ArrowLeft');
    expect(document.activeElement).toBe(option('available', 'b'));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange.mock.lastCall?.[1]).toMatchObject({
      reason: 'drag',
      keys: ['a'],
      to: 'chosen',
      index: 0,
    });
    expect(document.querySelector('[data-drag-preview]')).toBeNull();
  });

  it('a refused change keeps the lists', async () => {
    function Refused() {
      const [value] = useState(START);
      return <Example value={value} onValueChange={() => undefined} />;
    }
    render(<Refused />);
    await tick();
    await act(() => click(option('available', 'a')));
    await act(() => click(screen.getByTestId('tl--move-available')));
    act(() => option('available', 'b').focus());
    await press('Space', 'ArrowRight', 'Space');
    // The old value shows again once the late-value wait (1 s) passes.
    await act(() => new Promise(resolve => setTimeout(resolve, 1000)));
    expect(names('Chosen')).toEqual(['Charlie']);
    expect(names('Available')).toEqual(['Alpha', 'Bravo']);
  });

  it('disabled does nothing', async () => {
    const onValueChange = rs.fn();
    render(<Example disabled onValueChange={onValueChange} />);
    await tick();
    await act(() => click(option('available', 'a')));
    await act(() => click(screen.getByTestId('tl--move-available')));
    act(() => option('available', 'a').focus());
    await press('Space', 'ArrowRight', 'Space');
    await createAgent().act({ steps: [{ ref: 'Rules', action: 'moveToChosen', args: [['a']] }] });
    expect(onValueChange).not.toHaveBeenCalled();
    expect(names('Chosen')).toEqual(['Charlie']);
  });

  it('an agent can find it and move items', async () => {
    const agent = createAgent();
    const onValueChange = rs.fn();
    render(<Example onValueChange={onValueChange} />);
    await tick();
    const components = agent
      .snapshot()
      .filter(
        entry => !entry.offPage && entry.component !== 'more' && entry.component !== 'closed',
      );
    for (const entry of components) {
      expect(entry.label, `${entry.component} has no name`).toBeTruthy();
    }
    expect(components.map(entry => entry.label)).toEqual(expect.arrayContaining(['Rules']));

    const result = await agent.act({
      steps: [{ ref: 'Rules', action: 'moveToChosen', args: [['a', 'b']] }],
    });
    expect(result.ok, result.error?.message).toBe(true);
    expect(names('Chosen')).toEqual(['Charlie', 'Alpha', 'Bravo']);
    expect(onValueChange).toHaveBeenLastCalledWith(
      { available: [], chosen: ['c', 'a', 'b'] },
      expect.objectContaining({ source: 'agent', reason: 'imperative', keys: ['a', 'b'] }),
    );
  });
});
