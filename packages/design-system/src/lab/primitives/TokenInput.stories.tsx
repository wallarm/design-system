import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  type FilterField,
  filterCodec,
  filterToken,
  filterTokenParts,
  type Token,
  type TokenInputValue,
  toText,
} from '@wallarm-org/behaviors';
import {
  TokenInputEditor,
  TokenInputRoot,
  TokenInputToken,
  TokenInputTokenRemove,
} from '@wallarm-org/behaviors/react';
import { X } from '../../icons';
import { badgeRecipe, cn, fieldLabelClasses, inputRecipe } from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/TokenInput',
  component: TokenInputRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof TokenInputRoot>;

export default meta;

// The prompt box is the DS ChatInput box (`chatInputBoxRecipe`, `chatInputTextareaRecipe`), copied:
// those draw the ring on `has-[textarea:focus]`, and here the editor is the box, so its own focus
// draws the ring. The placeholder is
// `aria-placeholder`, shown while the editor has `data-empty`.
const placeholder =
  'data-empty:before:text-text-secondary data-empty:before:content-[attr(aria-placeholder)]';
const promptClass = cn(
  'block min-h-90 w-400 cursor-text rounded-16 border border-border-primary bg-component-input-bg px-11 pt-9 pb-11 shadow-xs',
  'text-sm leading-24 text-text-primary outline-none',
  'transition-[border-color,box-shadow] motion-reduce:transition-none',
  'hover:border-component-border-input-hover',
  'focus:border-component-border-input-hover focus:ring-3 focus:ring-focus-primary',
  placeholder,
);
// A mention or a file is the ChatInput context chip: a secondary blue Badge with a TagClose.
const mentionClass = cn(
  badgeRecipe({
    color: 'blue',
    type: 'secondary',
    textVariant: 'default',
    muted: false,
    size: 'medium',
  }),
  'mx-2 align-middle data-selected:ring-3 data-selected:ring-focus-primary',
);
const removeClass = 'inline-flex cursor-pointer rounded-4';
const note = 'text-sm text-text-secondary';

const MENTIONS: TokenInputValue = [
  'Ask ',
  { type: 'mention', value: 'ada', label: 'Ada' },
  ' to review ',
  { type: 'file', value: 'rules/waf.yaml', label: 'waf.yaml' },
];

const renderMention = (token: Token) => (
  <TokenInputToken className={mentionClass}>
    {token.type === 'mention' ? '@' : ''}
    {token.label}
    <TokenInputTokenRemove className={removeClass}>
      <X size='sm' />
    </TokenInputTokenRemove>
  </TokenInputToken>
);

/** Click at the end of the prompt and press Left Arrow: the caret steps over waf.yaml in one press. Click at the end again and press Backspace: waf.yaml goes whole, and Ctrl+Z (Cmd+Z on a Mac) brings it back. Click a token's × to remove it with the mouse. */
export const Mentions: StoryFn<typeof meta> = () => (
  <TokenInputRoot
    data-testid='token-input'
    defaultValue={MENTIONS}
    renderToken={renderMention}
    className='flex flex-col gap-4'
  >
    <span className={fieldLabelClasses}>Prompt</span>
    <TokenInputEditor aria-label='Prompt' placeholder='Ask anything…' className={promptClass} />
  </TokenInputRoot>
);

/** Type a message and press Enter: it adds a line. Press Ctrl+Enter (Cmd+Enter on a Mac): `onSubmit` gets the value and the line below shows it as codec text. */
export const Submit: StoryFn<typeof meta> = () => {
  const [sent, setSent] = useState('');

  const handleSubmit = (value: TokenInputValue) => setSent(toText(value));

  return (
    <TokenInputRoot
      data-testid='token-input'
      submitShortcut='mod+enter'
      onSubmit={handleSubmit}
      renderToken={renderMention}
      className='flex flex-col gap-4'
    >
      <span className={fieldLabelClasses}>Message (Ctrl/Cmd+Enter sends, Enter adds a line)</span>
      <TokenInputEditor
        aria-label='Message'
        placeholder='Write a message…'
        className={promptClass}
      />
      <output data-testid='token-input-sent' className={note}>
        {sent ? `Sent: ${sent}` : 'Nothing sent yet'}
      </output>
    </TokenInputRoot>
  );
};

// The query bar is the DS FilterInput: the Input box (`inputRecipe`) with its chip area
// (`filterInputInnerVariants`), and each filter is a FilterInput condition chip (`filterChipRecipe`,
// `filterChipSegmentRecipe`), copied: those take `error` and `variant` props, and here the chip's
// `data-selected` and `data-unresolved` drive them. An unresolved filter is the chip's error look.
const queryClass = cn(
  inputRecipe({ error: false, size: 'default' }),
  'block h-auto min-h-40 w-600 cursor-text py-8 ps-8 pe-12 leading-24',
  placeholder,
);
const chipClass = cn(
  'mx-2 inline-flex h-22 items-center gap-4 rounded-8 border border-border-primary bg-badge-badge-bg px-5 align-middle leading-none',
  'data-selected:border-border-info data-selected:bg-bg-light-info',
  'data-unresolved:border-border-danger data-unresolved:bg-bg-light-danger',
);
const fieldClass = 'text-text-primary group-data-unresolved/chip:text-text-danger';
const operatorClass = 'text-text-secondary group-data-unresolved/chip:text-text-danger';
const valueClass = 'font-medium text-text-info group-data-unresolved/chip:text-text-danger';
const chipRemoveClass = cn(removeClass, 'text-text-secondary');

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
const fieldLabel = (name: string) => FILTER_FIELDS.find(field => field.name === name)?.label;

const renderFilter = (token: Token) => {
  const parts = filterTokenParts(token);
  return (
    <TokenInputToken className={cn(chipClass, 'group/chip')}>
      {parts ? (
        <>
          <span className={fieldClass}>{fieldLabel(parts.field) ?? parts.field}</span>
          <span className={operatorClass}>{parts.operator}</span>
          <span className={valueClass}>{parts.value}</span>
        </>
      ) : (
        token.label
      )}
      <TokenInputTokenRemove className={chipRemoveClass}>
        <X size='sm' />
      </TokenInputTokenRemove>
    </TokenInputToken>
  );
};

/** Code > abc is unresolved, since a code is a whole number, so it shows the chip's error look. Paste `status:blocked method!=GET code>400` into the bar: each filter becomes a chip, and the line below prints the query as filter text. */
export const Filters: StoryFn<typeof meta> = () => {
  const [query, setQuery] = useState(toText(FILTERS, FILTER_CODEC));

  const handleValueChange = (value: TokenInputValue) => setQuery(toText(value, FILTER_CODEC));

  return (
    <TokenInputRoot
      data-testid='token-input'
      defaultValue={FILTERS}
      codec={FILTER_CODEC}
      onValueChange={handleValueChange}
      renderToken={renderFilter}
      className='flex flex-col gap-4'
    >
      <span className={fieldLabelClasses}>
        Filters (try pasting status:blocked method!=GET code&gt;400)
      </span>
      <TokenInputEditor aria-label='Filters' placeholder='field:value' className={queryClass} />
      <output data-testid='token-input-query' className={note}>
        {query}
      </output>
    </TokenInputRoot>
  );
};
