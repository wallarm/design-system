import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldRoot,
  FieldSetDescription,
  FieldSetError,
  FieldSetLegend,
  FieldSetRoot,
} from '@wallarm-org/behaviors/react';

const meta = {
  title: 'Behaviors Lab/Primitives/Field',
  component: FieldRoot,
  parameters: {
    docs: {
      description: {
        component:
          'Unstyled Field and FieldSet primitives on the behaviors kernel (ported from UI SDK, with Ark’s DOM). `FieldRoot` is a `role="group"`; with no control part registered it finds the first control inside (here a plain `<input>`) and writes the control attrs onto it: the id the label names, `aria-describedby` while a description is mounted, `aria-errormessage` while an error is mounted and the field is invalid, `aria-invalid`, `required`, `disabled`. It writes only what the author did not set, and removes only what it wrote. `FieldSetRoot` is a native `<fieldset>`, named by its legend while one is mounted and described by the error, then the description. Utility classes are only for readability.',
      },
    },
  },
} satisfies Meta<typeof FieldRoot>;

export default meta;

const rootClass =
  'flex flex-col gap-4 w-280 data-invalid:text-text-danger data-disabled:opacity-50';
const inputClass = 'border border-border-primary rounded-8 px-8 h-32';

/** A found control: the plain `<input>` takes the attrs; the toggles mount, invalidate or disable. */
export const FoundControl: StoryFn<typeof meta> = () => {
  const [invalid, setInvalid] = useState(false);
  const [disabled, setDisabled] = useState(false);
  const [described, setDescribed] = useState(true);
  const toggleInvalid = () => setInvalid(prev => !prev);
  const toggleDisabled = () => setDisabled(prev => !prev);
  const toggleDescribed = () => setDescribed(prev => !prev);
  return (
    <div className='flex flex-col gap-16'>
      <FieldRoot
        invalid={invalid}
        disabled={disabled}
        required
        data-testid='field'
        className={rootClass}
      >
        <FieldLabel>Email</FieldLabel>
        <input type='email' className={inputClass} data-testid='input' />
        {described && <FieldDescription>We never share it.</FieldDescription>}
        <FieldError>Enter a valid email.</FieldError>
      </FieldRoot>
      <div className='flex gap-8'>
        <button type='button' onClick={toggleInvalid} data-testid='toggle-invalid'>
          Toggle invalid
        </button>
        <button type='button' onClick={toggleDisabled} data-testid='toggle-disabled'>
          Toggle disabled
        </button>
        <button type='button' onClick={toggleDescribed} data-testid='toggle-description'>
          Toggle description
        </button>
      </div>
    </div>
  );
};

/** A native `<fieldset>`: `disabled` disables every control inside, the legend names it. */
export const FieldSet: StoryFn<typeof meta> = () => {
  const [invalid, setInvalid] = useState(true);
  const [disabled, setDisabled] = useState(false);
  const toggleInvalid = () => setInvalid(prev => !prev);
  const toggleDisabled = () => setDisabled(prev => !prev);
  return (
    <div className='flex flex-col gap-16'>
      <FieldSetRoot
        invalid={invalid}
        disabled={disabled}
        data-testid='fieldset'
        className={rootClass}
      >
        <FieldSetLegend>Notifications</FieldSetLegend>
        <FieldSetDescription>Pick at least one.</FieldSetDescription>
        <label className='flex gap-8'>
          <input type='checkbox' name='email' /> Email
        </label>
        <label className='flex gap-8'>
          <input type='checkbox' name='sms' /> SMS
        </label>
        <FieldSetError>Choose a channel.</FieldSetError>
      </FieldSetRoot>
      <div className='flex gap-8'>
        <button type='button' onClick={toggleInvalid} data-testid='toggle-invalid'>
          Toggle invalid
        </button>
        <button type='button' onClick={toggleDisabled} data-testid='toggle-disabled'>
          Toggle disabled
        </button>
      </div>
    </div>
  );
};
