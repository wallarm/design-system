import { type FormEvent, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { createInputController } from '@wallarm-org/behaviors';
import { InputClear, InputGroup, InputRoot, TextareaRoot } from '@wallarm-org/behaviors/react';
import { Search, X } from '../../icons';
import {
  buttonBaseRecipe,
  buttonRecipe,
  cn,
  inputGroupAddonRecipe,
  inputGroupPartRecipe,
  inputRecipe,
  textareaPaddingRecipe,
} from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/Input',
  component: InputRoot,
} satisfies Meta<typeof InputRoot>;

export default meta;

const field = cn(inputRecipe({ error: false, size: 'default' }), 'w-240');
const group = cn(inputGroupPartRecipe({ size: 'default' }), 'w-240');
const addonStart = inputGroupAddonRecipe({ align: 'inline-start', variant: 'ghost' });
const addonEnd = inputGroupAddonRecipe({ align: 'inline-end', variant: 'ghost' });
// A clear button keeps its place while hidden (`keepMounted="inert"`), so the text doesn't jump.
const clearButton = 'flex text-icon-secondary cursor-pointer data-hidden:invisible';
const note = cn(
  inputRecipe({ error: false }),
  textareaPaddingRecipe({ size: 'default' }),
  'w-320 h-auto min-h-[64px] max-h-[160px] resize-none [scrollbar-width:thin]',
);
const action = cn(
  buttonBaseRecipe({ size: 'medium', fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const status = 'text-sm text-text-secondary';
const column = 'flex flex-col gap-8 items-start';

const name = createInputController();

/** Type a name: `onValueChange` reports each keystroke with the reason `input-change`, and the field gets `data-filled` once it holds text. */
export const Basic: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState('');
  return (
    <div className={column}>
      <InputRoot
        data-testid='input'
        aria-label='Name'
        placeholder='Name'
        className={field}
        value={value}
        onValueChange={setValue}
      />
      <p className={status}>Value: {value || '(empty)'}</p>
    </div>
  );
};

/** Type in the search field: the clear button shows. Press it, or press Escape, to empty the field; focus stays in it. */
export const Group: StoryFn<typeof meta> = () => (
  <InputGroup data-testid='input-group' role='group' className={group}>
    <div className={addonStart}>
      <Search />
    </div>
    <InputRoot
      aria-label='Search'
      placeholder='Search'
      defaultValue='attacks'
      className={inputRecipe({ error: false, size: 'default' })}
    />
    <div className={addonEnd}>
      <InputClear aria-label='Clear' keepMounted='inert' tabIndex={-1} className={clearButton}>
        <X size='md' />
      </InputClear>
    </div>
  </InputGroup>
);

/** Type a few lines: the note grows with its text up to its `max-height`, then scrolls. Press Enter to send it, Shift+Enter for a new line. */
export const Textarea: StoryFn<typeof meta> = () => {
  const [sent, setSent] = useState('');
  const handleSubmit = (value: string) => setSent(value);
  return (
    <div className={column}>
      <TextareaRoot
        data-testid='textarea'
        aria-label='Note'
        placeholder='Write a note'
        autoResize
        submitShortcut='enter'
        onSubmit={handleSubmit}
        className={note}
      />
      <p className={status}>Sent: {sent || '(nothing yet)'}</p>
    </div>
  );
};

/** Press Fill or Clear: the controller writes the field as typing would, with the reason `imperative`. */
export const Controller: StoryFn<typeof meta> = () => {
  const handleFill = () => name.setValue('Ada Lovelace');
  const handleClear = () => name.clear();
  const handleSubmit = (event: FormEvent) => event.preventDefault();
  return (
    <form className={column} onSubmit={handleSubmit}>
      <InputRoot
        data-testid='controlled-input'
        aria-label='Full name'
        placeholder='Full name'
        className={field}
        controller={name}
      />
      <div className='flex gap-8'>
        <button type='button' className={action} onClick={handleFill}>
          Fill
        </button>
        <button type='button' className={action} onClick={handleClear}>
          Clear
        </button>
      </div>
    </form>
  );
};
