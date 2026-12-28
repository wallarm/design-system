// What an update to one option costs the others (C21, X-13): a budget of `attrs` calls, and the
// changes that reach an option even though its own state stayed the same.
import type { ReactElement } from 'react';

import { describe, expect, it } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';

import { autocomplete } from '../primitives/autocomplete/autocompletePrimitive';
import { combobox } from '../primitives/combobox/comboboxPrimitive';
import { command } from '../primitives/command/commandPrimitive';
import { listbox } from '../primitives/listbox/listboxPrimitive';
import { menu } from '../primitives/menu/menuPrimitive';
import { select } from '../primitives/select/selectPrimitive';
import { tree } from '../primitives/tree/treePrimitive';
import { keys, settle } from '../testing/input';
import * as Autocomplete from './parts/autocomplete/Autocomplete';
import * as Combobox from './parts/combobox/Combobox';
import * as Command from './parts/command/Command';
import * as Listbox from './parts/listbox/Listbox';
import * as Menu from './parts/menu/Menu';
import * as Select from './parts/select/Select';
import * as Tree from './parts/tree/Tree';

const ROWS = Array.from({ length: 1000 }, (_, index) => ({
  value: `row-${index}`,
  label: `Row ${index}`,
}));
const rows = () => ROWS;

interface List {
  name: string;
  /** The slot whose `attrs` calls count. */
  item: { attrs?(...args: never[]): unknown };
  /** The part that hears the keys. */
  takesKeys: string;
  ui: ReactElement;
}

const LISTS: List[] = [
  {
    name: 'listbox',
    item: listbox.config.slots.item,
    takesKeys: 'row-0',
    ui: (
      <Listbox.Root aria-label='Rows'>
        {ROWS.map(row => (
          <Listbox.Item key={row.value} value={row.value} data-testid={row.value}>
            {row.label}
          </Listbox.Item>
        ))}
      </Listbox.Root>
    ),
  },
  {
    name: 'menu',
    item: menu.config.slots.item,
    takesKeys: 'list',
    ui: (
      <Menu.Root defaultOpen>
        <Menu.Trigger>Rows</Menu.Trigger>
        <Menu.Positioner>
          <Menu.Content data-testid='list'>
            {ROWS.map(row => (
              <Menu.Item key={row.value} value={row.value}>
                {row.label}
              </Menu.Item>
            ))}
          </Menu.Content>
        </Menu.Positioner>
      </Menu.Root>
    ),
  },
  {
    name: 'select',
    item: select.config.slots.item,
    takesKeys: 'list',
    ui: (
      <Select.Root defaultOpen items={rows}>
        <Select.Trigger aria-label='Rows' />
        <Select.Positioner>
          <Select.Content data-testid='list'>
            {ROWS.map(row => (
              <Select.Item key={row.value} value={row.value}>
                {row.label}
              </Select.Item>
            ))}
          </Select.Content>
        </Select.Positioner>
      </Select.Root>
    ),
  },
  {
    name: 'command',
    item: command.config.slots.item,
    takesKeys: 'list',
    ui: (
      <Command.Root>
        <Command.Input aria-label='Search' data-testid='list' />
        <Command.List>
          {ROWS.map(row => (
            <Command.Item key={row.value} value={row.value}>
              {row.label}
            </Command.Item>
          ))}
        </Command.List>
      </Command.Root>
    ),
  },
  {
    name: 'combobox',
    item: combobox.config.slots.item,
    takesKeys: 'list',
    ui: (
      <Combobox.Root defaultOpen>
        <Combobox.Input aria-label='Rows' data-testid='list' />
        <Combobox.Content>
          <Combobox.List>
            {ROWS.map(row => (
              <Combobox.Item key={row.value} value={row.value}>
                {row.label}
              </Combobox.Item>
            ))}
          </Combobox.List>
        </Combobox.Content>
      </Combobox.Root>
    ),
  },
  {
    name: 'autocomplete',
    item: autocomplete.config.slots.item,
    takesKeys: 'list',
    ui: (
      <Autocomplete.Root defaultOpen>
        <Autocomplete.Input aria-label='Rows' data-testid='list' />
        <Autocomplete.Content>
          <Autocomplete.List>
            {ROWS.map(row => (
              <Autocomplete.Item key={row.value} value={row.value}>
                {row.label}
              </Autocomplete.Item>
            ))}
          </Autocomplete.List>
        </Autocomplete.Content>
      </Autocomplete.Root>
    ),
  },
  {
    // Flat mode: a nested tree moves no focus with the arrows.
    name: 'tree',
    item: tree.config.slots.item,
    takesKeys: 'row-0',
    ui: (
      <Tree.Root aria-label='Rows' items={ROWS}>
        {ROWS.map(row => (
          <Tree.Item key={row.value} value={row.value} data-testid={row.value}>
            <Tree.Row>{row.label}</Tree.Row>
          </Tree.Item>
        ))}
      </Tree.Root>
    ),
  },
];

/** Counts the calls of a slot's `attrs` while `run` runs. */
async function attrsCalls(slot: List['item'], run: () => Promise<void>) {
  const own = slot.attrs;
  if (!own) throw new Error('The slot has no attrs');
  let calls = 0;
  slot.attrs = (...args: never[]) => {
    calls += 1;
    return own(...args);
  };
  try {
    await run();
  } finally {
    slot.attrs = own;
  }
  return calls;
}

describe('a list of 1000 options', () => {
  for (const { name, item, takesKeys, ui } of LISTS) {
    it(`${name}: ArrowDown computes only the options it left and reached`, async () => {
      render(ui);
      await act(settle);
      act(() => screen.getByTestId(takesKeys).focus());
      // Highlights an option first, so the counted key leaves one too.
      await act(() => keys(document, ['ArrowDown']));
      await act(settle);
      const before = document.querySelectorAll('[data-highlighted], [tabindex="0"]')[0];
      const calls = await attrsCalls(item, async () => {
        await act(() => keys(document, ['ArrowDown']));
        await act(settle);
      });
      expect(before).toBeTruthy();
      expect(calls).toBeGreaterThan(0);
      // Why 4: the option left and the one reached, each read once more by React as it renders.
      expect(calls).toBeLessThanOrEqual(4);
      // Mounting 1000 listbox options takes seconds in jsdom.
    }, 60_000);
  }
});

describe('what reaches an option whose state stayed the same', () => {
  it("changed ids reach an item whose state didn't change", async () => {
    const ui = (prefix: string) => (
      <Command.Root ids={{ item: key => `${prefix}-${key}` }}>
        <Command.Input aria-label='Search' />
        <Command.List>
          <Command.Item value='a' data-testid='a'>
            A
          </Command.Item>
        </Command.List>
      </Command.Root>
    );
    const { rerender } = render(ui('one'));
    await act(settle);
    expect(screen.getByTestId('a').id).toBe('one-a');
    rerender(ui('two'));
    expect(screen.getByTestId('a').id).toBe('two-a');
  });

  it("an option disabled through the root's items shows it", async () => {
    const ui = (disabled: boolean) => (
      <Select.Root defaultOpen items={() => [{ value: 'a', label: 'A', disabled }]}>
        <Select.Trigger aria-label='Letters' />
        <Select.Positioner>
          <Select.Content>
            <Select.Item value='a' data-testid='a'>
              A
            </Select.Item>
          </Select.Content>
        </Select.Positioner>
      </Select.Root>
    );
    const { rerender } = render(ui(false));
    await act(settle);
    expect(screen.getByTestId('a')).not.toHaveAttribute('aria-disabled');
    rerender(ui(true));
    await act(settle);
    expect(screen.getByTestId('a')).toHaveAttribute('aria-disabled', 'true');
  });

  it("an option added later updates the others' positions", async () => {
    const letter = (value: string, index: number) => (
      <Combobox.Item key={value} value={value} index={index} data-testid={value}>
        {value}
      </Combobox.Item>
    );
    const a = letter('a', 0);
    const ui = (added: boolean) => (
      <Combobox.Root defaultOpen>
        <Combobox.Input aria-label='Letters' />
        <Combobox.Content>
          <Combobox.List>
            {a}
            {added ? letter('b', 1) : null}
          </Combobox.List>
        </Combobox.Content>
      </Combobox.Root>
    );
    const { rerender } = render(ui(false));
    await act(settle);
    expect(screen.getByTestId('a')).toHaveAttribute('aria-setsize', '1');
    rerender(ui(true));
    await act(settle);
    expect(screen.getByTestId('a')).toHaveAttribute('aria-setsize', '2');
  });
});
