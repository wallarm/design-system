// The DS SelectionActionBar suite (components/Selection/SelectionActionBar/SelectionActionBar.test.tsx)
// on the lab twin.
import { useState } from 'react';

import { describe, expect, it, rs, onTestFinished } from '@rstest/core';
import { render, screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';

import {
  ActionBarSelection,
  ActionBarClear,
  ActionBarCount,
  ActionBarSelectAll,
  ActionBarSeparator,
} from '../../../components/ActionBar';
import { HStack } from '../../../components/Stack';
import { Button } from '../Button';
import { Selection, SelectionActionBar, SelectionItem, useSelectionContext } from './index';

const items = [
  { id: 'a', label: 'A' },
  { id: 'b', label: 'B' },
  { id: 'c', label: 'C' },
];

const Harness = ({
  children,
  initial = ['a'],
}: {
  children: React.ReactNode;
  initial?: string[];
}) => {
  const [value, setValue] = useState(initial);
  return (
    <Selection items={items} getItemId={i => i.id} value={value} onChange={setValue}>
      {items.map(item => (
        <SelectionItem key={item.id} itemId={item.id}>
          {item.label}
        </SelectionItem>
      ))}
      {children}
    </Selection>
  );
};

/** Connects ActionBar primitives to Selection context — typical consumer pattern. */
const AnalyticsToolbar = () => {
  const { selectedIds, isAllSelected, selectAll, clear } = useSelectionContext();

  return (
    <SelectionActionBar placement='absolute'>
      <ActionBarSelection data-testid='bulk-summary'>
        <ActionBarCount count={selectedIds.size} />
        <HStack gap={6}>
          <ActionBarSelectAll
            data-testid='bulk-select-all'
            data-analytics-id='BULK_SELECT_ALL'
            onClick={selectAll}
            disabled={isAllSelected}
          />
          <ActionBarSeparator />
          <ActionBarClear data-testid='bulk-clear' data-analytics-id='BULK_CLEAR' onClick={clear} />
        </HStack>
      </ActionBarSelection>
      <Button data-testid='bulk-delete' data-analytics-id='BULK_DELETE'>
        Delete
      </Button>
    </SelectionActionBar>
  );
};

describe('Backward compatibility', () => {
  it('gives the action row one tab stop', async () => {
    const width = rs.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(20);
    const height = rs.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(20);
    onTestFinished(() => {
      width.mockRestore();
      height.mockRestore();
    });
    render(
      <Harness>
        <SelectionActionBar data-testid='bar' placement='absolute'>
          <Button>Delete</Button>
        </SelectionActionBar>
      </Harness>,
    );
    const bar = await screen.findByTestId('bar');
    expect(bar.querySelectorAll('button[tabindex="0"]')).toHaveLength(1);
  });

  it('renders the default Selection-wired summary when no <ActionBarSelection> is passed', () => {
    render(
      <Harness>
        <SelectionActionBar placement='absolute'>
          <Button>Delete</Button>
        </SelectionActionBar>
      </Harness>,
    );

    // Default summary: count + Select all + · + Clear
    expect(within(screen.getByRole('toolbar')).getByText('1 selected')).toBeInTheDocument();
    expect(screen.getByText('Select all')).toBeInTheDocument();
    expect(screen.getByText('Clear')).toBeInTheDocument();
  });

  it('default Select all clicks select all items', async () => {
    render(
      <Harness>
        <SelectionActionBar placement='absolute'>
          <Button>Delete</Button>
        </SelectionActionBar>
      </Harness>,
    );

    expect(within(screen.getByRole('toolbar')).getByText('1 selected')).toBeInTheDocument();
    await userEvent.click(screen.getByText('Select all'));
    expect(within(screen.getByRole('toolbar')).getByText('3 selected')).toBeInTheDocument();
  });

  it('default Clear empties the selection', async () => {
    render(
      <Harness initial={['a', 'b']}>
        <SelectionActionBar placement='absolute'>
          <Button>Delete</Button>
        </SelectionActionBar>
      </Harness>,
    );

    expect(within(screen.getByRole('toolbar')).getByText('2 selected')).toBeInTheDocument();
    await userEvent.click(screen.getByText('Clear'));
    expect(screen.getByRole('status')).toHaveTextContent('Selection cleared');
    // DS's Ark Presence keeps the closed bar mounted, hidden; the lab one unmounts once nothing animates (MIGRATION selection-api #3).
    expect(screen.queryByRole('toolbar')).toBeNull();
  });
});

describe('Analytics composition', () => {
  it('forwards data-analytics-id to ActionBarSelectAll <button>', () => {
    render(
      <Harness>
        <AnalyticsToolbar />
      </Harness>,
    );

    const btn = screen.getByTestId('bulk-select-all');
    expect(btn.tagName).toBe('BUTTON');
    expect(btn).toHaveAttribute('data-analytics-id', 'BULK_SELECT_ALL');
  });

  it('forwards data-analytics-id to ActionBarClear and consumer action button', () => {
    render(
      <Harness>
        <AnalyticsToolbar />
      </Harness>,
    );

    expect(screen.getByTestId('bulk-clear')).toHaveAttribute('data-analytics-id', 'BULK_CLEAR');
    expect(screen.getByTestId('bulk-delete')).toHaveAttribute('data-analytics-id', 'BULK_DELETE');
  });

  it('hoists the consumer <ActionBarSelection> into the summary slot, not the actions HStack', () => {
    render(
      <Harness>
        <AnalyticsToolbar />
      </Harness>,
    );

    const selectAll = screen.getByTestId('bulk-select-all');
    const action = screen.getByTestId('bulk-delete');

    const summary = screen.getByTestId('bulk-summary');
    expect(summary).toContainElement(selectAll);
    expect(summary).not.toContainElement(action);
  });

  it('consumer-wired SelectAll click selects all items', async () => {
    render(
      <Harness>
        <AnalyticsToolbar />
      </Harness>,
    );

    expect(within(screen.getByRole('toolbar')).getByText('1 selected')).toBeInTheDocument();
    await userEvent.click(screen.getByTestId('bulk-select-all'));
    expect(within(screen.getByRole('toolbar')).getByText('3 selected')).toBeInTheDocument();
  });

  it('consumer-wired Clear empties the selection', async () => {
    render(
      <Harness initial={['a', 'b']}>
        <AnalyticsToolbar />
      </Harness>,
    );

    expect(within(screen.getByRole('toolbar')).getByText('2 selected')).toBeInTheDocument();
    await userEvent.click(screen.getByTestId('bulk-clear'));
    expect(screen.getByRole('status')).toHaveTextContent('Selection cleared');
    // DS's Ark Presence keeps the closed bar mounted, hidden; the lab one unmounts once nothing animates (MIGRATION selection-api #3).
    expect(screen.queryByRole('toolbar')).toBeNull();
  });
});
