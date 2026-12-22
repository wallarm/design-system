import type { Meta, StoryFn, StoryObj } from 'storybook-react-rsbuild';
import { fn } from 'storybook/test';

import { Field } from '../Field';
import { FieldDescription } from '../Field/FieldDescription';
import { FieldLabel } from '../Field/FieldLabel';
import { OTPInput } from './OTPInput';

const DESCRIPTION = [
  'A short code split into one cell per character, for codes that arrive by mail or from an authenticator — reach for `Input` for anything the reader knows by heart.',
  'Six cells by default, and `groupSize` inserts separators so the reader can check what they typed against what they were sent.',
  '`size="display"` is the large version for a screen where the code is the only thing to do.',
].join(' ');

const meta = {
  title: 'Inputs/OTPInput',
  component: OTPInput,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: DESCRIPTION,
      },
    },
  },
  args: {
    type: 'alphanumeric',
    count: 6,
    groupSize: 2,
    separator: '\u2014',
    placeholder: '',
    error: false,
    disabled: false,
    mask: false,
    otp: false,
    size: 'default',
    onValueChange: fn(),
    onValueComplete: fn(),
  },
  argTypes: {
    type: {
      control: 'select',
      options: ['numeric', 'alphanumeric', 'alphabetic'],
    },
    count: {
      control: { type: 'number', min: 1, max: 12 },
    },
    groupSize: {
      control: { type: 'number', min: 0, max: 6 },
    },
    separator: {
      control: { type: 'text' },
    },
    placeholder: {
      control: { type: 'text' },
    },
    size: {
      control: 'inline-radio',
      options: ['default', 'display'],
    },
    error: {
      control: 'boolean',
    },
    disabled: {
      control: 'boolean',
    },
    mask: {
      control: 'boolean',
    },
    otp: {
      control: 'boolean',
    },
  },
} satisfies Meta<typeof OTPInput>;

export default meta;

/**
 * Six cells, with focus advancing as the reader types and a paste filling the whole code at
 * once — pasting is how most codes actually arrive.
 */
export const Basic: StoryFn<typeof meta> = ({ ...args }) => <OTPInput {...args} />;

/**
 * All cells out together. The code is a single value, so cells are never disabled
 * individually.
 */
export const Disabled: StoryObj<typeof meta> = {
  args: {
    disabled: true,
  },
};

/**
 * The invalid state across every cell, since a wrong code is wrong as a whole rather than in
 * one position.
 */
export const WithError: StoryObj<typeof meta> = {
  args: {
    error: true,
  },
};

/**
 * Numeric entry brings up the number keypad, and the `otp` flag lets a password manager or
 * the OS offer the code it has just received.
 */
export const Numeric: StoryObj<typeof meta> = {
  args: {
    type: 'numeric',
    otp: true,
  },
};

/**
 * `mask` hides the characters as they are entered. Reserve it for codes worth hiding —
 * masking a six-digit code the reader is copying off a screen only makes it harder.
 */
export const Masked: StoryObj<typeof meta> = {
  args: {
    mask: true,
    defaultValue: ['1', '2', '3', '4', '5', '6'],
    type: 'numeric',
  },
};

/**
 * Inside `Field`, so the instruction above the cells comes from `FieldLabel` and
 * `FieldDescription` — which is where to say where the code came from.
 */
export const WithField: StoryObj<typeof meta> = {
  decorators: [
    Story => (
      <div className='w-320'>
        <Story />
      </div>
    ),
  ],
  render: args => (
    <Field required>
      <FieldLabel>Label</FieldLabel>
      <OTPInput {...args} />
    </Field>
  ),
};

/**
 * The display size: 56px cells with 24px digits, for a screen where entering the code is the
 * only task, such as the verification step of sign-up. On a phone the cells step down to 48px
 * so six of them in pairs still fit.
 */
export const Display: StoryObj<typeof meta> = {
  args: {
    size: 'display',
    type: 'numeric',
    otp: true,
    defaultValue: ['4', '0', '7', '', '', ''],
  },
};

/**
 * Two halves of three at the display size, the way most mail shows a six-digit code.
 */
export const DisplayGrouped: StoryObj<typeof meta> = {
  args: {
    size: 'display',
    type: 'numeric',
    groupSize: 3,
    defaultValue: ['4', '0', '7', '1', '8', '2'],
  },
};

/**
 * The invalid state at the display size: the same red outline on every cell.
 */
export const DisplayWithError: StoryObj<typeof meta> = {
  args: {
    size: 'display',
    type: 'numeric',
    error: true,
    defaultValue: ['4', '0', '7', '1', '8', '2'],
  },
};

/**
 * All cells out together at the display size, for the moment the code is being verified.
 */
export const DisplayDisabled: StoryObj<typeof meta> = {
  args: {
    size: 'display',
    type: 'numeric',
    disabled: true,
    defaultValue: ['4', '0', '7', '1', '8', '2'],
  },
};

/**
 * `mask` at the display size.
 */
export const DisplayMasked: StoryObj<typeof meta> = {
  args: {
    size: 'display',
    type: 'numeric',
    mask: true,
    defaultValue: ['4', '0', '7', '1', '8', '2'],
  },
};

/**
 * The display size inside `Field`: the label and the description stay at their usual size, so
 * the cells are the one large thing on the screen.
 */
export const DisplayWithField: StoryObj<typeof meta> = {
  args: {
    size: 'display',
    type: 'numeric',
    otp: true,
  },
  render: args => (
    <Field>
      <FieldLabel>Verification code</FieldLabel>
      <OTPInput {...args} />
      <FieldDescription>We sent a 6-digit code to your email</FieldDescription>
    </Field>
  ),
};
