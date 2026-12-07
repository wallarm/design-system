import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import type { TreeItemData, TreeRow } from '@wallarm-org/behaviors';
import { CheckboxTree, CheckboxTreeCheckbox, CheckboxTreeItem, CheckboxTreeToggle } from './index';

const meta = {
  title: 'Behaviors/Lab/Agent-built/CheckboxTree',
  component: CheckboxTree,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A tree of checkboxes: checking a branch checks its leaves, and a branch shows mixed while only some are checked. An agent with no prior context built it from the shipped `@wallarm-org/behaviors` docs and the DS recipes, on the shipped `tree` primitive in flat mode with `checkStrategy="leaf"`. The root takes `items` and a function that renders each row that shows; `value` lists the checked leaves in tree order. One tab stop: arrows move and open, Space checks.',
      },
    },
  },
} satisfies Meta<typeof CheckboxTree>;

export default meta;

const ENDPOINTS: TreeItemData[] = [
  {
    value: 'users',
    label: '/api/users',
    children: [
      { value: 'users-get', label: 'GET /api/users' },
      { value: 'users-post', label: 'POST /api/users' },
      {
        value: 'users-id',
        label: '/api/users/{id}',
        children: [
          { value: 'users-id-get', label: 'GET /api/users/{id}' },
          { value: 'users-id-put', label: 'PUT /api/users/{id}' },
          { value: 'users-id-delete', label: 'DELETE /api/users/{id}' },
        ],
      },
    ],
  },
  {
    value: 'orders',
    label: '/api/orders',
    children: [
      { value: 'orders-get', label: 'GET /api/orders' },
      { value: 'orders-post', label: 'POST /api/orders' },
    ],
  },
  { value: 'health', label: '/health' },
];

const LEGACY: TreeItemData[] = [
  {
    value: 'v1',
    label: '/v1',
    children: [
      { value: 'v1-login', label: 'POST /login' },
      { value: 'v1-export', label: 'GET /export', disabled: true },
    ],
  },
  { value: 'v2', label: '/v2' },
];

const renderRow = (row: TreeRow) => (
  <CheckboxTreeItem key={row.item.value} value={row.item.value}>
    <CheckboxTreeToggle />
    <CheckboxTreeCheckbox />
    {row.item.label}
  </CheckboxTreeItem>
);

/** Pick the endpoints a security policy covers; the leaves it reports are what the policy gets. */
export const Basic: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<string[]>(['users-get', 'health']);
  const handleValueChange = (next: string[]) => setValue(next);
  return (
    <div className='flex w-320 flex-col gap-12'>
      <CheckboxTree
        aria-label='Protected endpoints'
        items={ENDPOINTS}
        value={value}
        onValueChange={handleValueChange}
        defaultExpanded={['users']}
        data-testid='checkbox-tree'
      >
        {renderRow}
      </CheckboxTree>
      <p className='text-sm text-text-secondary' data-testid='checkbox-tree--value'>
        Covered: {value.length ? value.join(', ') : 'none'}
      </p>
    </div>
  );
};

/** Uncontrolled and mixed: some leaves start checked, so their branches show the mixed mark. */
export const Mixed: StoryFn<typeof meta> = () => (
  <div className='w-320'>
    <CheckboxTree
      aria-label='Protected endpoints'
      items={ENDPOINTS}
      defaultValue={['users-id-get', 'orders-get', 'orders-post']}
      defaultExpanded={['users', 'users-id', 'orders']}
      data-testid='checkbox-tree'
    >
      {renderRow}
    </CheckboxTree>
  </div>
);

/** A disabled item, from the data: it neither checks nor follows its branch. */
export const DisabledItem: StoryFn<typeof meta> = () => (
  <div className='w-320'>
    <CheckboxTree
      aria-label='Legacy endpoints'
      items={LEGACY}
      defaultExpanded={['v1']}
      data-testid='checkbox-tree'
    >
      {renderRow}
    </CheckboxTree>
  </div>
);

/** The whole tree disabled: focus still moves, nothing checks. */
export const Disabled: StoryFn<typeof meta> = () => (
  <div className='w-320'>
    <CheckboxTree
      aria-label='Protected endpoints'
      items={ENDPOINTS}
      defaultValue={['users-get']}
      defaultExpanded={['users']}
      disabled
      data-testid='checkbox-tree'
    >
      {renderRow}
    </CheckboxTree>
  </div>
);
