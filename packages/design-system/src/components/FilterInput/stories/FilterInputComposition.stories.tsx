import type React from 'react';
import { useState } from 'react';

import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { fn } from 'storybook/test';

import { Skeleton } from '../../Skeleton';
import { FilterInput } from '../FilterInput';
import type { ExprNode, FieldMetadata } from '../types';
import { attackFields } from './attackFieldsFixture';
import { backendFieldsToMetadata, realBackendFields } from './backendFieldsFixture';

const onFilterChange = fn().mockName('onFilterChange');

const DESCRIPTION = [
  'The same `FilterInput` at production scale — the attack-vectors schema as the backend actually serves it, mapped through `backendFieldsToMetadata`.',
  'Come here to see the pattern hold up against fifty fields and hundred-entry option lists; the `FilterInput` page beside it shows the individual behaviours one at a time.',
].join(' ');

const meta = {
  title: 'Inputs/FilterInput/Composition',
  component: FilterInput,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: DESCRIPTION,
      },
    },
  },
  decorators: [
    (Story: React.ComponentType) => (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem' }}>
        <div style={{ width: '100%', maxWidth: 960 }}>
          <Story />
        </div>
      </div>
    ),
  ],
  tags: ['autodocs'],
} satisfies Meta<typeof FilterInput>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The raw backend payload rendered as-is: around fifty fields, a hundred-plus application list, and the paired context-parameter field — the breadth the pattern has to survive. */
export const Default: Story = {
  render: () => {
    const [expression, setExpression] = useState<ExprNode | null>(null);

    const fields = realBackendFields.map(backendFieldsToMetadata);

    return (
      <>
        <FilterInput
          data-testid='filter-input'
          fields={fields}
          value={expression}
          onChange={setExpression}
          placeholder='Filter attacks...'
          showKeyboardHint
        />

        {/* Debug output */}
        {expression && (
          <div className='mt-16 rounded-8 border border-border-primary bg-bg-light-primary p-8 font-mono text-xs text-text-secondary'>
            <pre>{JSON.stringify(expression, null, 2)}</pre>
          </div>
        )}
      </>
    );
  },
};

/** With `strictValues: false` everywhere, option lists become suggestions and any typed value commits, which is how the Attacks page treats the schema. Type checks and explicit `validate` callbacks still apply. */
export const SuggestionsOnly: Story = {
  render: () => {
    const [expression, setExpression] = useState<ExprNode | null>(null);

    const suggestionFields: FieldMetadata[] = attackFields.map(field => ({
      ...field,
      strictValues: false,
    }));

    return (
      <>
        <FilterInput
          data-testid='filter-input'
          fields={suggestionFields}
          value={expression}
          onChange={setExpression}
          placeholder='Type to filter — options are suggestions, free text allowed...'
          showKeyboardHint
        />

        {expression && (
          <div className='mt-16 rounded-8 border border-border-primary bg-bg-light-primary p-8 font-mono text-xs text-text-secondary'>
            <pre>{JSON.stringify(expression, null, 2)}</pre>
          </div>
        )}
      </>
    );
  },
};

/** Two fields, to show the same component scales down — though at this size a pair of `Select`s is usually the better answer. */
export const Simple: Story = {
  render: () => {
    const [expression, setExpression] = useState<ExprNode | null>(null);

    const simpleFields: FieldMetadata[] = [
      {
        name: 'status',
        label: 'Status',
        type: 'enum',
        values: [
          { value: 'active', label: 'Active' },
          { value: 'pending', label: 'Pending' },
          { value: 'archived', label: 'Archived' },
        ],
      },
      {
        name: 'priority',
        label: 'Priority',
        type: 'integer',
        values: [
          { value: 1, label: 'Low' },
          { value: 5, label: 'Medium' },
          { value: 10, label: 'High' },
        ],
      },
    ];

    return (
      <>
        <FilterInput
          data-testid='filter-input'
          fields={simpleFields}
          value={expression}
          onChange={expr => {
            onFilterChange(expr);
            setExpression(expr);
          }}
          placeholder='Filter items...'
        />

        {expression && (
          <div className='mt-16 rounded-8 border border-border-primary bg-bg-light-primary p-8 font-mono text-xs text-text-secondary'>
            <pre data-testid='expression-debug'>{JSON.stringify(expression, null, 2)}</pre>
          </div>
        )}
      </>
    );
  },
};

/** The schema arriving from a fetch: until `fields` exists there is nothing to filter by, so the input waits behind a placeholder block. */
export const BackendIntegration: Story = {
  render: () => {
    const [metadata, setMetadata] = useState<FieldMetadata[] | null>(null);
    const [expression, setExpression] = useState<ExprNode | null>(null);

    // Simulate fetching metadata from backend
    useState(() => {
      // In real app: fetch('/api/security/query-metadata')
      setTimeout(() => {
        setMetadata(attackFields);
      }, 100);
    });

    if (!metadata) {
      return <Skeleton width='100%' height='40px' />;
    }

    return (
      <FilterInput
        data-testid='filter-input'
        fields={metadata}
        value={expression}
        onChange={setExpression}
        placeholder='Loading metadata from backend...'
      />
    );
  },
};
