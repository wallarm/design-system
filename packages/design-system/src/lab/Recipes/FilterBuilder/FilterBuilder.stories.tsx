import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  type FilterField,
  filterCodec,
  filterToken,
  inputHints,
  type Token,
  type TokenInputValue,
  type TriggerDefinition,
  toText,
} from '@wallarm-org/behaviors';
import {
  TokenInputEditor,
  TokenInputRoot,
  TokenInputToken,
  TokenInputTokenRemove,
  TriggerMenuContent,
  TriggerMenuEmpty,
  TriggerMenuList,
  TriggerMenuRoot,
  TriggerMenuStatus,
} from '@wallarm-org/behaviors/react';
import { X } from '../../../icons';
import {
  badgeRecipe,
  cn,
  fieldDescriptionClasses,
  fieldLabelClasses,
  inputRecipe,
  menuItemRecipe,
  menuPanelClasses,
  tagRecipe,
  textareaPaddingRecipe,
} from '../../../recipes';

const meta = {
  title: 'Behaviors Lab/Recipes/FilterBuilder',
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A filter field (`tokenInput` with `filterCodec`) that takes typed, pasted and picked filters. `/` opens a menu (`triggerMenu`) that asks for the field, the operator and the value. Enter applies.',
      },
    },
  },
} satisfies Meta;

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

const editorClasses = cn(
  inputRecipe({ error: false }),
  textareaPaddingRecipe({ size: 'default' }),
  'block h-auto min-h-40 w-full cursor-text leading-24',
  'data-empty:before:text-text-secondary data-empty:before:content-[attr(aria-placeholder)]',
);
const tokenClasses = cn(
  tagRecipe({ disabled: false }),
  badgeRecipe({
    color: 'slate',
    type: 'secondary',
    textVariant: 'default',
    muted: false,
    size: 'medium',
  }),
  'mx-2 gap-2 align-middle data-selected:ring-3 data-selected:ring-focus-primary',
  'data-unresolved:ring-1 data-unresolved:ring-border-danger',
);
// The list hides the items that don't match with `hidden`, which `flex` would override.
const itemClasses = cn(menuItemRecipe({ variant: 'default' }), '[&[hidden]]:hidden');
const itemProps = () => ({ className: itemClasses });

const renderFilter = (token: Token) => (
  <TokenInputToken className={tokenClasses} data-testid={`filter-builder--token-${token.id}`}>
    {token.label}
    <TokenInputTokenRemove
      className='inline-flex cursor-pointer'
      data-testid={`filter-builder--remove-${token.id}`}
    >
      <X size='sm' />
    </TokenInputTokenRemove>
  </TokenInputToken>
);

/** Use for a query people build from fields, by menu, by typing or by pasting one. */
export const FilterBuilder: StoryFn<typeof meta> = () => {
  const [query, setQuery] = useState('');
  const handleSubmit = (value: TokenInputValue) => setQuery(queryText(value));

  return (
    <div
      data-slot='filter-builder'
      data-testid='filter-builder'
      className='flex max-w-640 flex-col gap-4'
    >
      <TokenInputRoot
        codec={CODEC}
        onSubmit={handleSubmit}
        renderToken={renderFilter}
        data-testid='filter-builder--input'
        className='flex flex-col gap-4'
      >
        <span className={fieldLabelClasses}>Filters</span>
        <TokenInputEditor
          {...inputHints('search')}
          aria-label='Filters'
          placeholder='Type / for fields, or paste status:active'
          data-testid='filter-builder--editor'
          data-analytics-id='filter-builder'
          className={editorClasses}
        />
        <TriggerMenuRoot triggers={TRIGGERS} data-testid='filter-builder--menu'>
          <TriggerMenuStatus className='sr-only' />
          <TriggerMenuContent className={cn(menuPanelClasses, 'max-h-240 w-240')}>
            <TriggerMenuEmpty className='text-text-secondary not-empty:px-8 not-empty:py-6'>
              No matches
            </TriggerMenuEmpty>
            <TriggerMenuList itemProps={itemProps} />
          </TriggerMenuContent>
        </TriggerMenuRoot>
      </TokenInputRoot>
      <output data-testid='filter-builder--query' className={fieldDescriptionClasses}>
        {query ? `Showing ${query}` : 'Press Enter to apply the filters'}
      </output>
    </div>
  );
};
