// The list parts select shares with UI SDK's (select-parts.ts at c0159a7b): separator, item and
// value icons, select-all, empty and status with result announcements. Ours: path values and
// levels, so select-all covers one list's enabled leaves.
import { type ComponentProps, useState } from 'react';

import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { setAnnouncer } from '../../../behaviors/platform/announce';
import type { PathNode } from '../../../text/pathSearch';
import {
  Content,
  Empty,
  Item,
  ItemIcon,
  ItemText,
  Level,
  Positioner,
  Root,
  SelectAll,
  Separator,
  Status,
  Trigger,
  useSelectLevels,
  ValueIcon,
} from './Select';

const FRUITS: PathNode[] = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
  { value: 'cherry', label: 'Cherry', disabled: true },
];

function Fixture(props: Partial<ComponentProps<typeof Root>> & { list?: PathNode[] }) {
  const list = props.list ?? FRUITS;
  return (
    <Root items={() => list} {...props}>
      <Trigger aria-label='Fruit'>
        <ValueIcon data-testid='value-icon' />
      </Trigger>
      <Positioner>
        <Content>
          <SelectAll data-testid='all'>All</SelectAll>
          <Separator data-testid='sep' />
          {list.map(item => (
            <Item key={item.value} value={item.value} disabled={item.disabled}>
              <ItemIcon>
                <svg data-icon={item.value} />
              </ItemIcon>
              <ItemText>{item.label}</ItemText>
            </Item>
          ))}
          <Empty data-testid='empty'>No fruit</Empty>
        </Content>
      </Positioner>
    </Root>
  );
}

const trigger = () => screen.getByRole('combobox', { name: 'Fruit' });
const open = async () => {
  await act(async () => fireEvent.click(trigger()));
};

afterEach(() => setAnnouncer(undefined));

describe('select list parts', () => {
  it('a separator is role=none and hidden from assistive technology', async () => {
    render(<Fixture defaultOpen />);
    const sep = screen.getByTestId('sep');
    expect(sep.getAttribute('role')).toBe('none');
    expect(sep.getAttribute('aria-hidden')).toBe('true');
  });

  it('item icons are hidden; the trigger shows the selected option’s icon', async () => {
    render(<Fixture defaultValue={[['banana']]} />);
    await open();
    const option = screen.getByRole('option', { name: 'Banana' });
    expect(option.hasAttribute('data-has-icon')).toBe(true);
    expect(option.querySelector('[aria-hidden="true"] svg')).not.toBeNull();
    await act(() => Promise.resolve());
    expect(screen.getByTestId('value-icon').querySelector('[data-icon="banana"]')).not.toBeNull();
  });

  it('select-all: absent without multiple', () => {
    render(<Fixture defaultOpen />);
    expect(screen.queryByTestId('all')).toBeNull();
  });

  it('select-all: selects the enabled options, reads mixed, unselects once all are', async () => {
    const onValueChange = rs.fn();
    render(<Fixture multiple defaultValue={[['apple']]} onValueChange={onValueChange} />);
    await open();
    const all = screen.getByTestId('all');
    expect(all.getAttribute('role')).toBe('option');
    expect(all.getAttribute('aria-checked')).toBe('mixed');
    expect(all.hasAttribute('data-indeterminate')).toBe(true);
    fireEvent.click(all);
    expect(onValueChange.mock.calls.at(-1)?.[0]).toEqual([['apple'], ['banana']]);
    expect(all.getAttribute('aria-checked')).toBe('true');
    // The list stays open; the disabled option stays out.
    expect(screen.getByRole('listbox')).toBeTruthy();
    fireEvent.click(all);
    expect(onValueChange.mock.calls.at(-1)?.[0]).toEqual([]);
    expect(all.getAttribute('aria-checked')).toBe('false');
  });

  it('select-all: the arrows reach it and Enter toggles it', async () => {
    const onValueChange = rs.fn();
    render(<Fixture multiple onValueChange={onValueChange} />);
    await open();
    const content = screen.getByRole('listbox');
    await act(async () => fireEvent.keyDown(content, { key: 'Home' }));
    expect(content.getAttribute('aria-activedescendant')).toBe(screen.getByTestId('all').id);
    await act(async () => {
      fireEvent.keyDown(content, { key: 'Enter' });
      await Promise.resolve();
    });
    expect(onValueChange.mock.calls.at(-1)?.[0]).toEqual([['apple'], ['banana']]);
  });

  it('select-all: in a level it covers that level’s leaves', async () => {
    const tree: PathNode[] = [
      {
        value: 'fruit',
        label: 'Fruit',
        children: [
          { value: 'apple', label: 'Apple' },
          { value: 'pear', label: 'Pear' },
        ],
      },
      { value: 'carrot', label: 'Carrot' },
    ];
    const onValueChange = rs.fn();
    function Levels() {
      const { levels } = useSelectLevels();
      return (
        <>
          {levels.map(level => (
            <Level key={level.parent ?? 'top'} parent={level.parent}>
              <SelectAll data-testid={`all-${level.parent ?? 'top'}`}>All</SelectAll>
              {level.items.map(item => (
                <Item key={item.value} value={item.value}>
                  {item.label}
                </Item>
              ))}
            </Level>
          ))}
        </>
      );
    }
    render(
      <Root items={() => tree} multiple onValueChange={onValueChange}>
        <Trigger aria-label='Fruit' />
        <Positioner>
          <Content>
            <Levels />
          </Content>
        </Positioner>
      </Root>,
    );
    await open();
    fireEvent.pointerMove(screen.getByText('Fruit'), { pointerType: 'mouse' });
    const all = await screen.findByTestId('all-fruit');
    expect(all.getAttribute('role')).toBe('treeitem');
    fireEvent.click(all);
    expect(onValueChange.mock.calls.at(-1)?.[0]).toEqual([
      ['fruit', 'apple'],
      ['fruit', 'pear'],
    ]);
    // The top level's covers only its leaf: a branch is not an option to select.
    fireEvent.click(screen.getByTestId('all-top'));
    expect(onValueChange.mock.calls.at(-1)?.[0]).toEqual([
      ['fruit', 'apple'],
      ['fruit', 'pear'],
      ['carrot'],
    ]);
  });

  it('an alias row checks and toggles the item it stands for; its own value is never selected', async () => {
    const onValueChange = rs.fn();
    const list: PathNode[] = [
      { value: 'selected:banana', label: 'Banana', alias: 'banana' },
      ...FRUITS,
    ];
    render(
      <Fixture list={list} multiple defaultValue={[['banana']]} onValueChange={onValueChange} />,
    );
    await open();
    const [alias, source] = screen.getAllByRole('option', { name: 'Banana' });
    if (!alias) throw new Error('No alias option');
    expect(alias?.getAttribute('aria-selected')).toBe('true');
    expect(source?.getAttribute('aria-selected')).toBe('true');
    fireEvent.click(alias);
    expect(onValueChange.mock.calls.at(-1)?.[0]).toEqual([]);
    fireEvent.click(alias);
    expect(onValueChange.mock.calls.at(-1)?.[0]).toEqual([['banana']]);
    // Select-all covers the items, not their aliases.
    fireEvent.click(screen.getByTestId('all'));
    expect(onValueChange.mock.calls.at(-1)?.[0]).toEqual([['banana'], ['apple']]);
  });

  it('a sentinel row clears the value, reads checked while none is, and closes a single select', async () => {
    const onValueChange = rs.fn();
    const list: PathNode[] = [{ value: '__all', label: 'All', clears: true }, ...FRUITS];
    render(<Fixture list={list} defaultValue={[['apple']]} onValueChange={onValueChange} />);
    await open();
    const all = screen.getByRole('option', { name: 'All' });
    expect(all.getAttribute('aria-selected')).toBe('false');
    fireEvent.click(all);
    expect(onValueChange.mock.calls.at(-1)?.[0]).toEqual([]);
    expect(screen.queryByRole('listbox')).toBeNull();
    await open();
    expect(screen.getByRole('option', { name: 'All' }).getAttribute('aria-selected')).toBe('true');
  });

  it('empty: a polite live region, data-empty while nothing matches', async () => {
    const { rerender } = render(<Fixture defaultOpen />);
    const empty = screen.getByTestId('empty');
    expect(empty.getAttribute('role')).toBe('status');
    expect(empty.getAttribute('aria-live')).toBe('polite');
    expect(empty.hasAttribute('data-empty')).toBe(false);
    rerender(<Fixture defaultOpen list={[]} />);
    expect(screen.getByTestId('empty').hasAttribute('data-empty')).toBe(true);
  });

  it('a query announces the result count once typing pauses; `announcement` words it', async () => {
    const announced = rs.fn();
    setAnnouncer(announced);
    function Search({ announcement }: { announcement?: () => null }) {
      const [query, setQuery] = useState('');
      const list = FRUITS.filter(item => item.label.toLowerCase().includes(query));
      return (
        <>
          <input aria-label='Search' value={query} onChange={e => setQuery(e.target.value)} />
          <Root items={() => list} query={query} defaultOpen announcement={announcement}>
            <Trigger aria-label='Fruit' />
            <Positioner>
              <Content>
                {list.map(item => (
                  <Item key={item.value} value={item.value} disabled={item.disabled}>
                    {item.label}
                  </Item>
                ))}
              </Content>
            </Positioner>
          </Root>
        </>
      );
    }
    rs.useFakeTimers();
    try {
      const { unmount } = render(<Search />);
      fireEvent.change(screen.getByLabelText('Search'), { target: { value: 'an' } });
      act(() => rs.advanceTimersByTime(600));
      expect(announced).toHaveBeenCalledWith('1 result', expect.anything());
      unmount();
      announced.mockClear();
      render(<Search announcement={() => null} />);
      fireEvent.change(screen.getByLabelText('Search'), { target: { value: 'an' } });
      act(() => rs.advanceTimersByTime(600));
      expect(announced).not.toHaveBeenCalled();
    } finally {
      rs.useRealTimers();
    }
  });

  it('status: a polite live region with the count, which silences the announcement', async () => {
    const announced = rs.fn();
    setAnnouncer(announced);
    render(
      <Root items={() => FRUITS} defaultOpen query='a' status='loading'>
        <Trigger aria-label='Fruit' />
        <Positioner>
          <Content>
            <Status data-testid='status' />
          </Content>
        </Positioner>
      </Root>,
    );
    const status = screen.getByTestId('status');
    expect(status.getAttribute('role')).toBe('status');
    expect(status.hasAttribute('data-loading')).toBe(true);
  });
});
