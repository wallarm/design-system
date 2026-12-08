import { Fragment, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import type { CommitDetails } from '@wallarm-org/behaviors';
import {
  OtpInputControl,
  OtpInputHiddenInput,
  OtpInputInput,
  OtpInputRoot,
} from '@wallarm-org/behaviors/react';
import {
  cn,
  fieldErrorClasses,
  fieldLabelClasses,
  otpInputGroupClasses,
  otpInputSeparatorClasses,
} from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/OTPInput',
  component: OtpInputRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof OtpInputRoot>;

export default meta;

// The DS OTPInput look: `otpInputGroupClasses` and `otpInputSeparatorClasses`. The cell copies
// `otpInputCellClasses` with logical sides, since the DS cell's joined corners use `l` and `r`.
const groupClass = otpInputGroupClasses;
const cellClass = cn(
  'h-36 w-32 bg-component-input-bg font-mono text-sm text-text-primary text-center uppercase',
  'border border-border-primary outline-none [&:not(:first-child)]:-ms-px',
  'first:rounded-s-8 last:rounded-e-8 transition-[color,border,box-shadow]',
  '[&:not([data-disabled]):not(:focus):not([data-invalid])]:hover:relative',
  '[&:not([data-disabled]):not(:focus):not([data-invalid])]:hover:z-10',
  '[&:not([data-disabled]):not(:focus):not([data-invalid])]:hover:border-component-border-input-hover',
  '[&:not([data-disabled]):not([data-invalid])]:focus:relative',
  '[&:not([data-disabled]):not([data-invalid])]:focus:z-15',
  '[&:not([data-disabled]):not([data-invalid])]:focus:border-border-strong-primary',
  '[&:not([data-disabled]):not([data-invalid])]:focus:ring-3',
  '[&:not([data-disabled]):not([data-invalid])]:focus:ring-focus-primary',
  'data-invalid:border-border-strong-danger',
  '[&[data-invalid]:not([data-disabled])]:focus:relative',
  '[&[data-invalid]:not([data-disabled])]:focus:z-10',
  '[&[data-invalid]:not([data-disabled])]:focus:ring-3',
  '[&[data-invalid]:not([data-disabled])]:focus:ring-focus-destructive',
  'data-disabled:cursor-not-allowed data-disabled:opacity-50',
);
const separatorClass = otpInputSeparatorClasses;
const root = 'flex flex-col gap-4';
const control = 'flex items-center gap-8';
const note = 'text-sm text-text-secondary';

// Three groups of two cells with a dash between them, as the DS draws six cells.
const GROUPS = [
  [0, 1],
  [2, 3],
  [4, 5],
];

const renderCell = (index: number) => (
  <OtpInputInput key={index} index={index} className={cellClass} />
);

const renderGroup = (cells: number[], position: number) => (
  <Fragment key={cells[0]}>
    {position > 0 && (
      <span aria-hidden='true' className={separatorClass}>
        —
      </span>
    )}
    <div className={groupClass}>{cells.map(renderCell)}</div>
  </Fragment>
);

/** Click Code and type `5A1W0B`: focus moves to the next cell after each character. Backspace clears a cell and steps back. Paste a six-character code to fill every cell at once. */
export const Basic: StoryFn<typeof meta> = () => (
  <div className='flex flex-col gap-4'>
    <label htmlFor='otp-primitive-hidden' className={fieldLabelClasses}>
      Code
    </label>
    <OtpInputRoot
      type='alphanumeric'
      name='code'
      placeholder=''
      data-testid='otp-input'
      ids={{ 'hidden-input': () => 'otp-primitive-hidden' }}
      className={root}
    >
      <OtpInputControl className={control}>{GROUPS.map(renderGroup)}</OtpInputControl>
      <OtpInputHiddenInput className='sr-only' />
    </OtpInputRoot>
  </div>
);

/** Type a letter: the cell stays empty. Digits go in. With `otp`, a phone's keyboard shows digits and offers the code it just received. */
export const Numeric: StoryFn<typeof meta> = () => (
  <OtpInputRoot otp placeholder='' data-testid='otp-input' className={root}>
    <OtpInputControl className={control}>{GROUPS.map(renderGroup)}</OtpInputControl>
    <OtpInputHiddenInput className='sr-only' />
  </OtpInputRoot>
);

/** Every cell has the danger border. Focus a cell: the ring is the danger one too. */
export const Invalid: StoryFn<typeof meta> = () => (
  <OtpInputRoot
    invalid
    type='alphanumeric'
    defaultValue={['5', 'A', '1', 'W', '0', 'B']}
    placeholder=''
    data-testid='otp-input'
    className={root}
  >
    <OtpInputControl className={control}>{GROUPS.map(renderGroup)}</OtpInputControl>
    <OtpInputHiddenInput className='sr-only' />
    <p className={cn(fieldErrorClasses, 'text-sm')}>The code is wrong. Check it and try again.</p>
  </OtpInputRoot>
);

/** No cell takes focus or input. */
export const Disabled: StoryFn<typeof meta> = () => (
  <OtpInputRoot disabled placeholder='' data-testid='otp-input' className={root}>
    <OtpInputControl className={control}>{GROUPS.map(renderGroup)}</OtpInputControl>
    <OtpInputHiddenInput className='sr-only' />
  </OtpInputRoot>
);

/** The cells are password fields, so the code shows as dots. Click the last cell and type 7: it replaces the 6 and still shows as a dot. */
export const Masked: StoryFn<typeof meta> = () => (
  <OtpInputRoot
    mask
    defaultValue={['1', '2', '3', '4', '5', '6']}
    placeholder=''
    data-testid='otp-input'
    className={root}
  >
    <OtpInputControl className={control}>{GROUPS.map(renderGroup)}</OtpInputControl>
    <OtpInputHiddenInput className='sr-only' />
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
    <div className='flex flex-col gap-8'>
      <OtpInputRoot
        value={value}
        onValueChange={handleValueChange}
        onValueCommit={handleValueCommit}
        placeholder=''
        data-testid='otp-input'
        className={root}
      >
        <OtpInputControl className={control}>{GROUPS.map(renderGroup)}</OtpInputControl>
        <OtpInputHiddenInput className='sr-only' />
      </OtpInputRoot>
      <p className={note}>Value: {value.join('') || 'empty'}</p>
      <p className={note}>Complete: {completed}</p>
    </div>
  );
};
