import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  type FilterField,
  filterCodec,
  filterToken,
  type Token,
  type TokenInputValue,
  toText,
} from '@wallarm-org/behaviors';
import {
  TokenInputEditor,
  TokenInputFormInput,
  TokenInputRoot,
  TokenInputToken,
  TokenInputTokenRemove,
} from '@wallarm-org/behaviors/react';
import { X } from '../../icons';
import {
  badgeRecipe,
  cn,
  fieldLabelClasses,
  inputRecipe,
  tagRecipe,
  textareaHeightRecipe,
  textareaPaddingRecipe,
} from '../../recipes';

const meta = {
  title: 'Behaviors Lab/Primitives/TokenInput',
  component: TokenInputRoot,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'TokenInput primitive on the behaviors kernel, styled with the DS recipes: a multiline `role="textbox"` editor whose tokens (mentions, files) are atomic. The caret steps over a token in one press; Backspace removes it whole; copy writes `[@label](type:value)` text, which pastes back as tokens. `renderToken` renders each token’s content; without it, tokens show their label. Ctrl/Cmd+Z undoes.',
      },
    },
  },
} satisfies Meta<typeof TokenInputRoot>;

export default meta;

const editorClass = cn(
  inputRecipe({ error: false }),
  textareaPaddingRecipe({ size: 'default' }),
  textareaHeightRecipe({ size: 'default' }),
  'block h-auto w-320 cursor-text leading-24',
  'data-empty:before:text-text-secondary data-empty:before:content-[attr(aria-placeholder)]',
);
const tokenClass = cn(
  tagRecipe({ disabled: false }),
  badgeRecipe({
    color: 'slate',
    type: 'secondary',
    textVariant: 'default',
    muted: false,
    size: 'medium',
  }),
  'mx-2 gap-2 align-middle data-selected:ring-3 data-selected:ring-focus-primary',
);

const MENTIONS: TokenInputValue = [
  'Ask ',
  { type: 'mention', value: 'ada', label: 'Ada' },
  ' to review ',
  { type: 'file', value: 'rules/waf.yaml', label: 'waf.yaml' },
];

const renderMention = (token: Token) => (
  <TokenInputToken className={tokenClass}>
    {token.type === 'mention' ? '@' : ''}
    {token.label}
    <TokenInputTokenRemove className='inline-flex cursor-pointer'>
      <X size='sm' />
    </TokenInputTokenRemove>
  </TokenInputToken>
);

export const Mentions: StoryFn<typeof meta> = () => (
  <TokenInputRoot
    data-testid='token-input'
    defaultValue={MENTIONS}
    renderToken={renderMention}
    className='flex flex-col gap-4'
  >
    <span className={fieldLabelClasses}>Prompt</span>
    <TokenInputEditor aria-label='Prompt' placeholder='Ask anything…' className={editorClass} />
  </TokenInputRoot>
);

export const Submit: StoryFn<typeof meta> = () => {
  const [sent, setSent] = useState('');
  const onSubmit = (value: TokenInputValue) => setSent(toText(value));
  return (
    <TokenInputRoot
      data-testid='token-input'
      submitShortcut='mod+enter'
      onSubmit={onSubmit}
      renderToken={renderMention}
      className='flex flex-col gap-4'
    >
      <span className={fieldLabelClasses}>Message (Ctrl/Cmd+Enter sends, Enter adds a line)</span>
      <TokenInputEditor
        aria-label='Message'
        placeholder='Write a message…'
        className={editorClass}
      />
      <TokenInputFormInput />
      <output data-testid='token-input-sent' className='text-sm text-text-secondary'>
        {sent ? `Sent: ${sent}` : 'Nothing sent yet'}
      </output>
    </TokenInputRoot>
  );
};

const FILTER_FIELDS: FilterField[] = [
  { name: 'status', label: 'Status', type: 'enum', options: ['active', 'blocked'] },
  { name: 'code', label: 'Code', type: 'integer', operators: ['=', '!=', '>', '<'] },
  { name: 'method', label: 'Method', type: 'string', operators: ['=', '!='] },
];
const FILTER_CODEC = filterCodec(FILTER_FIELDS);
const FILTERS: TokenInputValue = [
  filterToken({ field: 'status', operator: '=', value: 'active' }, FILTER_FIELDS),
  ' ',
  filterToken({ field: 'code', operator: '>', value: 'abc' }, FILTER_FIELDS),
  ' ',
];
const filterTokenClass = cn(
  tokenClass,
  'data-unresolved:ring-1 data-unresolved:ring-border-danger',
);

const renderFilter = (token: Token) => (
  <TokenInputToken className={filterTokenClass}>
    {token.label}
    <TokenInputTokenRemove className='inline-flex cursor-pointer'>
      <X size='sm' />
    </TokenInputTokenRemove>
  </TokenInputToken>
);

export const Filters: StoryFn<typeof meta> = () => {
  const [query, setQuery] = useState(toText(FILTERS, FILTER_CODEC));
  const onValueChange = (value: TokenInputValue) => setQuery(toText(value, FILTER_CODEC));
  return (
    <TokenInputRoot
      data-testid='token-input'
      defaultValue={FILTERS}
      codec={FILTER_CODEC}
      onValueChange={onValueChange}
      renderToken={renderFilter}
      className='flex flex-col gap-4'
    >
      <span className={fieldLabelClasses}>
        Filters (try pasting status:blocked method!=GET code&gt;400)
      </span>
      <TokenInputEditor aria-label='Filters' placeholder='field:value' className={editorClass} />
      <output data-testid='token-input-query' className='text-sm text-text-secondary'>
        {query}
      </output>
    </TokenInputRoot>
  );
};
