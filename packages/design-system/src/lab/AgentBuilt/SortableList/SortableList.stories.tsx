import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  SortableList,
  type SortableListChangeDetails,
  SortableListHandle,
  SortableListItem,
} from './index';

const meta = {
  title: 'Behaviors/Lab/Agent-built/SortableList',
  component: SortableList,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A list people reorder: a listbox of options, moved with Alt+ArrowUp/Down or dragged by their handle. An agent with no prior context built it from the shipped `@wallarm-org/behaviors` docs and the DS recipes: a `sortableList` primitive owns the order, roving focus keeps one tab stop, and each move is announced as "<label>, position N of M". A drag floats a copy of the row under the pointer, keeps the row as a dashed slot where it would drop while the others slide aside, and flies the copy into place; Escape puts it back. Plain arrows, Home and End move focus only. In an uncontrolled list the root renders its children in state order.',
      },
    },
  },
} satisfies Meta<typeof SortableList>;

export default meta;

const RULES = [
  { id: 'allowlist', label: 'Allowlist trusted IPs' },
  { id: 'rate', label: 'Rate limit login' },
  { id: 'sqli', label: 'Block SQL injection' },
  { id: 'xss', label: 'Block cross-site scripting' },
  { id: 'deny', label: 'Deny by default' },
];
const LABELS = Object.fromEntries(RULES.map(rule => [rule.id, rule.label]));

/** Rule priority: the order outside the list is the order the rules run in. */
export const Basic: StoryFn<typeof meta> = () => {
  const [order, setOrder] = useState(RULES.map(rule => rule.id));
  const [last, setLast] = useState('');
  const handleValueChange = (next: string[], details: SortableListChangeDetails) => {
    setOrder(next);
    setLast(`${details.item ?? ''} by ${details.reason}`);
  };
  return (
    <div className='flex w-320 flex-col gap-12'>
      <SortableList
        aria-label='Rule priority'
        value={order}
        onValueChange={handleValueChange}
        data-testid='sortable-list'
      >
        {order.map(id => (
          <SortableListItem key={id} value={id}>
            <SortableListHandle />
            {LABELS[id]}
          </SortableListItem>
        ))}
      </SortableList>
      <p className='text-sm text-text-secondary' data-testid='sortable-list--value'>
        Runs: {order.map(id => LABELS[id]).join(' → ')}
        {last && ` (moved ${last})`}
      </p>
    </div>
  );
};

/** Uncontrolled: `defaultValue` sets the order and the list reorders the items it was given. */
export const Uncontrolled: StoryFn<typeof meta> = () => (
  <div className='w-320'>
    <SortableList
      aria-label='Rule priority'
      defaultValue={['deny', 'sqli', 'allowlist', 'rate', 'xss']}
      data-testid='sortable-list'
    >
      {RULES.map(rule => (
        <SortableListItem key={rule.id} value={rule.id}>
          <SortableListHandle />
          {rule.label}
        </SortableListItem>
      ))}
    </SortableList>
  </div>
);

/** Disabled: focus still moves, nothing reorders and the handles do not drag. */
export const Disabled: StoryFn<typeof meta> = () => (
  <div className='w-320'>
    <SortableList
      aria-label='Rule priority'
      defaultValue={RULES.map(rule => rule.id)}
      disabled
      data-testid='sortable-list'
    >
      {RULES.map(rule => (
        <SortableListItem key={rule.id} value={rule.id}>
          <SortableListHandle />
          {rule.label}
        </SortableListItem>
      ))}
    </SortableList>
  </div>
);

/** No handles: items move by keyboard only. */
export const KeyboardOnly: StoryFn<typeof meta> = () => (
  <div className='w-320'>
    <SortableList
      aria-label='Rule priority'
      defaultValue={RULES.map(rule => rule.id)}
      data-testid='sortable-list'
    >
      {RULES.map(rule => (
        <SortableListItem key={rule.id} value={rule.id}>
          {rule.label}
        </SortableListItem>
      ))}
    </SortableList>
  </div>
);
