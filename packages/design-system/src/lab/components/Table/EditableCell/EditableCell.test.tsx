// Lab-only checks; the DS tests run unchanged on the twin as `EditableCell.ds.test.tsx`.
import type { FC } from 'react';

import { describe, expect, it, rs } from '@rstest/core';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import * as Ds from '../../../../components/Table/EditableCell';
import { query } from '../../../testing/dom';
import { renderStory } from '../../../testing/labStory';
import { lookParity } from '../../../testing/lookParity';
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle } from '../../Dialog';
import * as LabStories from './EditableCell.stories';
import * as Lab from './index';

const flush = () => act(() => new Promise(resolve => setTimeout(resolve, 0)));

const items = [
  { label: 'Blocked', value: 'Blocked' },
  { label: 'Monitoring', value: 'Monitoring' },
];

// The same row with either side's cells, in a plain table.
const row = (Text: FC<Lab.EditableTextCellProps>, Select: FC<Lab.EditableSelectCellProps>) => (
  <table>
    <tbody>
      <tr>
        <td>
          <Text value='hello' onCommit={rs.fn()} aria-label='Name' data-testid='text' />
        </td>
        <td>
          <Select
            value='Blocked'
            items={items}
            onCommit={rs.fn()}
            aria-label='Status'
            data-testid='status'
          >
            Blocked
          </Select>
        </td>
        <td>
          <Select
            value={null}
            items={items}
            onCommit={rs.fn()}
            placeholder='Pick one'
            aria-label='Category'
          />
        </td>
      </tr>
    </tbody>
  </table>
);

describe('EditableCell (lab)', () => {
  it('Enter starts editing; after Enter and after Escape focus stays on the body, as in the DS', async () => {
    renderStory(LabStories.InlineCellEditing);
    const cell = screen.getByTestId('editable-text-cell');
    act(() => cell.focus());
    await userEvent.keyboard('{Enter}');
    expect(screen.getByTestId('editable-text-cell--input')).toHaveFocus();
    await userEvent.keyboard('{Control>}a{/Control}Renamed{Enter}');
    await flush();
    expect(cell).toHaveTextContent('Renamed');
    expect(document.body).toHaveFocus();

    act(() => cell.focus());
    await userEvent.keyboard('{Enter}{Escape}');
    await flush();
    expect(screen.queryByTestId('editable-text-cell--input')).toBeNull();
    expect(document.body).toHaveFocus();
  });

  it('Space starts editing, as in the DS', async () => {
    render(row(Lab.EditableTextCell, Lab.EditableSelectCell));
    act(() => screen.getByTestId('text').focus());
    await userEvent.keyboard(' ');
    expect(screen.getByTestId('text--input')).toHaveFocus();
  });

  it('F2 and typing a character do not start editing (DS: only Enter or Space)', async () => {
    const onCommit = rs.fn();
    render(<Lab.EditableTextCell value='hello' onCommit={onCommit} data-testid='t' />);
    act(() => screen.getByTestId('t').focus());
    await userEvent.keyboard('{F2}x');
    expect(screen.queryByTestId('t--input')).toBeNull();
    expect(onCommit).not.toHaveBeenCalled();
  });

  it('a consumer preventDefault() in onKeyDown does not stop Enter from editing, as in the DS', async () => {
    render(
      <Lab.EditableTextCell
        value='hello'
        onCommit={rs.fn()}
        data-testid='t'
        onKeyDown={event => event.preventDefault()}
      />,
    );
    act(() => screen.getByTestId('t').focus());
    await userEvent.keyboard('{Enter}');
    expect(screen.getByTestId('t--input')).toHaveFocus();
  });

  it('Escape in the input reverts and closes an enclosing Dialog too, as in the DS', async () => {
    const onOpenChange = rs.fn();
    render(
      <Dialog open onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <Lab.EditableTextCell value='hello' onCommit={rs.fn()} data-testid='t' />
          </DialogBody>
        </DialogContent>
      </Dialog>,
    );
    await flush();
    await userEvent.click(screen.getByTestId('t'));
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByTestId('t--input')).toBeNull();
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false, expect.anything());
  });

  it('commits the picked status from the keyboard and keeps consumer attributes on the trigger', async () => {
    renderStory(LabStories.InlineCellEditing);
    const trigger = query(
      screen.getByTestId('editable-select-cell'),
      '[role=combobox]',
      HTMLElement,
    );
    expect(trigger).toHaveAttribute('aria-label', 'Edit status');
    await userEvent.click(trigger);
    await userEvent.click(screen.getByRole('option', { name: 'Monitoring' }));
    expect(trigger).toHaveTextContent('Monitoring');
  });

  it('keeps data-analytics-id on the select trigger, which has no tabindex, as in the DS', () => {
    render(
      <Lab.EditableSelectCell
        value='Blocked'
        items={items}
        onCommit={rs.fn()}
        data-analytics-id='EDIT_STATUS'
      />,
    );
    expect(screen.getByRole('combobox')).toHaveAttribute('data-analytics-id', 'EDIT_STATUS');
    expect(screen.getByRole('combobox')).not.toHaveAttribute('tabindex');
  });
});

// The lab Select always renders its hidden form select; the DS cell renders none.
const parity = { ignoreSlots: ['select-hidden-select'] };

describe('Look parity with components/Table/EditableCell', () => {
  it('at rest looks the same', async () => {
    expect(
      await lookParity(
        row(Lab.EditableTextCell, Lab.EditableSelectCell),
        row(Ds.EditableTextCell, Ds.EditableSelectCell),
        parity,
      ),
    ).toBe('');
  });

  it('editing the text cell looks the same', async () => {
    const prepare = async () => {
      await userEvent.click(screen.getByTestId('text'));
    };
    expect(
      await lookParity(
        row(Lab.EditableTextCell, Lab.EditableSelectCell),
        row(Ds.EditableTextCell, Ds.EditableSelectCell),
        { ...parity, prepare },
      ),
    ).toBe('');
  });

  it('an open select cell looks the same, its popup aside', async () => {
    const prepare = async () => {
      await userEvent.click(screen.getByRole('combobox', { name: 'Status' }));
      // Ark highlights the picked option as it opens, the lab a frame later (as Ark does).
      await waitFor(() =>
        expect(screen.getByRole('option', { selected: true })).toHaveAttribute('data-highlighted'),
      );
    };
    expect(
      await lookParity(
        row(Lab.EditableTextCell, Lab.EditableSelectCell),
        row(Ds.EditableTextCell, Ds.EditableSelectCell),
        {
          // The popup is the lab Select's (its ScrollArea and highlight), compared in
          // Select.test.tsx; its width moves from the DS positioner's inline style to the content.
          ignoreSlots: [
            ...parity.ignoreSlots,
            'select-content',
            'select-list',
            'select-listbox',
            'select-item-indicator',
            'scroll-area-viewport',
            'scroll-area-content',
            'scroll-area-scrollbar',
            'scroll-area-thumb',
            'scroll-area-corner',
          ],
          prepare,
        },
      ),
    ).toBe('');
  });
});
