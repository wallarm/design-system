import { useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Badge } from '../../../../components/Badge';
import { VStack } from '../../../../components/Stack';
import {
  EditableSelectCell as DsEditableSelectCell,
  EditableTextCell as DsEditableTextCell,
} from '../../../../components/Table/EditableCell';
import type { SelectDataItem } from '../../Select';
import { EDITABLE_CELL_COLUMN_META, EditableSelectCell, EditableTextCell } from './index';

const DESCRIPTION = [
  'The lab editable cells (the behaviors `createInlineEdit` through `useInlineEdit`, and the lab Select) above, today’s `EditableTextCell` / `EditableSelectCell` below, in a plain table, on the same data.',
  'Look and behavior are meant to be the same: the whole cell highlights on hover; click, Enter or Space edits text, Enter or leaving commits, Escape reverts; the select cell is its own trigger.',
  'What differs is markup only: the select cell has the lab Select’s hidden form select and no Ark attributes.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/EditableCell',
  component: EditableTextCell,
  subcomponents: { EditableSelectCell },
  parameters: { layout: 'padded', docs: { description: { component: DESCRIPTION } } },
} satisfies Meta<typeof EditableTextCell>;

export default meta;

type Story = StoryFn<typeof meta>;

const statusItems: SelectDataItem[] = [
  { label: 'Blocked', value: 'Blocked' },
  { label: 'Monitoring', value: 'Monitoring' },
];

const categoryItems: SelectDataItem[] = [
  { label: 'Category A', value: 'a' },
  { label: 'Category B', value: 'b' },
  { label: 'Category C', value: 'c' },
];

const label = 'text-xs text-text-secondary mb-8';
const table = 'w-full table-fixed border-collapse text-sm';
const th = 'border-b border-border-primary px-16 py-8 text-left font-medium text-text-secondary';
const td = 'border-b border-border-primary px-16 py-8';
// The Table's EDITABLE_CELL_COLUMN_META, on a plain <td>.
const editableTd = `border-b border-border-primary ${EDITABLE_CELL_COLUMN_META.cellClassName}`;

/**
 * An object name (text), a status (select with a badge) and a category (select, empty by default,
 * with the consumer's placeholder), in a plain `<table>`: the cells need no Table.
 */
export const InlineCellEditing: Story = () => {
  const [name, setName] = useState('Login endpoint');
  const [status, setStatus] = useState('Blocked');
  const [category, setCategory] = useState('');
  const categoryLabel = categoryItems.find(item => item.value === category)?.label;
  const statusBadge = (
    <Badge
      variant='dotted'
      color={status === 'Blocked' ? 'red' : 'yellow'}
      type='secondary'
      size='medium'
    >
      {status}
    </Badge>
  );

  return (
    <VStack gap={32} align='stretch'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <table className={table}>
          <thead>
            <tr>
              <th className={th}>Source</th>
              <th className={th}>Object name</th>
              <th className={th}>Status</th>
              <th className={th}>Category</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className={td}>10.0.0.1</td>
              <td className={editableTd}>
                <EditableTextCell
                  data-testid='editable-text-cell'
                  value={name}
                  aria-label='Edit object name'
                  onCommit={setName}
                />
              </td>
              <td className={editableTd}>
                <EditableSelectCell
                  data-testid='editable-select-cell'
                  value={status}
                  items={statusItems}
                  aria-label='Edit status'
                  onCommit={setStatus}
                >
                  {statusBadge}
                </EditableSelectCell>
              </td>
              <td className={editableTd}>
                <EditableSelectCell
                  data-testid='editable-category-cell'
                  value={category}
                  items={categoryItems}
                  placeholder='Select'
                  aria-label='Edit category'
                  onCommit={setCategory}
                >
                  {categoryLabel}
                </EditableSelectCell>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <table className={table}>
          <thead>
            <tr>
              <th className={th}>Source</th>
              <th className={th}>Object name</th>
              <th className={th}>Status</th>
              <th className={th}>Category</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className={td}>10.0.0.1</td>
              <td className={editableTd}>
                <DsEditableTextCell
                  data-testid='editable-text-cell'
                  value={name}
                  aria-label='Edit object name'
                  onCommit={setName}
                />
              </td>
              <td className={editableTd}>
                <DsEditableSelectCell
                  data-testid='editable-select-cell'
                  value={status}
                  items={statusItems}
                  aria-label='Edit status'
                  onCommit={setStatus}
                >
                  {statusBadge}
                </DsEditableSelectCell>
              </td>
              <td className={editableTd}>
                <DsEditableSelectCell
                  data-testid='editable-category-cell'
                  value={category}
                  items={categoryItems}
                  placeholder='Select'
                  aria-label='Edit category'
                  onCommit={setCategory}
                >
                  {categoryLabel}
                </DsEditableSelectCell>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </VStack>
  );
};
