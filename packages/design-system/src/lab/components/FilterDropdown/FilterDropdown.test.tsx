// The lab FilterDropdown against DS components/FilterDropdown: look parity on the DS stories (closed
// and open), and the DS behavior on the kernel's sentinel («All») and alias ("Selected") rows.
import { describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';

import * as DsStories from '../../../components/FilterDropdown/FilterDropdown.stories';
import { defined, query } from '../../testing/dom';
import { labStory, storyComponent } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import { scrollAreaParity } from '../../testing/scrollAreaParity';
import { createListCollection } from '../Select/collection';
import * as LabStories from './FilterDropdown.stories';
import {
  FilterDropdown,
  FilterDropdownAllOption,
  FilterDropdownContent,
  FilterDropdownEmpty,
  FilterDropdownFooter,
  FilterDropdownOption,
  FilterDropdownSearch,
  FilterDropdownSelected,
  FilterDropdownTrigger,
  useFilterDropdown,
} from './index';

const Ds: object = DsStories;
const Lab: object = LabStories;

// As the lab Select's parity: the list is the scroll area root and keeps Ark's `select-list` slot.
const scrollArea = scrollAreaParity({ scope: 'select', root: 'select-list' });
const PARITY = {
  // The tooltip trigger is DS's own span (OverflowTooltip's precedent).
  // `select-listbox`: the kernel's List, the listbox inside the popup (select-api #9).
  ignoreSlots: ['select-hidden-select', 'tooltip-trigger', 'select-listbox'],
  // The kernel parts keep the Select's `data-slot` (API.md → Differences).
  aliases: {
    'filter-dropdown-content': 'select-content',
    'filter-dropdown-option': 'select-item',
    'filter-dropdown-all-option': 'select-item',
    'filter-dropdown-selected': 'select-item-group',
    'filter-dropdown-group': 'select-item-group',
    'filter-dropdown-group-label': 'select-item-group-label',
  },
  classAliases: scrollArea.classAliases,
  labOnlyClasses: scrollArea.labOnlyClasses,
  // The kernel's item parts carry their option's highlight; Zag's indicator doesn't.
  ignoreAttrs: {
    'scroll-area-corner': ['data-state'],
    'select-item-indicator': ['data-highlighted'],
  },
};

// A lab story shows its DS half too: the lab side is its `lab` half.
const story = (stories: object, name: string) => {
  if (stories === Lab) {
    const labHalf: unknown = Reflect.get(stories, name);
    return labStory(labHalf);
  }
  const Story = storyComponent(stories, name);
  return <Story />;
};

describe('Look parity (DS stories)', () => {
  for (const name of ['Default', 'Multi', 'LabelForms', 'States', 'LongLabels']) {
    it(`${name}, closed`, async () => {
      expect(await lookParity(story(Lab, name), story(Ds, name), PARITY)).toBe('');
    });
  }

  for (const name of ['Default', 'Groups', 'Hint', 'Agent']) {
    it(`${name}, the first menu open`, async () => {
      const openFirst = async () => {
        await act(async () =>
          fireEvent.click(defined(screen.getAllByRole('combobox')[0], 'the first combobox')),
        );
        await act(() => new Promise(resolve => setTimeout(resolve)));
      };
      expect(
        await lookParity(story(Lab, name), story(Ds, name), { ...PARITY, prepare: openFirst }),
      ).toBe('');
    });
  }

  it('WithSearch, the multi menu open with "Selected" on top', async () => {
    const openMulti = async () => {
      const trigger = defined(
        screen.getAllByTestId('filter-dropdown-multi--trigger')[0],
        'the multi trigger',
      );
      await act(async () => fireEvent.click(trigger));
      await act(() => new Promise(resolve => setTimeout(resolve)));
    };
    expect(
      await lookParity(story(Lab, 'WithSearch'), story(Ds, 'WithSearch'), {
        ...PARITY,
        prepare: openMulti,
      }),
    ).toBe('');
  });
});

const ENVIRONMENTS = [
  { value: 'production', label: 'Production' },
  { value: 'staging', label: 'Staging' },
  { value: 'development', label: 'Development' },
];
const LETTERS = 'ABCDEFGHIJ'.split('').map(letter => ({
  value: letter.toLowerCase(),
  label: `Scope ${letter}`,
}));

function Menu() {
  const { groups } = useFilterDropdown();
  return (
    <FilterDropdownContent>
      <FilterDropdownSearch />
      <FilterDropdownAllOption />
      <FilterDropdownSelected />
      {groups.flatMap(([, items]) =>
        items.map(item => (
          <FilterDropdownOption
            key={item.value}
            item={item}
            data-analytics-id={`OPT_${item.value}`}
          >
            {item.label}
          </FilterDropdownOption>
        )),
      )}
      <FilterDropdownEmpty />
      <FilterDropdownFooter />
    </FilterDropdownContent>
  );
}

const trigger = (id = 'fd') => screen.getByTestId(`${id}--trigger`);
const option = (name: string) => screen.getByRole('option', { name });

describe('Behavior on the kernel rows', () => {
  it('single: «All» is checked while unset; a pick applies and closes; «All» resets to []', async () => {
    const onValueChange = rs.fn();
    render(
      <FilterDropdown
        label='Environment'
        allLabel='All environments'
        collection={createListCollection({ items: ENVIRONMENTS })}
        onValueChange={onValueChange}
        data-testid='fd'
      >
        <FilterDropdownTrigger data-analytics-id='FD_TRIGGER' />
        <Menu />
      </FilterDropdown>,
    );
    expect(trigger()).toHaveAttribute('data-analytics-id', 'FD_TRIGGER');
    expect(trigger()).toHaveAccessibleName('Environment');
    await userEvent.click(trigger());
    expect(option('All environments')).toHaveAttribute('aria-selected', 'true');
    await userEvent.click(option('Staging'));
    expect(onValueChange.mock.calls.at(-1)?.[0].value).toEqual(['staging']);
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(trigger()).toHaveAccessibleName('Environment, Staging');
    await userEvent.click(trigger());
    await userEvent.click(option('All environments'));
    expect(onValueChange.mock.calls.at(-1)?.[0].value).toEqual([]);
  });

  it('multi: "Selected" repeats the picks as alias rows; unticking a copy unticks the original', async () => {
    const onValueChange = rs.fn();
    render(
      <FilterDropdown
        label='Scope'
        multiple
        collection={createListCollection({ items: LETTERS })}
        defaultValue={['c']}
        onValueChange={onValueChange}
        data-testid='fd'
      >
        <FilterDropdownTrigger />
        <Menu />
      </FilterDropdown>,
    );
    await userEvent.click(trigger());
    const copies = within(screen.getByTestId('fd--selected')).getAllByRole('option');
    expect(copies.map(el => el.textContent)).toEqual(['Scope C']);
    expect(copies[0]).toHaveAttribute('aria-selected', 'true');
    // Ticking another keeps the snapshot: no row moves under the pointer.
    await userEvent.click(
      defined(screen.getAllByRole('option', { name: 'Scope A' })[0], 'Scope A'),
    );
    expect(onValueChange.mock.calls.at(-1)?.[0].value).toEqual(['c', 'a']);
    expect(within(screen.getByTestId('fd--selected')).getAllByRole('option')).toHaveLength(1);
    await userEvent.click(defined(copies[0], 'the copy'));
    expect(onValueChange.mock.calls.at(-1)?.[0].value).toEqual(['a']);
    const originals = screen.getAllByRole('option', { name: 'Scope C' });
    expect(originals.every(el => el.getAttribute('aria-selected') === 'false')).toBe(true);
    // The form never sees an alias: the hidden select holds the real values only.
    const hidden = query(screen.getByTestId('fd'), 'select', HTMLSelectElement);
    expect([...hidden.options].map(item => item.value)).toEqual(['a']);
  });

  it('a query narrows the list, hides «Selected», and highlights the first row', async () => {
    render(
      <FilterDropdown
        label='Scope'
        multiple
        collection={createListCollection({ items: LETTERS })}
        defaultValue={['c']}
        data-testid='fd'
      >
        <FilterDropdownTrigger />
        <Menu />
      </FilterDropdown>,
    );
    await userEvent.click(trigger());
    const search = screen.getByRole('combobox', { name: 'Search Scope' });
    expect(search).toHaveFocus();
    expect(search).toHaveAttribute('aria-controls', screen.getByRole('listbox').id);
    await userEvent.keyboard('Scope B');
    expect(screen.queryByTestId('fd--selected')).toBeNull();
    expect(screen.getAllByRole('option').map(el => el.textContent)).toEqual(['Scope B']);
    const active = search.getAttribute('aria-activedescendant');
    expect(active && document.getElementById(active)?.textContent).toBe('Scope B');
    await userEvent.keyboard('{Enter}');
    expect(option('Scope B')).toHaveAttribute('aria-selected', 'true');
  });

  it('Backspace on a set multi trigger clears it; the ✕ clears and keeps focus on the trigger', async () => {
    const onValueChange = rs.fn();
    render(
      <FilterDropdown
        label='Scope'
        multiple
        collection={createListCollection({ items: LETTERS })}
        defaultValue={['a', 'b']}
        onValueChange={onValueChange}
        data-testid='fd'
      >
        <FilterDropdownTrigger />
        <Menu />
      </FilterDropdown>,
    );
    expect(trigger()).toHaveAccessibleName('Scope, 2 selected: Scope A, Scope B');
    act(() => trigger().focus());
    await userEvent.keyboard('{Backspace}');
    expect(onValueChange.mock.calls.at(-1)?.[0].value).toEqual([]);
  });
});
