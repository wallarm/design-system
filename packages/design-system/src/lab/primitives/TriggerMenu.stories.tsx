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
  fieldLabelClasses,
  inputRecipe,
  menuPanelClasses,
  tagRecipe,
  textareaHeightRecipe,
  textareaPaddingRecipe,
} from '../../recipes';

const meta = {
  title: 'Behaviors Lab/Primitives/TriggerMenu',
  component: TriggerMenuRoot,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'TriggerMenu primitive on the behaviors kernel, styled with the DS recipes: suggestions anchored in text, opened by a trigger typed at the start or after a space (`/` inside a URL or `@` inside an email opens nothing). Focus stays in the editor; ArrowUp/ArrowDown move the highlight, Enter or Tab inserts the item, Escape dismisses the match until it is retyped, Ctrl+Space reopens it. `/model` asks for an argument with its own list; a TokenInput editor gets a mention token.',
      },
    },
  },
} satisfies Meta<typeof TriggerMenuRoot>;

export default meta;

const fieldClass = cn(
  inputRecipe({ error: false }),
  textareaPaddingRecipe({ size: 'default' }),
  textareaHeightRecipe({ size: 'default' }),
  'block h-auto w-320 leading-24',
);
const panelClass = cn(menuPanelClasses, 'w-240 max-h-240');
// The list renders the level's data items itself, so they're styled from the list with the DS
// menu item's classes; the core hides those that don't match with `hidden`.
const listClass =
  '[&_[role=option]]:flex [&_[role=option]]:items-center [&_[role=option]]:text-sm [&_[role=option]]:text-text-primary [&_[role=option]]:cursor-pointer [&_[role=option]]:rounded-6 [&_[role=option]]:px-8 [&_[role=option]]:py-6 [&_[role=option][data-highlighted]]:bg-states-primary-hover [&_[hidden]]:hidden';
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

export const Textarea: StoryFn<typeof meta> = () => {
  const [chosen, setChosen] = useState('');
  const onSelect = (value: string, details: TriggerMenuSelectDetails) =>
    setChosen(`${details.trigger}${value} ${Object.values(details.arguments).join(' ')}`.trim());
  return (
    <TriggerMenuRoot data-testid='trigger-menu' triggers={TRIGGERS} onSelect={onSelect}>
      <div className='flex flex-col gap-4'>
        <span className={fieldLabelClasses}>Message (type / or @)</span>
        <TriggerMenuInput aria-label='Message' className={fieldClass} />
        <TriggerMenuHint className='text-sm text-text-secondary' />
        <TriggerMenuStatus className='sr-only' />
        <TriggerMenuContent className={panelClass}>
          <TriggerMenuEmpty className='px-8 py-6 text-text-secondary'>No matches</TriggerMenuEmpty>
          <TriggerMenuList className={listClass} />
        </TriggerMenuContent>
        <output data-testid='trigger-menu-chosen' className='text-sm text-text-secondary'>
          {chosen ? `Chose ${chosen}` : 'Nothing chosen yet'}
        </output>
      </div>
    </TriggerMenuRoot>
  );
};

const renderMention = (token: Token) => (
  <TokenInputToken className={tokenClass}>@{token.label}</TokenInputToken>
);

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
        <TriggerMenuList className={listClass} />
      </TriggerMenuContent>
    </TriggerMenuRoot>
  </TokenInputRoot>
);
