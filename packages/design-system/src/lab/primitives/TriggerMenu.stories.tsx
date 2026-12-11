import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import type { Token, TriggerDefinition, TriggerMenuSelectDetails } from '@wallarm-org/behaviors';
import {
  TokenInputEditor,
  TokenInputRoot,
  TokenInputToken,
  TriggerMenuContent,
  TriggerMenuEmpty,
  TriggerMenuHint,
  TriggerMenuInput,
  TriggerMenuList,
  TriggerMenuRoot,
  TriggerMenuStatus,
} from '@wallarm-org/behaviors/react';
import {
  badgeRecipe,
  cn,
  fieldDescriptionClasses,
  fieldLabelClasses,
  inputRecipe,
  menuItemRecipe,
  menuPanelClasses,
  tagRecipe,
  textareaHeightRecipe,
  textareaPaddingRecipe,
} from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/TriggerMenu',
  component: TriggerMenuRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof TriggerMenuRoot>;

export default meta;

// The DS Textarea look. `h-auto` replaces `inputRecipe`'s `h-36`, so a contenteditable
// `TokenInputEditor` grows with its text.
const fieldClass = cn(
  inputRecipe({ error: false, size: 'default' }),
  textareaPaddingRecipe({ size: 'default' }),
  textareaHeightRecipe({ size: 'default' }),
  '[scrollbar-width:thin] block h-auto w-320',
);
// The DS DropdownMenu panel and rows. The content places itself under the trigger's place in the
// text.
const panelClass = cn(menuPanelClasses, 'w-240 max-h-240');
// The list renders the level's data items itself and hides those that don't match with `hidden`,
// which `flex` would override.
const itemClass = cn(menuItemRecipe({ variant: 'default' }), '[&[hidden]]:hidden');
const itemProps = () => ({ className: itemClass });
const tokenClass = cn(
  tagRecipe({ disabled: false }),
  badgeRecipe({
    color: 'slate',
    type: 'secondary',
    textVariant: 'default',
    muted: false,
    size: 'medium',
  }),
  'mx-2 align-middle',
);

// Ghost text drawn at the caret, in the field's placeholder color.
const hintClass = 'text-sm text-text-secondary';
// A menu row's box, shown only while it has text.
const emptyClass = 'text-sm text-text-secondary not-empty:px-8 not-empty:py-6';

const PEOPLE = [
  { value: 'ada', label: 'Ada Lovelace' },
  { value: 'alan', label: 'Alan Turing' },
  { value: 'grace', label: 'Grace Hopper' },
];

const TRIGGERS: TriggerDefinition[] = [
  {
    char: '/',
    items: [
      { value: 'help', label: 'help' },
      {
        value: 'model',
        label: 'model',
        arguments: [{ name: 'name', items: ['opus', 'sonnet', 'haiku'], required: true }],
      },
      { value: 'clear', label: 'clear' },
    ],
  },
  { char: '@', items: PEOPLE },
];

/** Type `@a`: three people match and Ada Lovelace is highlighted. Press Up Arrow to wrap to Grace Hopper, then Enter to insert her name. Type `/mo` and press Enter: `/model` asks for a name, and Tab inserts `opus`. Escape keeps a match closed until you retype it; Ctrl+Space reopens it. */
export const Textarea: StoryFn<typeof meta> = () => {
  const [chosen, setChosen] = useState('');
  const onSelect = (value: string, details: TriggerMenuSelectDetails) =>
    setChosen(`${details.trigger}${value} ${Object.values(details.arguments).join(' ')}`.trim());
  return (
    <TriggerMenuRoot data-testid='trigger-menu' triggers={TRIGGERS} onSelect={onSelect}>
      <div className='flex flex-col gap-4'>
        <span className={fieldLabelClasses}>Message (type / or @)</span>
        <TriggerMenuInput aria-label='Message' className={fieldClass} />
        <TriggerMenuHint className={hintClass} />
        <TriggerMenuStatus className='sr-only' />
        <TriggerMenuContent className={panelClass}>
          <TriggerMenuEmpty className={emptyClass}>No matches</TriggerMenuEmpty>
          <TriggerMenuList itemProps={itemProps} />
        </TriggerMenuContent>
        <output data-testid='trigger-menu-chosen' className={fieldDescriptionClasses}>
          {chosen ? `Chose ${chosen}` : 'Nothing chosen yet'}
        </output>
      </div>
    </TriggerMenuRoot>
  );
};

const renderMention = (token: Token) => (
  <TokenInputToken className={tokenClass}>@{token.label}</TokenInputToken>
);

/** Type `Ask @gr`, then press Enter: Grace Hopper goes in as a mention token, not as text. */
export const InTokenInput: StoryFn<typeof meta> = () => (
  <TokenInputRoot
    data-testid='token-input'
    renderToken={renderMention}
    className='flex flex-col gap-4'
  >
    <span className={fieldLabelClasses}>Prompt (type @ for a mention)</span>
    <TokenInputEditor aria-label='Prompt' className={fieldClass} />
    <TriggerMenuRoot
      data-testid='trigger-menu'
      triggers={[{ char: '@', type: 'mention', items: PEOPLE }]}
    >
      <TriggerMenuContent className={panelClass}>
        <TriggerMenuList itemProps={itemProps} />
      </TriggerMenuContent>
    </TriggerMenuRoot>
  </TokenInputRoot>
);
