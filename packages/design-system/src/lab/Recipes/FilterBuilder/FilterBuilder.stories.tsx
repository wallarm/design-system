import { useState } from 'react';

import {
  type FilterField,
  filterCodec,
  filterToken,
  type Token,
  type TokenInputValue,
  type TriggerDefinition,
  toText,
} from '@wallarm-org/behaviors';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { X } from '../../../icons';
// The story is named after the component, so the root comes in under another name.
import {
  FilterBuilderEditor,
  FilterBuilderLabel,
  FilterBuilderMenu,
  FilterBuilderMenuEmpty,
  FilterBuilderMenuList,
  FilterBuilderQuery,
  FilterBuilder as FilterBuilderRoot,
  FilterBuilderToken,
  FilterBuilderTokenRemove,
} from './index';

const meta = {
  title: 'Behaviors/Recipes/FilterBuilder',
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A filter field (`tokenInput` with `filterCodec`) that takes typed, pasted and picked filters. `/` opens a menu (`triggerMenu`) that asks for the field, the operator and the value. Enter applies.',
      },
    },
  },
} satisfies Meta<typeof FilterBuilderRoot>;

export default meta;

const COMPARE = ['=', '!=', '>=', '<=', '>', '<'];
const FIELDS: FilterField[] = [
  { name: 'status', label: 'Status', type: 'enum', options: ['active', 'blocked'] },
  {
    name: 'method',
    label: 'Method',
    type: 'enum',
    operators: ['=', '!='],
    options: ['GET', 'POST', 'PUT', 'DELETE'],
  },
  { name: 'code', label: 'Code', type: 'integer', operators: COMPARE },
];
const CODEC = filterCodec(FIELDS);
// Spaces between the parts: a filter picked right after another has none.
const queryText = (value: TokenInputValue) =>
  value
    .map(part => toText([part], CODEC).trim())
    .filter(Boolean)
    .join(' ');

// The menu asks for the operator and the value in turn, then inserts one token.
const TRIGGERS: TriggerDefinition[] = [
  {
    char: '/',
    items: FIELDS.map(({ name, label, operators = ['='], options }) => ({
      value: name,
      label,
      arguments: [
        { name: 'operator', items: [...operators], required: true, allowCustomValue: false },
        { name: 'value', items: options && [...options], required: true },
      ],
    })),
    insert: ({ value: field }, { arguments: { operator = '=', value = '' } }) =>
      filterToken({ field, operator, value }, FIELDS),
  },
];
/** Use for a query people build from fields, by menu, by typing or by pasting one. */
export const FilterBuilder: StoryFn<typeof meta> = () => {
  const [query, setQuery] = useState('');
  const handleSubmit = (value: TokenInputValue) => setQuery(queryText(value));

  return (
    <FilterBuilderRoot
      codec={CODEC}
      onSubmit={handleSubmit}
      renderToken={(token: Token) => (
        <FilterBuilderToken value={token.id ?? token.label}>
          {token.label}
          <FilterBuilderTokenRemove>
            <X size='sm' />
          </FilterBuilderTokenRemove>
        </FilterBuilderToken>
      )}
      data-testid='filter-builder'
    >
      <FilterBuilderLabel>Filters</FilterBuilderLabel>
      <FilterBuilderEditor
        aria-label='Filters'
        placeholder='Type / for fields, or paste status:active'
        data-analytics-id='filter-builder'
      />
      <FilterBuilderMenu triggers={TRIGGERS}>
        <FilterBuilderMenuEmpty>No matches</FilterBuilderMenuEmpty>
        <FilterBuilderMenuList />
      </FilterBuilderMenu>
      <FilterBuilderQuery>
        {query ? `Showing ${query}` : 'Press Enter to apply the filters'}
      </FilterBuilderQuery>
    </FilterBuilderRoot>
  );
};
