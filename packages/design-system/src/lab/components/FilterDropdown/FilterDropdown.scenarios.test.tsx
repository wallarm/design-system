// The scenarios of components/FilterDropdown/FilterDropdown.e2e.ts on the lab stories, under the
// same titles (R364).
import { describe, expect, it } from '@rstest/core';
import { act, screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';

import { defined } from '../../testing/dom';
import { renderStory } from '../../testing/labStory';
import * as Stories from './FilterDropdown.stories';

const byId = (id: string) => screen.getByTestId(id);
const settle = () => act(() => new Promise(resolve => setTimeout(resolve)));

describe('Interactions', () => {
  it('Should apply a value and close when an option is picked in single mode', async () => {
    renderStory(Stories.Controlled);
    await userEvent.click(byId('filter-dropdown--trigger'));
    await userEvent.click(
      within(byId('filter-dropdown--content')).getByRole('option', { name: 'Staging' }),
    );
    expect(byId('filter-dropdown--trigger')).toHaveTextContent(/Staging/);
    expect(byId('filter-dropdown-value')).toHaveTextContent('value: ["staging"]');
    expect(screen.queryByTestId('filter-dropdown--content')).toBeNull();
  });

  it('Should reset to unset when the All option is picked', async () => {
    renderStory(Stories.Controlled);
    await userEvent.click(byId('filter-dropdown--trigger'));
    await userEvent.click(byId('filter-dropdown--all-option'));
    expect(byId('filter-dropdown-value')).toHaveTextContent('value: []');
  });

  it('Should clear a multi filter when the clear button is clicked', async () => {
    renderStory(Stories.Multi);
    await userEvent.click(byId('filter-dropdown--clear'));
    expect(screen.queryByTestId('filter-dropdown--clear')).toBeNull();
    expect(byId('filter-dropdown--trigger')).toHaveFocus();
  });

  it('Should narrow the list when a query is typed', async () => {
    renderStory(Stories.WithSearch);
    await userEvent.click(byId('filter-dropdown-single--trigger'));
    const search = within(byId('filter-dropdown-single--search')).getByRole('combobox');
    await userEvent.type(search, 'Scope B');
    expect(within(byId('filter-dropdown-single--content')).getAllByRole('option')).toHaveLength(1);
    await userEvent.clear(search);
    await userEvent.type(search, 'nothing like this');
    expect(byId('filter-dropdown-single--empty')).toBeInTheDocument();
  });

  it('Should stay open and count the values when several options are ticked', async () => {
    renderStory(Stories.Hint);
    const trigger = byId('filter-dropdown--trigger');
    await userEvent.click(trigger);
    const content = byId('filter-dropdown--content');
    await userEvent.click(within(content).getByRole('option', { name: /Lua/ }));
    await userEvent.click(within(content).getByRole('option', { name: /WASM/ }));
    expect(byId('filter-dropdown--content')).toBeInTheDocument();
    expect(trigger).toHaveAccessibleName('Type, 2 selected: Lua, WASM');
  });

  it('Should keep the selected section rows when another option is ticked', async () => {
    renderStory(Stories.WithSearch);
    await userEvent.click(byId('filter-dropdown-multi--trigger'));
    const rows = () => within(byId('filter-dropdown-multi--selected')).getAllByRole('option');
    expect(rows()).toHaveLength(2);
    const [first] = within(byId('filter-dropdown-multi--content')).getAllByRole('option', {
      name: /Scope A/,
    });
    await userEvent.click(defined(first, 'Scope A'));
    expect(rows()).toHaveLength(2);
    expect(byId('filter-dropdown-multi--trigger')).toHaveAccessibleName(/3 selected/);
  });

  it('Should clear all values when the footer clear button is clicked', async () => {
    renderStory(Stories.Multi);
    await userEvent.click(byId('filter-dropdown--trigger'));
    await userEvent.click(byId('filter-dropdown--footer-clear'));
    expect(screen.queryByTestId('filter-dropdown--footer')).toBeNull();
    expect(byId('filter-dropdown--content')).toBeInTheDocument();
    expect(byId('filter-dropdown--trigger')).toHaveAccessibleName('Type');
  });
});

describe('Accessibility', () => {
  it('Should be focusable via Tab key with the clear button after the trigger', async () => {
    renderStory(Stories.Multi);
    act(() => byId('filter-dropdown--trigger').focus());
    await userEvent.tab();
    expect(byId('filter-dropdown--clear')).toHaveFocus();
  });

  it('Should be navigable via arrow keys and Enter from the search', async () => {
    renderStory(Stories.WithSearch);
    const trigger = byId('filter-dropdown-single--trigger');
    await userEvent.click(trigger);
    // Focus moves in once the opened popup is placed, a frame or more after the press.
    await waitFor(() =>
      expect(within(byId('filter-dropdown-single--search')).getByRole('combobox')).toHaveFocus(),
    );
    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(screen.queryByTestId('filter-dropdown-single--content')).toBeNull();
    expect(trigger).toHaveAccessibleName('Scope, Scope A');
  });

  it('Should focus the listbox on open when there is no search', async () => {
    renderStory(Stories.Default);
    await userEvent.click(byId('filter-dropdown--trigger'));
    await waitFor(() => expect(byId('filter-dropdown--listbox')).toHaveFocus());
  });

  it('Should focus the listbox, not the footer, on open with a multi value', async () => {
    renderStory(Stories.Multi);
    await userEvent.click(byId('filter-dropdown--trigger'));
    await waitFor(() => expect(byId('filter-dropdown--listbox')).toHaveFocus());
    expect(byId('filter-dropdown--footer-clear')).toBeInTheDocument();
  });

  it('Should be clearable via Enter key on the focused footer clear button', async () => {
    renderStory(Stories.Multi);
    await userEvent.click(byId('filter-dropdown--trigger'));
    act(() => byId('filter-dropdown--footer-clear').focus());
    await userEvent.keyboard('{Enter}');
    expect(screen.queryByTestId('filter-dropdown--footer')).toBeNull();
    expect(byId('filter-dropdown--content')).toBeInTheDocument();
    expect(byId('filter-dropdown--trigger')).toHaveAccessibleName('Type');
  });

  it('Should be clearable via Backspace key on the focused trigger', async () => {
    renderStory(Stories.Multi);
    const trigger = byId('filter-dropdown--trigger');
    act(() => trigger.focus());
    await userEvent.keyboard('{Backspace}');
    expect(screen.queryByTestId('filter-dropdown--clear')).toBeNull();
    expect(trigger).toHaveAccessibleName('Type');
  });

  it('Should be searchable via keyboard with a space in the query', async () => {
    renderStory(Stories.WithSearch);
    act(() => byId('filter-dropdown-single--trigger').focus());
    await userEvent.keyboard('{Enter}');
    const search = within(byId('filter-dropdown-single--search')).getByRole('combobox');
    await waitFor(() => expect(search).toHaveFocus());
    await userEvent.keyboard('Scope C');
    expect(search).toHaveValue('Scope C');
    await userEvent.keyboard('{Enter}');
    expect(byId('filter-dropdown-single--trigger')).toHaveTextContent(/Scope C/);
  });

  it('Should be closable via Escape key with focus back on the trigger', async () => {
    renderStory(Stories.Default);
    const trigger = byId('filter-dropdown--trigger');
    await userEvent.click(trigger);
    expect(byId('filter-dropdown--content')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await settle();
    expect(screen.queryByTestId('filter-dropdown--content')).toBeNull();
    expect(trigger).toHaveFocus();
  });

  it('Should be announced via a composed accessible name', () => {
    renderStory(Stories.LabelForms);
    expect(byId('multi-many--trigger')).toHaveAccessibleName('Type, 3 selected: Lua, WASM, Plugin');
    expect(byId('single-set--trigger')).toHaveAccessibleName('Type, WASM');
    expect(byId('multi-one--clear')).toHaveAccessibleName('Clear Type');
  });
});
