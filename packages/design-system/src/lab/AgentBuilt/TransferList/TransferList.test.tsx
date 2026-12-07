import { describe, expect, it, rs } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';
import { createAgent } from '@wallarm-org/behaviors/agent';
import {
  checkComponent,
  checkPattern,
  click,
  fixture,
  formatReport,
  keys,
} from '@wallarm-org/behaviors/testing';
import {
  TransferList,
  TransferListActions,
  TransferListList,
  TransferListMoveButton,
  TransferListOption,
  type TransferListProps,
  transferList,
} from './index';

const ITEMS = [
  { id: 'a', label: 'Alpha' },
  { id: 'b', label: 'Bravo' },
  { id: 'c', label: 'Charlie' },
];
const root = (element: { container: Element }) => element.container.firstElementChild as Element;

function Example(props: Partial<TransferListProps>) {
  return (
    <TransferList aria-label='Rules' data-testid='tl' {...props}>
      <TransferListList side='available' aria-label='Available'>
        {ITEMS.map(item => (
          <TransferListOption key={item.id} value={item.id}>
            {item.label}
          </TransferListOption>
        ))}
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
        {ITEMS.map(item => (
          <TransferListOption key={item.id} value={item.id}>
            {item.label}
          </TransferListOption>
        ))}
      </TransferListList>
    </TransferList>
  );
}

const names = (list: string) =>
  Array.from(
    screen.getByRole('listbox', { name: list }).querySelectorAll('[role="option"]'),
    option => option.textContent,
  );

const tick = () => act(() => new Promise(resolve => setTimeout(resolve, 0)));

describe('TransferList', () => {
  it('passes checkComponent', async () => {
    const report = await checkComponent(extra => root(render(<Example {...extra} />)), {
      name: 'TransferList',
      act,
      parts: {
        TransferListList: (extra, part) =>
          root(
            render(
              <TransferList aria-label='Rules' {...extra}>
                <TransferListList side='available' aria-label='Available' {...part}>
                  <TransferListOption value='a'>Alpha</TransferListOption>
                </TransferListList>
              </TransferList>,
            ),
          ),
        TransferListOption: (extra, part) =>
          root(
            render(
              <TransferList aria-label='Rules' {...extra}>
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
        { defaultValue: ['b'] },
        '<root aria-label="Rules"><move-button from="available" aria-label="Add selected">→</move-button></root>',
      ),
    });
    expect(formatReport(report)).not.toMatch(/^(FAIL|SKIP parts)/m);
  });

  it('each list is an APG listbox', async () => {
    render(<Example defaultValue={['c']} />);
    await tick();
    checkPattern(screen.getByRole('listbox', { name: 'Available' }), 'listbox');
    checkPattern(screen.getByRole('listbox', { name: 'Chosen' }), 'listbox');
  });

  it('moves the selection across and back', async () => {
    const onValueChange = rs.fn();
    render(<Example defaultValue={['c']} onValueChange={onValueChange} />);
    await tick();
    expect(names('Available')).toEqual(['Alpha', 'Bravo']);
    expect(names('Chosen')).toEqual(['Charlie']);

    const add = screen.getByTestId('tl--move-available');
    expect(add.getAttribute('aria-disabled')).toBe('true');

    await act(() => click(screen.getByTestId('tl--list-available--option-a')));
    await act(() => click(screen.getByTestId('tl--list-available--option-b')));
    expect(add.hasAttribute('aria-disabled')).toBe(false);

    await act(() => click(add));
    expect(names('Available')).toEqual([]);
    // The lists show items in the order the consumer renders them; value keeps move order.
    expect(names('Chosen')).toEqual(['Alpha', 'Bravo', 'Charlie']);
    expect(onValueChange).toHaveBeenLastCalledWith(
      ['c', 'a', 'b'],
      expect.objectContaining({ reason: 'move-to-chosen', source: 'mouse' }),
    );
    expect(add.getAttribute('aria-disabled')).toBe('true');

    await act(() => click(screen.getByTestId('tl--list-chosen--option-c')));
    await act(() => click(screen.getByTestId('tl--move-chosen')));
    expect(names('Available')).toEqual(['Charlie']);
    expect(onValueChange).toHaveBeenLastCalledWith(
      ['a', 'b'],
      expect.objectContaining({ reason: 'move-to-available' }),
    );
  });

  it('works from the keyboard: Space selects, the button moves', async () => {
    render(<Example />);
    await tick();
    screen
      .getByRole('listbox', { name: 'Available' })
      .querySelector<HTMLElement>('[tabindex="0"]')
      ?.focus();
    await act(() => keys(document, ['ArrowDown', 'Space']));
    screen.getByTestId('tl--move-available').focus();
    await act(() => keys(document, ['Enter']));
    expect(names('Chosen')).toEqual(['Bravo']);
    expect(document.activeElement).toBe(screen.getByTestId('tl--move-available'));
  });

  it('a refused change keeps the lists', async () => {
    render(<Example value={['a']} onValueChange={() => undefined} />);
    await tick();
    await act(() => click(screen.getByTestId('tl--list-available--option-b')));
    await act(() => click(screen.getByTestId('tl--move-available')));
    expect(names('Chosen')).toEqual(['Alpha']);
  });

  it('disabled does nothing', async () => {
    const onValueChange = rs.fn();
    render(<Example disabled onValueChange={onValueChange} />);
    await tick();
    await act(() => click(screen.getByTestId('tl--list-available--option-a')));
    await act(() => click(screen.getByTestId('tl--move-available')));
    await createAgent().act({ steps: [{ ref: 'Rules', action: 'moveToChosen', args: [['a']] }] });
    expect(onValueChange).not.toHaveBeenCalled();
    expect(names('Chosen')).toEqual([]);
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
    for (const entry of components)
      expect(entry.label, `${entry.component} has no name`).toBeTruthy();
    expect(components.map(entry => entry.label)).toEqual(
      expect.arrayContaining(['Rules', 'Available', 'Chosen']),
    );

    const result = await agent.act({
      steps: [{ ref: 'Rules', action: 'moveToChosen', args: [['a', 'c']] }],
    });
    expect(result.ok, result.error?.message).toBe(true);
    expect(names('Chosen')).toEqual(['Alpha', 'Charlie']);
    expect(onValueChange).toHaveBeenLastCalledWith(
      ['a', 'c'],
      expect.objectContaining({ source: 'agent' }),
    );
  });
});
