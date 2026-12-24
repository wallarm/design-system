import { useState } from 'react';

import { createListCollection } from '@ark-ui/react/collection';
import { describe, expect, it } from '@rstest/core';
import { render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';

import { Checkbox, CheckboxIndicator, CheckboxLabel } from '../Checkbox';
import { DropdownMenu, DropdownMenuContent } from '../DropdownMenu';
import { ValueMenuItem } from '../FilterInput/FilterInputMenu/FilterInputValueMenu/ValueMenuItem';
import {
  Select,
  SelectContent,
  SelectOption,
  SelectOptionIndicator,
  SelectOptionText,
} from '../Select';
import { Selection, SelectionItem } from '../Selection';
import { Checkmark } from './Checkmark';

describe('Persistent choice indicators', () => {
  it('retains both decorative icons across every checkmark state', () => {
    const { rerender } = render(<Checkmark data-testid='checkmark' />);
    const box = screen.getByTestId('checkmark');
    const icons = Array.from(box.querySelectorAll('svg'));
    expect(icons).toHaveLength(2);

    for (const checkedState of [true, 'indeterminate', false] satisfies Array<
      boolean | 'indeterminate'
    >) {
      rerender(<Checkmark data-testid='checkmark' checkedState={checkedState} />);
      expect(box).toHaveAttribute(
        'data-state',
        checkedState === 'indeterminate' ? 'indeterminate' : checkedState ? 'checked' : 'unchecked',
      );
      const currentIcons = box.querySelectorAll('svg');
      icons.forEach((icon, index) => {
        expect(currentIcons[index]).toBe(icon);
        expect(icon).toHaveAttribute('aria-hidden', 'true');
        expect(icon).toHaveAttribute('focusable', 'false');
      });
    }
  });

  it('preserves the checkbox name and mixed state while retaining its icons', async () => {
    render(
      <Checkbox defaultChecked='indeterminate' data-testid='checkbox'>
        <CheckboxIndicator />
        <CheckboxLabel>Include archived</CheckboxLabel>
      </Checkbox>,
    );
    const input = screen.getByRole('checkbox', { name: 'Include archived' });
    const indicator = screen.getByTestId('checkbox--indicator');
    const icons = Array.from(indicator.querySelectorAll('svg'));
    await waitFor(() => expect(input).toBePartiallyChecked());

    await userEvent.click(screen.getByTestId('checkbox'));
    expect(input).toBeChecked();
    await userEvent.click(screen.getByTestId('checkbox'));
    expect(input).not.toBeChecked();
    icons.forEach(icon => expect(indicator).toContainElement(icon));
  });

  it('retains the multi-select checkmark when an option is selected and cleared', async () => {
    const item = { value: 'react', label: 'React' };
    render(
      <Select collection={createListCollection({ items: [item] })} multiple defaultOpen>
        <SelectContent>
          <SelectOption item={item} data-testid='option'>
            <SelectOptionText>React</SelectOptionText>
            <SelectOptionIndicator />
          </SelectOption>
        </SelectContent>
      </Select>,
    );
    const option = await screen.findByTestId('option');
    const icons = Array.from(option.querySelectorAll('svg'));
    expect(icons).toHaveLength(2);
    expect(icons[0]?.parentElement).toHaveAttribute('data-state', 'unchecked');
    await userEvent.click(option);
    expect(icons[0]?.parentElement).toHaveAttribute('data-state', 'checked');
    await userEvent.click(option);
    expect(icons[0]?.parentElement).toHaveAttribute('data-state', 'unchecked');
    icons.forEach(icon => expect(option).toContainElement(icon));
  });

  it('retains the checkmark in a FilterInput multi-value menu as selection changes', async () => {
    const ValueMenu = ({ checked }: { checked: boolean }) => (
      <DropdownMenu defaultOpen data-testid='values'>
        <DropdownMenuContent>
          <ValueMenuItem
            option={{ value: 'get', label: 'GET' }}
            isChecked={checked}
            isPending={false}
            multiSelect
            onSelect={() => undefined}
          />
        </DropdownMenuContent>
      </DropdownMenu>
    );
    const { rerender } = render(<ValueMenu checked={false} />);
    const row = await screen.findByTestId('values--item');
    const icons = Array.from(row.querySelectorAll('svg'));
    expect(icons).toHaveLength(2);
    for (const checked of [true, false]) {
      rerender(<ValueMenu checked={checked} />);
      expect(icons[0]?.parentElement).toHaveAttribute(
        'data-state',
        checked ? 'checked' : 'unchecked',
      );
      icons.forEach(icon => expect(row).toContainElement(icon));
    }
  });

  it('retains the Selection item indicator through selection and clearing', async () => {
    const SelectionHarness = () => {
      const [value, setValue] = useState<string[]>([]);
      return (
        <Selection
          items={[{ id: 'a' }]}
          getItemId={item => item.id}
          value={value}
          onChange={setValue}
          data-testid='selection'
        >
          <SelectionItem itemId='a'>A</SelectionItem>
        </Selection>
      );
    };
    render(<SelectionHarness />);
    const item = screen.getByTestId('selection--item');
    const icons = Array.from(item.querySelectorAll('svg'));
    expect(icons).toHaveLength(2);
    const input = screen.getByRole('checkbox');
    await userEvent.click(input);
    expect(input).toBeChecked();
    expect(icons[0]?.parentElement).toHaveAttribute('data-state', 'checked');
    await userEvent.click(input);
    expect(input).not.toBeChecked();
    expect(icons[0]?.parentElement).toHaveAttribute('data-state', 'unchecked');
    icons.forEach(icon => expect(item).toContainElement(icon));
  });
});
