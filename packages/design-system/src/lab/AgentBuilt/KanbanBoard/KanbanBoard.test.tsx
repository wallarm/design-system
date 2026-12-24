import { useState } from 'react';

import { describe, expect, it, rstest } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';
import { setAnnouncer } from '@wallarm-org/behaviors';
import { createAgent } from '@wallarm-org/behaviors/agent';
import {
  checkComponent,
  checkPattern,
  drag,
  fixture,
  formatReport,
  keys,
} from '@wallarm-org/behaviors/testing';

import { defined } from '../../testing/dom';
import {
  KanbanBoard,
  type KanbanBoardProps,
  KanbanCard,
  KanbanColumn,
  KanbanColumnTitle,
  type KanbanValue,
  kanban,
} from './index';

const TITLES: Record<string, string> = { todo: 'To do', doing: 'Doing', done: 'Done' };
const START: KanbanValue = { todo: ['a', 'b', 'c'], doing: ['d'], done: [] };

const root = (element: { container: Element }) =>
  defined(element.container.firstElementChild, 'root');

function Board(props: Omit<KanbanBoardProps, 'children'>) {
  return (
    <KanbanBoard aria-label='Sprint' data-testid='board' {...props}>
      {Object.keys(TITLES).map(column => (
        <KanbanColumn key={column} value={column}>
          {cards => (
            <>
              <KanbanColumnTitle>{TITLES[column]}</KanbanColumnTitle>
              {cards.map(card => (
                <KanbanCard key={card} value={card}>
                  Card {card.toUpperCase()}
                </KanbanCard>
              ))}
            </>
          )}
        </KanbanColumn>
      ))}
    </KanbanBoard>
  );
}

const card = (column: string, id: string) =>
  screen.getByTestId(`board--column-${column}--card-${id}`);
const order = (column: string) =>
  [...screen.getByTestId(`board--column-${column}`).querySelectorAll('[role="option"]')].map(el =>
    el.textContent?.replace('Card ', '').toLowerCase(),
  );
const press = (...names: string[]) => act(() => keys(document, names));

const markup =
  '<root aria-label="Sprint"><instructions>Keys</instructions>' +
  '<column value="todo"><column-title>To do</column-title><card value="a">A</card><card value="b">B</card></column>' +
  '<column value="done"><column-title>Done</column-title><card value="c">C</card></column></root>';

describe('KanbanBoard', () => {
  it('passes checkComponent', async () => {
    const report = await checkComponent(
      extra =>
        root(
          render(
            <KanbanBoard aria-label='Sprint' defaultValue={{ todo: ['a'], done: ['b'] }} {...extra}>
              <KanbanColumn value='todo'>
                <KanbanColumnTitle>To do</KanbanColumnTitle>
                <KanbanCard value='a'>Card A</KanbanCard>
              </KanbanColumn>
              <KanbanColumn value='done'>
                <KanbanColumnTitle>Done</KanbanColumnTitle>
                <KanbanCard value='b'>Card B</KanbanCard>
              </KanbanColumn>
            </KanbanBoard>,
          ),
        ),
      {
        name: 'KanbanBoard',
        act,
        parts: {
          KanbanColumn: (extra, part) =>
            root(
              render(
                <KanbanBoard aria-label='Sprint' defaultValue={{ todo: ['a'] }} {...extra}>
                  <KanbanColumn value='todo' {...part}>
                    <KanbanColumnTitle>To do</KanbanColumnTitle>
                    <KanbanCard value='a'>Card A</KanbanCard>
                  </KanbanColumn>
                </KanbanBoard>,
              ),
            ),
          KanbanColumnTitle: (extra, part) =>
            root(
              render(
                <KanbanBoard aria-label='Sprint' defaultValue={{ todo: ['a'] }} {...extra}>
                  <KanbanColumn value='todo'>
                    <KanbanColumnTitle {...part}>To do</KanbanColumnTitle>
                    <KanbanCard value='a'>Card A</KanbanCard>
                  </KanbanColumn>
                </KanbanBoard>,
              ),
            ),
          KanbanCard: (extra, part) =>
            root(
              render(
                <KanbanBoard aria-label='Sprint' defaultValue={{ todo: ['a'] }} {...extra}>
                  <KanbanColumn value='todo'>
                    <KanbanColumnTitle>To do</KanbanColumnTitle>
                    <KanbanCard value='a' {...part}>
                      Card A
                    </KanbanCard>
                  </KanbanColumn>
                </KanbanBoard>,
              ),
            ),
        },
        primitive: fixture(kanban, { defaultValue: { todo: ['a', 'b'], done: ['c'] } }, markup, [
          'ArrowRight',
          'ArrowLeft',
        ]),
      },
    );
    expect(formatReport(report)).not.toMatch(/^(FAIL|SKIP parts)/m);
    expect(report.ok).toBe(true);
  });

  it('each column is a named listbox, and the board is one tab stop', async () => {
    render(<Board defaultValue={START} />);
    expect(screen.getAllByRole('option').filter(el => el.tabIndex === 0)).toHaveLength(1);
    expect(card('todo', 'a').tabIndex).toBe(0);
    expect(card('todo', 'a').getAttribute('aria-posinset')).toBe('1');
    expect(card('todo', 'a').getAttribute('aria-setsize')).toBe('3');
    expect(card('todo', 'a').hasAttribute('aria-disabled')).toBe(false);
    // Space picks a card up here rather than selecting it, so the pattern's last Space leaves one up.
    const todo = screen.getByRole('listbox', { name: 'To do' });
    await act(() => checkPattern(todo, 'listbox', { act, exempt: ['Space should select'] }));
  });

  it('arrows move focus in a column and across columns, skipping empty ones', async () => {
    render(<Board defaultValue={START} />);
    await press('Tab');
    expect(document.activeElement).toBe(card('todo', 'a'));
    await press('ArrowDown', 'ArrowDown');
    expect(document.activeElement).toBe(card('todo', 'c'));
    await press('ArrowDown');
    expect(document.activeElement).toBe(card('todo', 'c'));
    await press('ArrowRight');
    expect(document.activeElement).toBe(card('doing', 'd'));
    await press('ArrowRight');
    expect(document.activeElement).toBe(card('doing', 'd'));
    await press('ArrowLeft', 'Home');
    expect(document.activeElement).toBe(card('todo', 'a'));
    await press('End');
    expect(document.activeElement).toBe(card('todo', 'c'));
  });

  it('Space picks the focused card up, arrows carry it in a draft, Space drops it in one change', async () => {
    const heard: string[] = [];
    setAnnouncer(text => heard.push(text));
    const onValueChange = rstest.fn();
    try {
      render(<Board defaultValue={START} onValueChange={onValueChange} />);
      await press('Tab', 'Space');
      expect(card('todo', 'a').getAttribute('aria-selected')).toBe('true');
      expect(card('todo', 'a').hasAttribute('data-moving')).toBe(true);
      expect(heard.at(-1)).toBe('Picked up Card A, To do, position 1 of 3.');

      await press('ArrowDown');
      expect(order('todo')).toEqual(['b', 'a', 'c']);
      expect(document.activeElement).toBe(card('todo', 'a'));
      expect(heard.at(-1)).toBe('Card A, To do, position 2 of 3.');

      await press('ArrowRight');
      expect(order('todo')).toEqual(['b', 'c']);
      expect(order('doing')).toEqual(['d', 'a']);
      expect(document.activeElement).toBe(card('doing', 'a'));
      expect(screen.getByTestId('board--column-doing').hasAttribute('data-drop-target')).toBe(true);
      expect(heard.at(-1)).toBe('Card A, Doing, position 2 of 2.');

      await press('ArrowRight');
      expect(order('done')).toEqual(['a']);
      expect(document.activeElement).toBe(card('done', 'a'));
      expect(onValueChange).not.toHaveBeenCalled();

      await press('Space');
      expect(onValueChange).toHaveBeenCalledTimes(1);
      expect(onValueChange.mock.lastCall?.[0]).toEqual({
        todo: ['b', 'c'],
        doing: ['d'],
        done: ['a'],
      });
      expect(onValueChange.mock.lastCall?.[1]).toMatchObject({
        reason: 'move-key',
        source: 'keyboard',
        card: 'a',
        from: { column: 'todo', index: 0 },
        to: { column: 'done', index: 0 },
      });
      expect(heard.at(-1)).toBe('Dropped Card A in Done, position 1 of 1.');
      expect(document.activeElement).toBe(card('done', 'a'));
      expect(card('done', 'a').getAttribute('aria-selected')).toBe('false');
    } finally {
      setAnnouncer(undefined);
    }
  });

  it('Escape puts a picked-up card back, and Enter picks up and drops too', async () => {
    const heard: string[] = [];
    setAnnouncer(text => heard.push(text));
    const onValueChange = rstest.fn();
    try {
      render(<Board defaultValue={START} onValueChange={onValueChange} />);
      await press('Tab', 'Enter', 'ArrowRight', 'Escape');
      expect(order('todo')).toEqual(['a', 'b', 'c']);
      expect(order('doing')).toEqual(['d']);
      expect(document.activeElement).toBe(card('todo', 'a'));
      expect(heard.at(-1)).toBe('Moved Card A back to To do, position 1 of 3.');
      expect(onValueChange).not.toHaveBeenCalled();

      await press('Enter', 'End', 'Enter');
      expect(order('todo')).toEqual(['b', 'c', 'a']);
      expect(onValueChange).toHaveBeenCalledTimes(1);
    } finally {
      setAnnouncer(undefined);
    }
  });

  it('a controlled board moves only what the parent accepts', async () => {
    const onValueChange = rstest.fn((_value: KanbanValue, details: { cancel(): void }) =>
      details.cancel(),
    );
    render(<Board value={START} onValueChange={onValueChange} />);
    await press('Tab', 'Space', 'ArrowDown', 'Space');
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(order('todo')).toEqual(['a', 'b', 'c']);

    function Controlled() {
      const [value, setValue] = useState(START);
      return <Board value={value} onValueChange={setValue} />;
    }
    render(<Controlled />);
    const second = defined(screen.getAllByTestId('board--column-todo--card-a')[1]);
    act(() => second.focus());
    await press('Space', 'ArrowRight', 'Space');
    const doing = screen.getAllByTestId('board--column-doing');
    expect(doing[1]?.textContent).toContain('Card A');
  });

  it('a card dragged onto another column lands where the pointer drops it', async () => {
    const onValueChange = rstest.fn();
    render(<Board defaultValue={START} onValueChange={onValueChange} />);
    const box = (el: Element, x: number, y: number, w: number, h: number) => {
      el.getBoundingClientRect = () => DOMRect.fromRect({ x, y, width: w, height: h });
    };
    ['todo', 'doing', 'done'].forEach((column, i) =>
      box(screen.getByTestId(`board--column-${column}`), i * 300, 0, 280, 400),
    );
    ['a', 'b', 'c'].forEach((id, i) => box(card('todo', id), 8, 40 + i * 50, 264, 40));
    box(card('doing', 'd'), 308, 40, 264, 40);

    // Below the middle of D: it lands after it.
    await act(() => drag(card('todo', 'b'), { by: { x: 300, y: 30 } }));
    expect(order('doing')).toEqual(['d', 'b']);
    expect(order('todo')).toEqual(['a', 'c']);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange.mock.lastCall?.[1]).toMatchObject({
      reason: 'drag',
      source: 'mouse',
      card: 'b',
      to: { column: 'doing', index: 1 },
    });
    expect(screen.queryAllByRole('option').some(el => el.hasAttribute('data-dragging'))).toBe(
      false,
    );
  });

  it('an agent can find the board and move a card', async () => {
    const agent = createAgent();
    render(<Board defaultValue={START} />);
    const entries = agent
      .snapshot()
      .filter(e => !e.offPage && e.component !== 'more' && e.component !== 'closed');
    const entry = entries.find(e => e.label === 'Sprint');
    expect(entry, JSON.stringify(entries)).toBeTruthy();
    const result = await act(() =>
      agent.act({ steps: [{ ref: 'Sprint', action: 'moveCard', args: ['a', 'done'] }] }),
    );
    expect(result.ok, result.error?.message).toBe(true);
    expect(order('done')).toEqual(['a']);
  });
  it('mid-drag the card floats as a copy and waits in the column under the pointer, which lights up', async () => {
    const onValueChange = rstest.fn();
    render(<Board defaultValue={START} onValueChange={onValueChange} />);
    const box = (el: Element, x: number, y: number, w: number, h: number) => {
      el.getBoundingClientRect = () => DOMRect.fromRect({ x, y, width: w, height: h });
    };
    ['todo', 'doing', 'done'].forEach((column, i) =>
      box(screen.getByTestId(`board--column-${column}`), i * 300, 0, 280, 400),
    );
    ['a', 'b', 'c'].forEach((id, i) => box(card('todo', id), 8, 40 + i * 50, 264, 40));
    box(card('doing', 'd'), 308, 40, 264, 40);
    const at = (type: string, x: number, y: number) =>
      new PointerEvent(type, {
        bubbles: true,
        clientX: x,
        clientY: y,
        button: type === 'pointermove' ? -1 : 0,
        buttons: type === 'pointerup' ? 0 : 1,
        pointerId: 1,
        pointerType: 'mouse',
        isPrimary: true,
      });
    const frame = () => new Promise(resolve => requestAnimationFrame(resolve));

    await act(async () => {
      card('todo', 'b').dispatchEvent(at('pointerdown', 40, 110));
      for (const x of [60, 200, 400]) document.dispatchEvent(at('pointermove', x, 110));
      await frame();
    });
    expect(document.querySelector('[data-drag-preview]')?.textContent).toBe('Card B');
    expect(order('doing')).toEqual(['d', 'b']);
    expect(order('todo')).toEqual(['a', 'c']);
    expect(card('doing', 'b').hasAttribute('data-dragging')).toBe(true);
    expect(screen.getByTestId('board--column-doing').hasAttribute('data-drop-target')).toBe(true);
    expect(screen.getByTestId('board--column-todo').hasAttribute('data-drop-target')).toBe(false);
    expect(onValueChange).not.toHaveBeenCalled();

    await act(async () => {
      document.dispatchEvent(at('pointerup', 400, 110));
      await frame();
      await frame();
    });
    expect(onValueChange.mock.lastCall?.[1]).toMatchObject({
      reason: 'drag',
      card: 'b',
      to: { column: 'doing', index: 1 },
    });
    expect(document.querySelector('[data-drag-preview]')).toBeNull();
    expect(screen.getByTestId('board--column-doing').hasAttribute('data-drop-target')).toBe(false);
  });
});
