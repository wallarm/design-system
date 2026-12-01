import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  OtpInputControl,
  OtpInputHiddenInput,
  OtpInputInput,
  OtpInputRoot,
} from '@wallarm-org/behaviors/react';

const meta = {
  title: 'Behaviors Lab/Primitives/OTPInput',
  component: OtpInputRoot,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Unstyled OTP input primitive on the behaviors kernel, with Zag `pin-input` semantics: N native one-char textboxes plus an `aria-hidden` hidden input that holds the joined value for a form. Focus moves a microtask after a key and never past the first empty cell; the one Tab stop is the focused cell, else the first empty one. Backspace and Delete splice (later chars shift left); ArrowRight stops at the first empty cell, End goes to the last filled one. `type` / `pattern` are checked over the whole cell string, and a paste is checked whole, then applied a frame later. Focusing the hidden input (a `<label for>` click) moves focus to the Tab-stop cell. Utility classes are only for readability.',
      },
    },
  },
} satisfies Meta<typeof OtpInputRoot>;

export default meta;

const CELLS = [0, 1, 2, 3, 4, 5];
const cellClass =
  'size-36 rounded-8 border border-border-primary text-center text-sm uppercase outline-none focus:ring-3 focus:ring-focus-primary data-invalid:border-border-danger disabled:opacity-50';

const renderCell = (index: number) => (
  <OtpInputInput key={index} index={index} className={cellClass} />
);

/** Six alphanumeric cells, a native `<label for>` on the hidden input, and the hidden input. */
export const Basic: StoryFn<typeof meta> = () => (
  <div className='flex flex-col gap-8'>
    <label htmlFor='otp-primitive-hidden' className='text-sm text-text-primary'>
      Code
    </label>
    <OtpInputRoot
      type='alphanumeric'
      name='code'
      data-testid='otp-input'
      ids={{ 'hidden-input': () => 'otp-primitive-hidden' }}
    >
      <OtpInputControl className='flex items-center gap-8'>{CELLS.map(renderCell)}</OtpInputControl>
      <OtpInputHiddenInput className='sr-only' />
    </OtpInputRoot>
  </div>
);
