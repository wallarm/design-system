// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// The late-items cases are UI SDK's (packages/react/test/placed-content-late-items.test.tsx), on
// our Listbox and Command with `ListItems` standing in for an `items` option (ours have none,
// R302). Upstream has no list-items test: the rest are ours.
import { StrictMode } from 'react';

import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import type { ListData } from '../collections/listData';
import { ListItems } from './ListItems';
import * as Command from './parts/command/Command';
import * as Listbox from './parts/listbox/Listbox';

const listboxParts = {
  Item: Listbox.Item,
  Group: Listbox.Group,
  GroupLabel: Listbox.GroupLabel,
};
const commandParts = { Item: Command.Item, Group: Command.Group, GroupLabel: Command.GroupLabel };

const fruit: ListData = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
];

afterEach(() => {
  rs.restoreAllMocks();
});

const highlighted = () =>
  (document.querySelector('[data-highlighted]') ?? document.activeElement)?.textContent;

// Placed directly, or inside a component of your own: both end the same way.
function ListboxContent({ items }: { items: ListData }) {
  return <ListItems items={items} parts={listboxParts} />;
}
function CommandContent({ items }: { items: ListData }) {
  return <ListItems items={items} parts={commandParts} />;
}

const cases = [
  {
    name: 'Listbox',
    render: (items: ListData, wrap: boolean) => (
      <Listbox.Root aria-label='Fruit' data-testid='keys'>
        {wrap ? <ListboxContent items={items} /> : <ListItems items={items} parts={listboxParts} />}
      </Listbox.Root>
    ),
    focus: () =>
      screen
        .getAllByRole('option')
        .find(el => el.tabIndex === 0)
        ?.focus(),
  },
  {
    name: 'Command',
    render: (items: ListData, wrap: boolean) => (
      <Command.Root>
        <Command.Input aria-label='Fruit' data-testid='keys' />
        <Command.List>
          {wrap ? (
            <CommandContent items={items} />
          ) : (
            <ListItems items={items} parts={commandParts} />
          )}
        </Command.List>
      </Command.Root>
    ),
    focus: () => screen.getByTestId('keys').focus(),
  },
];

async function arrowDownAfterLateItems(entry: (typeof cases)[number], wrap: boolean) {
  const view = render(entry.render([], wrap));
  view.rerender(entry.render(fruit, wrap));
  entry.focus();
  await userEvent.keyboard('{ArrowDown}');
  const result = { options: screen.getAllByRole('option').length, highlighted: highlighted() };
  view.unmount();
  return result;
}

describe('ListItems', () => {
  for (const entry of cases) {
    it(`${entry.name}: content inside your own component keeps its arrow keys when items arrive after it mounts`, async () => {
      const direct = await arrowDownAfterLateItems(entry, false);
      expect(direct.options).toBe(2);
      expect(direct.highlighted).toMatch(/^(Apple|Banana)$/);
      expect(await arrowDownAfterLateItems(entry, true)).toEqual(direct);
    });
  }

  it('renders options, groups with their labels, and keys options by value', () => {
    const items: ListData = [
      'plain',
      { type: 'group', label: 'Fruit', items: fruit },
      { value: 'off', label: 'Off', disabled: true },
    ];
    const view = render(
      <Listbox.Root aria-label='All' data-testid='list'>
        <ListItems items={items} parts={listboxParts} />
      </Listbox.Root>,
    );
    expect(screen.getAllByRole('option').map(el => el.textContent)).toEqual([
      'plain',
      'Apple',
      'Banana',
      'Off',
    ]);
    expect(screen.getByRole('group', { name: 'Fruit' })).toContainElement(
      screen.getByRole('option', { name: 'Banana' }),
    );
    expect(screen.getByRole('option', { name: 'Off' })).toHaveAttribute('aria-disabled', 'true');
    // A filtered list keeps its options.
    const banana = screen.getByRole('option', { name: 'Banana' });
    view.rerender(
      <Listbox.Root aria-label='All' data-testid='list'>
        <ListItems
          items={[{ type: 'group', label: 'Fruit', items: fruit.slice(1, 2) }]}
          parts={listboxParts}
        />
      </Listbox.Root>,
    );
    expect(screen.getByRole('option', { name: 'Banana' })).toBe(banana);
  });

  it('a separator entry without a Separator part renders nothing', () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(
      <Listbox.Root aria-label='Fruit' data-testid='list'>
        <ListItems items={['apple', { type: 'separator' }, 'banana']} parts={listboxParts} />
      </Listbox.Root>,
    );
    expect(screen.getByTestId('list').children).toHaveLength(2);
    expect(screen.queryByRole('separator')).toBeNull();
    expect(warn).not.toHaveBeenCalled();
  });

  it('a separator entry renders the Separator part when given', () => {
    const Separator = () => <hr data-testid='sep' />;
    render(
      <Listbox.Root aria-label='Fruit'>
        <ListItems
          items={['apple', { type: 'separator' }, 'banana']}
          parts={{ ...listboxParts, Separator }}
        />
      </Listbox.Root>,
    );
    expect(screen.getByTestId('sep')).toBeInTheDocument();
  });

  it('keywords never reach the DOM', () => {
    render(
      <Command.Root data-testid='cmd'>
        <Command.Input aria-label='Search' />
        <Command.List>
          <ListItems
            items={[{ value: 'waf', label: 'Cloud WAF', keywords: ['firewall', 'edge'] }]}
            parts={commandParts}
          />
        </Command.List>
      </Command.Root>,
    );
    const html = screen.getByTestId('cmd').outerHTML;
    expect(html).toContain('Cloud WAF');
    expect(html).not.toMatch(/keywords|firewall/);
  });

  it('malformed data from a model renders what it can and names every bad entry', () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    const error = rs.spyOn(console, 'error').mockImplementation(() => undefined);
    // A model's data breaks the types: valid entries, then broken the way a model breaks them.
    const group = { type: 'group' as const, items: [] };
    Reflect.deleteProperty(group, 'items');
    const two = { value: '2', label: 'Two' };
    Reflect.set(two, 'value', 2);
    const separator = { type: 'separator' as const };
    Reflect.set(separator, 'type', 'seperator');
    const items: ListData = ['a', { value: 'a', label: 'A2' }, group, two, separator];
    expect(() =>
      render(
        <StrictMode>
          <Listbox.Root aria-label='Model'>
            <ListItems items={items} parts={listboxParts} />
          </Listbox.Root>
        </StrictMode>,
      ),
    ).not.toThrow();
    expect(screen.getAllByRole('option').map(el => el.textContent)).toEqual(['a']);
    expect(warn).toHaveBeenCalledTimes(1);
    const text = String(warn.mock.calls[0]?.[0]);
    for (const part of [
      '(WDS-B006)',
      'items[1].value duplicates items[0]',
      'items[2].items is missing',
      'items[3].value must be a string',
      'items[4].type',
    ]) {
      expect(text).toContain(part);
    }
    expect(error).not.toHaveBeenCalled();
  });
});
