import { type SubmitEvent, useState } from 'react';

import type { CommitDetails } from '@wallarm-org/behaviors';
import {
  OtpInputControl,
  OtpInputGroup,
  OtpInputHiddenInput,
  OtpInputInput,
  OtpInputRoot,
  OtpInputSeparator,
} from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

// The file is named after the parts (`OtpInput*`); the page keeps its title.
const meta = {
  title: 'Behaviors/Primitives/OTPInput',
  component: OtpInputRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof OtpInputRoot>;

export default meta;

/** Click Code and type `5A1W0B`: focus moves to the next cell after each character. Backspace clears a cell and steps back. Paste a six-character code to fill every cell at once. The label points at the hidden input, and a click on it focuses the first empty cell. */
export const Basic: StoryFn<typeof meta> = () => (
  <>
    <label htmlFor='otp-primitive-hidden'>Code</label>
    <OtpInputRoot
      type='alphanumeric'
      name='code'
      placeholder=''
      data-testid='otp-input'
      ids={{ 'hidden-input': () => 'otp-primitive-hidden' }}
    >
      <OtpInputControl>
        <OtpInputGroup>
          <OtpInputInput index={0} />
          <OtpInputInput index={1} />
        </OtpInputGroup>
        <OtpInputSeparator>—</OtpInputSeparator>
        <OtpInputGroup>
          <OtpInputInput index={2} />
          <OtpInputInput index={3} />
        </OtpInputGroup>
        <OtpInputSeparator>—</OtpInputSeparator>
        <OtpInputGroup>
          <OtpInputInput index={4} />
          <OtpInputInput index={5} />
        </OtpInputGroup>
      </OtpInputControl>
      <OtpInputHiddenInput />
    </OtpInputRoot>
  </>
);

/** Type a letter: the cell stays empty. Digits go in. With `otp`, a phone's keyboard shows digits and offers the code it just received. The empty cells show the default `○` placeholder. */
export const Numeric: StoryFn<typeof meta> = () => (
  <OtpInputRoot otp data-testid='otp-input'>
    <OtpInputControl>
      <OtpInputGroup>
        <OtpInputInput index={0} />
        <OtpInputInput index={1} />
      </OtpInputGroup>
      <OtpInputSeparator>—</OtpInputSeparator>
      <OtpInputGroup>
        <OtpInputInput index={2} />
        <OtpInputInput index={3} />
      </OtpInputGroup>
      <OtpInputSeparator>—</OtpInputSeparator>
      <OtpInputGroup>
        <OtpInputInput index={4} />
        <OtpInputInput index={5} />
      </OtpInputGroup>
    </OtpInputControl>
    <OtpInputHiddenInput />
  </OtpInputRoot>
);

/** A `pattern` replaces `type`: only hex digits go in, and `sanitizeValue` upper-cases a paste and drops its spaces first. Type `g`: the line names the refused key and its cell. */
export const Pattern: StoryFn<typeof meta> = () => {
  const [refused, setRefused] = useState('nothing');

  const sanitize = (value: string) => value.replace(/\s/g, '').toUpperCase();
  const handleValueInvalid = (value: string, details: { index: number }) =>
    setRefused(`"${value}" in cell ${details.index + 1}`);

  return (
    <>
      <OtpInputRoot
        count={4}
        pattern='[0-9a-fA-F]'
        sanitizeValue={sanitize}
        onValueInvalid={handleValueInvalid}
        placeholder=''
        translations={{ inputLabel: (index, count) => `Hex digit ${index + 1} of ${count}` }}
        data-testid='otp-input-hex'
      >
        <OtpInputControl>
          <OtpInputInput index={0} />
          <OtpInputInput index={1} />
          <OtpInputInput index={2} />
          <OtpInputInput index={3} />
        </OtpInputControl>
        <OtpInputHiddenInput />
      </OtpInputRoot>
      <output data-testid='otp-input-refused'>Refused: {refused}</output>
    </>
  );
};

/** Every cell has the error border and `aria-invalid`. Show the message yourself, under the cells. */
export const Invalid: StoryFn<typeof meta> = () => (
  <OtpInputRoot
    invalid
    type='alphanumeric'
    defaultValue={['5', 'A', '1', 'W', '0', 'B']}
    placeholder=''
    data-testid='otp-input'
  >
    <OtpInputControl>
      <OtpInputGroup>
        <OtpInputInput index={0} />
        <OtpInputInput index={1} />
      </OtpInputGroup>
      <OtpInputSeparator>—</OtpInputSeparator>
      <OtpInputGroup>
        <OtpInputInput index={2} />
        <OtpInputInput index={3} />
      </OtpInputGroup>
      <OtpInputSeparator>—</OtpInputSeparator>
      <OtpInputGroup>
        <OtpInputInput index={4} />
        <OtpInputInput index={5} />
      </OtpInputGroup>
    </OtpInputControl>
    <OtpInputHiddenInput />
    <p role='alert'>The code is wrong. Check it and try again.</p>
  </OtpInputRoot>
);

/** Disabled: no cell takes focus or input. Read-only: the cells take focus, but typing, Backspace and paste change nothing. */
export const States: StoryFn<typeof meta> = () => (
  <>
    <OtpInputRoot disabled placeholder='' data-testid='otp-input-disabled'>
      <OtpInputControl>
        <OtpInputGroup>
          <OtpInputInput index={0} />
          <OtpInputInput index={1} />
        </OtpInputGroup>
        <OtpInputSeparator>—</OtpInputSeparator>
        <OtpInputGroup>
          <OtpInputInput index={2} />
          <OtpInputInput index={3} />
        </OtpInputGroup>
        <OtpInputSeparator>—</OtpInputSeparator>
        <OtpInputGroup>
          <OtpInputInput index={4} />
          <OtpInputInput index={5} />
        </OtpInputGroup>
      </OtpInputControl>
      <OtpInputHiddenInput />
    </OtpInputRoot>
    <OtpInputRoot
      readOnly
      defaultValue={['4', '2', '0', '7', '1', '9']}
      placeholder=''
      data-testid='otp-input-readonly'
    >
      <OtpInputControl>
        <OtpInputGroup>
          <OtpInputInput index={0} />
          <OtpInputInput index={1} />
        </OtpInputGroup>
        <OtpInputSeparator>—</OtpInputSeparator>
        <OtpInputGroup>
          <OtpInputInput index={2} />
          <OtpInputInput index={3} />
        </OtpInputGroup>
        <OtpInputSeparator>—</OtpInputSeparator>
        <OtpInputGroup>
          <OtpInputInput index={4} />
          <OtpInputInput index={5} />
        </OtpInputGroup>
      </OtpInputControl>
      <OtpInputHiddenInput />
    </OtpInputRoot>
  </>
);

/** The cells are password fields, so the code shows as dots. Click the last cell and type 7: it replaces the 6 and still shows as a dot. */
export const Masked: StoryFn<typeof meta> = () => (
  <OtpInputRoot
    mask
    defaultValue={['1', '2', '3', '4', '5', '6']}
    placeholder=''
    data-testid='otp-input'
  >
    <OtpInputControl>
      <OtpInputGroup>
        <OtpInputInput index={0} />
        <OtpInputInput index={1} />
      </OtpInputGroup>
      <OtpInputSeparator>—</OtpInputSeparator>
      <OtpInputGroup>
        <OtpInputInput index={2} />
        <OtpInputInput index={3} />
      </OtpInputGroup>
      <OtpInputSeparator>—</OtpInputSeparator>
      <OtpInputGroup>
        <OtpInputInput index={4} />
        <OtpInputInput index={5} />
      </OtpInputGroup>
    </OtpInputControl>
    <OtpInputHiddenInput />
  </OtpInputRoot>
);

/** Type six digits: the value line follows each key, and "Complete" shows the code once the last cell fills. Press Backspace and type two digits: Complete shows the new code. */
export const Controlled: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<string[]>([]);
  const [completed, setCompleted] = useState('none');

  const handleValueChange = (next: string[]) => setValue(next);
  const handleValueCommit = (_next: string[], details: CommitDetails & { valueAsString: string }) =>
    setCompleted(details.valueAsString);

  return (
    <>
      <OtpInputRoot
        value={value}
        onValueChange={handleValueChange}
        onValueCommit={handleValueCommit}
        placeholder=''
        data-testid='otp-input'
      >
        <OtpInputControl>
          <OtpInputGroup>
            <OtpInputInput index={0} />
            <OtpInputInput index={1} />
          </OtpInputGroup>
          <OtpInputSeparator>—</OtpInputSeparator>
          <OtpInputGroup>
            <OtpInputInput index={2} />
            <OtpInputInput index={3} />
          </OtpInputGroup>
          <OtpInputSeparator>—</OtpInputSeparator>
          <OtpInputGroup>
            <OtpInputInput index={4} />
            <OtpInputInput index={5} />
          </OtpInputGroup>
        </OtpInputControl>
        <OtpInputHiddenInput />
      </OtpInputRoot>
      <output data-testid='otp-input-value'>
        Value: {value.join('') || 'empty'}, complete: {completed}
      </output>
    </>
  );
};

/** Press Verify: the first cell has focus (`autoFocus`), and a focused cell selects its digit (`selectOnFocus`). Type six digits: the code is complete, the cell blurs (`blurOnComplete`) and the form submits by itself (`autoSubmit`); the line shows what it sent. */
export const AutoSubmit: StoryFn<typeof meta> = () => {
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState('nothing yet');

  const handleOpen = () => setOpen(true);
  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get('code');
    setSent(typeof value === 'string' ? value : '');
    setOpen(false);
  };

  return (
    <>
      {open ? (
        <form onSubmit={handleSubmit} data-testid='otp-input-form'>
          <OtpInputRoot
            name='code'
            required
            // oxlint-disable-next-line jsx-a11y/no-autofocus -- the form opens on a click and the code takes focus, as in a sign-in step
            autoFocus
            selectOnFocus
            blurOnComplete
            autoSubmit
            placeholder=''
            data-testid='otp-input-auto'
          >
            <OtpInputControl>
              <OtpInputGroup>
                <OtpInputInput index={0} />
                <OtpInputInput index={1} />
              </OtpInputGroup>
              <OtpInputSeparator>—</OtpInputSeparator>
              <OtpInputGroup>
                <OtpInputInput index={2} />
                <OtpInputInput index={3} />
              </OtpInputGroup>
              <OtpInputSeparator>—</OtpInputSeparator>
              <OtpInputGroup>
                <OtpInputInput index={4} />
                <OtpInputInput index={5} />
              </OtpInputGroup>
            </OtpInputControl>
            <OtpInputHiddenInput />
          </OtpInputRoot>
        </form>
      ) : (
        <button type='button' onClick={handleOpen}>
          Verify
        </button>
      )}
      <output data-testid='otp-input-sent'>Sent: {sent}</output>
    </>
  );
};
