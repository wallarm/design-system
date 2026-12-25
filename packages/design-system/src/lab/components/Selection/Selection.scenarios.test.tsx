// The scenarios of components/Selection/Selection.e2e.ts and
// components/Selection/SelectionActionBar/SelectionActionBar.e2e.ts on the lab stories, under the same
// titles (R364). The DS e2e clicks the label; jsdom clicks the input it labels.
import { describe, expect, it } from '@rstest/core';
import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { defined, query } from '../../testing/dom';
import { renderStory } from '../../testing/labStory';
import * as Stories from './Selection.stories';

const inputs = () =>
  screen.getAllByTestId('selection--item').map(item => query(item, 'input', HTMLInputElement));
const labels = () =>
  screen.getAllByTestId('selection--item').map(item => query(item, 'label', HTMLElement));
const state = (label: HTMLElement) => label.getAttribute('data-state');
const bar = () => screen.queryByTestId('selection-action-bar');
const count = () => screen.getByTestId('bulk-count');

describe('Selection', () => {
  it('Should toggle selection when checkbox is clicked', async () => {
    renderStory(Stories.Default);
    await userEvent.click(defined(inputs()[0]));
    expect(state(defined(labels()[0]))).toBe('checked');
    await userEvent.click(defined(inputs()[0]));
    expect(state(defined(labels()[0]))).toBe('unchecked');
  });

  it('Should select all when SelectionAll is clicked', async () => {
    renderStory(Stories.WithSelectAll);
    await userEvent.click(within(screen.getByTestId('selection--all')).getByRole('checkbox'));
    expect(labels().map(state)).toEqual(labels().map(() => 'checked'));
  });

  it('Should clear selection via Clear link in bulk bar', async () => {
    renderStory(Stories.Default);
    await userEvent.click(defined(inputs()[0]));
    await userEvent.click(within(screen.getByTestId('selection--action-bar')).getByText('Clear'));
    expect(state(defined(labels()[0]))).toBe('unchecked');
    expect(screen.queryByTestId('selection--action-bar')).toBeNull();
  });

  it('Should select range when shift-clicking', async () => {
    renderStory(Stories.RangeSelection);
    await userEvent.click(defined(inputs()[0]));
    fireEvent.click(defined(labels()[2]), { shiftKey: true });
    expect(labels().slice(0, 3).map(state)).toEqual(['checked', 'checked', 'checked']);
  });

  it('Should not toggle disabled items', () => {
    renderStory(Stories.WithDisabled);
    expect(labels().at(-1)).toHaveAttribute('data-disabled', '');
  });

  it('Should expose toolbar role on bulk bar', async () => {
    renderStory(Stories.Default);
    await userEvent.click(defined(inputs()[0]));
    expect(screen.getByRole('toolbar', { name: 'Bulk actions' })).toBeVisible();
  });

  it('Should toggle via keyboard Space on a checkbox', async () => {
    renderStory(Stories.Default);
    defined(inputs()[0]).focus();
    await userEvent.keyboard(' ');
    expect(state(defined(labels()[0]))).toBe('checked');
  });

  it('Should expose mixed aria state on indeterminate SelectionAll', async () => {
    renderStory(Stories.WithSelectAll);
    await userEvent.click(defined(inputs()[0]));
    expect(screen.getByTestId('selection--all')).toHaveAttribute('data-state', 'indeterminate');
  });
});

describe('SelectionActionBar', () => {
  const pick = (at: number) => userEvent.click(defined(inputs()[at]));

  it('Should remain hidden until at least one item is selected', async () => {
    renderStory(Stories.CompoundActionBar);
    expect(bar()).toBeNull();
    await pick(0);
    expect(bar()).toBeVisible();
  });

  it('Should reflect the selected count in the consumer-wired summary', async () => {
    renderStory(Stories.CompoundActionBar);
    await pick(0);
    expect(count()).toHaveTextContent('1 selected');
    await pick(1);
    expect(count()).toHaveTextContent('2 selected');
  });

  it('Should select every enabled item when Select all is clicked', async () => {
    renderStory(Stories.CompoundActionBar);
    await pick(0);
    await userEvent.click(screen.getByTestId('bulk-select-all'));
    expect(labels().map(state)).toEqual(labels().map(() => 'checked'));
    expect(count()).toHaveTextContent(`${labels().length} selected`);
  });

  it('Should disable Select all once everything is selected', async () => {
    renderStory(Stories.CompoundActionBar);
    await pick(0);
    await userEvent.click(screen.getByTestId('bulk-select-all'));
    expect(screen.getByTestId('bulk-select-all')).toBeDisabled();
  });

  it('Should clear selection and hide the bar when Clear is clicked', async () => {
    renderStory(Stories.CompoundActionBar);
    await pick(0);
    await pick(1);
    expect(count()).toHaveTextContent('2 selected');
    await userEvent.click(screen.getByTestId('bulk-clear'));
    expect(bar()).toBeNull();
    expect(labels().map(state)).toEqual(labels().map(() => 'unchecked'));
  });

  it('Should fire the consumer action button when clicked', async () => {
    renderStory(Stories.CompoundActionBar);
    const before = labels().length;
    await pick(0);
    expect(bar()).toHaveAttribute('data-state', 'open');
    await userEvent.click(screen.getByTestId('bulk-delete'));
    expect(labels()).toHaveLength(before - 1);
    expect(bar()).toBeNull();
  });

  it('Should hoist the consumer summary into the summary slot, not the actions row', async () => {
    renderStory(Stories.CompoundActionBar);
    await pick(0);
    const summary = within(defined(bar())).getByTestId('bulk-summary');
    expect(summary).toHaveTextContent('Select all');
    expect(summary).toHaveTextContent('Clear');
    expect(within(summary).queryByTestId('bulk-delete')).toBeNull();
  });

  it('Should expose the toolbar role with a default accessible name', async () => {
    renderStory(Stories.CompoundActionBar);
    await pick(0);
    expect(screen.getByRole('toolbar', { name: 'Bulk actions' })).toBeVisible();
  });

  it('Should land data-analytics-id on the real button elements', async () => {
    renderStory(Stories.CompoundActionBar);
    await pick(0);
    expect(screen.getByTestId('bulk-select-all').tagName).toBe('BUTTON');
    expect(screen.getByTestId('bulk-select-all')).toHaveAttribute(
      'data-analytics-id',
      'BULK_SELECT_ALL',
    );
    expect(screen.getByTestId('bulk-clear')).toHaveAttribute('data-analytics-id', 'BULK_CLEAR');
    expect(screen.getByTestId('bulk-delete')).toHaveAttribute('data-analytics-id', 'BULK_DELETE');
  });

  it('Should activate Select all via keyboard Enter', async () => {
    renderStory(Stories.CompoundActionBar);
    await pick(0);
    screen.getByTestId('bulk-select-all').focus();
    await userEvent.keyboard('{Enter}');
    expect(labels().map(state)).toEqual(labels().map(() => 'checked'));
  });

  it('Should activate Clear via keyboard Space', async () => {
    renderStory(Stories.CompoundActionBar);
    await pick(0);
    screen.getByTestId('bulk-clear').focus();
    await userEvent.keyboard(' ');
    expect(bar()).toBeNull();
  });
});
