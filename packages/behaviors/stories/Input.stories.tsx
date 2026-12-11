import { type FormEvent, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  type ChangeDetails,
  createInputController,
  type InputValueChangeReason,
} from '@wallarm-org/behaviors';
import {
  InputClear,
  InputGroup,
  InputRoot,
  TextareaRoot,
  useInputGroupState,
} from '@wallarm-org/behaviors/react';
import { Search, X } from './icons';

const meta = {
  title: 'Behaviors/Primitives/Input',
  component: InputRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof InputRoot>;

export default meta;

/** Type a name: `onValueChange` reports each keystroke with the reason `input-change`, and the field gets `data-filled` once it holds text. */
export const Basic: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState('');
  const [reason, setReason] = useState<InputValueChangeReason | null>(null);

  const handleValueChange = (next: string, details: ChangeDetails<InputValueChangeReason>) => {
    setValue(next);
    setReason(details.reason);
  };

  return (
    <>
      <InputRoot
        data-testid='input'
        aria-label='Name'
        placeholder='Name'
        value={value}
        onValueChange={handleValueChange}
      />
      <output data-testid='input-value'>
        Value: {value || '(empty)'}, last change: {reason ?? '—'}
      </output>
    </>
  );
};

/** Type a digit: `details.cancel()` keeps it out, and the caret stays where it was. Letters and spaces go in. */
export const CancelChange: StoryFn<typeof meta> = () => {
  const handleValueChange = (next: string, details: ChangeDetails<InputValueChangeReason>) => {
    if (/\d/.test(next)) details.cancel();
  };

  return (
    <InputRoot
      data-testid='input-no-digits'
      aria-label='Team name'
      placeholder='Team name, no digits'
      onValueChange={handleValueChange}
    />
  );
};

/** The shortcut hint, shown while the field is empty: `useInputGroupState` reads what the group knows about its field. */
function GroupStatus() {
  const filled = useInputGroupState(state => state.filled);
  return <span aria-hidden='true'>{filled ? '' : '⌘K'}</span>;
}

/**
 * Type in Search: the × shows, and the ⌘K hint hides. Press the ×, or press Escape, to empty the
 * field; focus stays in it. Click the magnifier: the group's own icons focus the field, as a label would. In Filter,
 * `clearOnEscape={false}` leaves Escape alone, and the × is hidden from Tab and screen readers
 * while there's nothing to clear but keeps its place (`keepMounted="inert"`).
 */
export const Group: StoryFn<typeof meta> = () => (
  <>
    <InputGroup data-testid='input-group' role='group' aria-label='Search'>
      <Search />
      <InputRoot aria-label='Search' placeholder='Search' defaultValue='attacks' />
      <GroupStatus />
      <InputClear aria-label='Clear' tabIndex={-1}>
        <X />
      </InputClear>
    </InputGroup>
    <InputGroup data-testid='input-group-filter' clearOnEscape={false}>
      <InputRoot aria-label='Filter' placeholder='Filter' />
      <InputClear aria-label='Clear filter' keepMounted='inert' tabIndex={-1}>
        <X />
      </InputClear>
    </InputGroup>
  </>
);

/** Type a few lines: the note grows with its text up to its `max-height`, then scrolls. Press Enter to send it, Shift+Enter for a new line. */
export const Textarea: StoryFn<typeof meta> = () => {
  const [sent, setSent] = useState('');

  const handleSubmit = (value: string) => setSent(value);

  return (
    <>
      <TextareaRoot
        data-testid='textarea'
        aria-label='Note'
        placeholder='Write a note'
        autoResize
        submitShortcut='enter'
        onSubmit={handleSubmit}
      />
      <output data-testid='textarea-sent'>Sent: {sent || '(nothing yet)'}</output>
    </>
  );
};

/** With no `onSubmit`, the shortcut submits the form around the field: type a comment and press Ctrl+Enter (Cmd+Enter on a Mac). Enter adds a line. */
export const TextareaInForm: StoryFn<typeof meta> = () => {
  const [posted, setPosted] = useState(0);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setPosted(count => count + 1);
  };

  return (
    <form onSubmit={handleSubmit} data-testid='textarea-form'>
      <TextareaRoot
        aria-label='Comment'
        placeholder='Comment'
        submitShortcut='mod+enter'
        required
      />
      <output data-testid='textarea-posted'>Posted {posted} times</output>
    </form>
  );
};

const name = createInputController();

/** Press Fill or Clear: the controller writes the field as typing would, with the reason `imperative`. Focus the field and press Fill: Ctrl+Z (Cmd+Z) undoes the write. */
export const Controller: StoryFn<typeof meta> = () => {
  const handleFill = () => name.setValue('Ada Lovelace');
  const handleClear = () => name.clear();
  const handleFocus = () => name.focus();

  return (
    <>
      <InputRoot
        data-testid='controlled-input'
        aria-label='Full name'
        placeholder='Full name'
        controller={name}
      />
      <div>
        <button type='button' onClick={handleFill}>
          Fill
        </button>
        <button type='button' onClick={handleClear}>
          Clear
        </button>
        <button type='button' onClick={handleFocus}>
          Focus
        </button>
      </div>
    </>
  );
};

/** Disabled leaves the tab order; read-only keeps focus but takes no typing; required and invalid are the native and ARIA states, so the invalid one has the error border. */
export const States: StoryFn<typeof meta> = () => (
  <>
    <InputRoot
      data-testid='input-disabled'
      aria-label='Disabled'
      defaultValue='Disabled'
      disabled
    />
    <InputRoot
      data-testid='input-readonly'
      aria-label='Read-only'
      defaultValue='Read-only'
      readOnly
    />
    <InputRoot data-testid='input-required' aria-label='Required' placeholder='Required' required />
    <InputRoot
      data-testid='input-invalid'
      aria-label='Invalid'
      defaultValue='not an email'
      aria-invalid='true'
    />
  </>
);

/** Type over both fields, then press Reset: each goes back to its `defaultValue`, and the controlled one hears the reason `reset`. */
export const FormReset: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState('api.example.com');
  const [reason, setReason] = useState<InputValueChangeReason | null>(null);

  const handleValueChange = (next: string, details: ChangeDetails<InputValueChangeReason>) => {
    setValue(next);
    setReason(details.reason);
  };
  const handleSubmit = (event: FormEvent) => event.preventDefault();

  return (
    <form onSubmit={handleSubmit} data-testid='input-form'>
      <InputRoot aria-label='Node name' name='node' defaultValue='node-1' />
      <InputRoot
        aria-label='Host'
        name='host'
        defaultValue='api.example.com'
        value={value}
        onValueChange={handleValueChange}
      />
      <div>
        <button type='reset'>Reset</button>
      </div>
      <output data-testid='input-form-reason'>Last change: {reason ?? '—'}</output>
    </form>
  );
};
