import { type SubmitEvent, useState } from 'react';

import type { ChangeDetails, CheckboxReason, CheckedState } from '@wallarm-org/behaviors';
import { createAgent } from '@wallarm-org/behaviors/agent';
import {
  CheckboxControl,
  CheckboxInput,
  CheckboxLabel,
  CheckboxRoot,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldRoot,
  useNativeField,
} from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Check, Minus, OctagonAlert } from '../../../icons';
import {
  buttonBaseRecipe,
  buttonRecipe,
  checkboxClasses,
  cn,
  fieldDescriptionClasses,
  fieldErrorClasses,
  fieldLabelClasses,
  fieldRecipe,
  inputRecipe,
} from '../../../recipes';

const meta = {
  title: 'Behaviors/Guides/Examples/Forms',
  component: FieldRoot,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof FieldRoot>;

export default meta;

// The DS Field and Checkbox looks from their recipes, as on the Field and Checkbox pages.
const form = 'flex w-320 flex-col gap-16';
const field = fieldRecipe({ orientation: 'vertical' });
const label = cn(fieldLabelClasses, 'data-disabled:opacity-50');
const input = (invalid: boolean) => inputRecipe({ error: invalid, size: 'default' });
const error = cn(fieldErrorClasses, 'flex');
const errorIcon = 'my-2 self-start';
const checkboxRoot = 'flex cursor-pointer items-center gap-x-8 font-sans';
const checkboxControl = cn(checkboxClasses, 'group');
const checkIcon = 'group-not-data-[state=checked]:hidden';
const minusIcon = 'group-not-data-[state=indeterminate]:hidden';
const checkboxLabel = 'text-sm font-normal text-text-primary';
const row = 'flex flex-wrap items-center gap-8';
const primary = cn(
  buttonBaseRecipe({ size: 'medium', fullWidth: false }),
  buttonRecipe({ variant: 'primary', color: 'brand' }),
);
const outline = cn(
  buttonBaseRecipe({ size: 'medium', fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const note = 'text-sm text-text-secondary';

const TAKEN = 'taken@example.com';

/** Press Save with Email empty: the browser stops the submit and names the problem. Type `ana@example.com` and press Save: the line shows `email=ana@example.com&updates=yes`. Type `taken@example.com`: the field turns red with the server's message until you edit it. Press Reset: Email empties and the checkbox is checked again. */
export const Submit: StoryFn<typeof meta> = () => {
  const join = useNativeField();
  const [serverError, setServerError] = useState('');
  const [sent, setSent] = useState('');

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (data.get('email') === TAKEN) {
      setServerError('That email is already taken.');
      setSent('');
      return;
    }
    setSent(
      [...data]
        .map(([name, value]) => `${name}=${typeof value === 'string' ? value : value.name}`)
        .join('&'),
    );
  };
  const handleReset = () => {
    setServerError('');
    setSent('');
  };
  const handleEmailChange = () => setServerError('');

  return (
    <form data-testid='forms-submit' className={form} onSubmit={handleSubmit} onReset={handleReset}>
      <FieldRoot required invalid={Boolean(serverError)} className={field}>
        <FieldLabel className={label}>Email</FieldLabel>
        <input
          type='email'
          name='email'
          placeholder='name@company.com'
          ref={join}
          onChange={handleEmailChange}
          className={input(Boolean(serverError))}
        />
        <FieldDescription className={fieldDescriptionClasses}>
          Try {TAKEN} to see a server error.
        </FieldDescription>
        {serverError && (
          <FieldError role='alert' className={error}>
            <OctagonAlert size='md' className={errorIcon} />
            <span className='text-sm'>{serverError}</span>
          </FieldError>
        )}
      </FieldRoot>
      <CheckboxRoot name='updates' value='yes' defaultChecked className={checkboxRoot}>
        <CheckboxControl className={checkboxControl}>
          <Check className={checkIcon} />
          <Minus className={minusIcon} />
        </CheckboxControl>
        <CheckboxLabel className={checkboxLabel}>Email me updates</CheckboxLabel>
        <CheckboxInput className='sr-only' />
      </CheckboxRoot>
      <div className={row}>
        <button type='submit' className={primary}>
          Save
        </button>
        <button type='reset' className={outline}>
          Reset
        </button>
      </div>
      <output data-testid='forms-submit-sent' className={note}>
        {sent ? `Sent: ${sent}` : 'Not sent yet'}
      </output>
    </form>
  );
};

/** Uncheck Email me updates, then press Reset: the box is checked again, and the line reads `true, reset`. */
export const ResetControlled: StoryFn<typeof meta> = () => {
  const [checked, setChecked] = useState<CheckedState>(true);
  const [last, setLast] = useState('none yet');

  const handleCheckedChange = (next: CheckedState, details: ChangeDetails<CheckboxReason>) => {
    setChecked(next);
    setLast(`${String(next)}, ${details.reason}`);
  };

  return (
    <form data-testid='forms-reset' className={form}>
      <CheckboxRoot
        name='updates'
        checked={checked}
        onCheckedChange={handleCheckedChange}
        className={checkboxRoot}
      >
        <CheckboxControl className={checkboxControl}>
          <Check className={checkIcon} />
          <Minus className={minusIcon} />
        </CheckboxControl>
        <CheckboxLabel className={checkboxLabel}>Email me updates</CheckboxLabel>
        <CheckboxInput className='sr-only' />
      </CheckboxRoot>
      <div className={row}>
        <button type='reset' className={outline}>
          Reset
        </button>
      </div>
      <output data-testid='forms-reset-last' className={note}>
        Last change: {last}
      </output>
    </form>
  );
};

/** Press Ask the agent to fill: the agent finds the input by its label, Contact email, and types `ana@example.com` into it. */
export const AgentFill: StoryFn<typeof meta> = () => {
  // Created before the field renders, so the agent hears it as it is made.
  const [agent] = useState(() => createAgent());
  const join = useNativeField();
  const [last, setLast] = useState('not asked yet');

  const handleAsk = async () => {
    const outcome = await agent.act({
      steps: [{ ref: 'Contact email', action: 'setValue', args: ['ana@example.com'] }],
    });
    setLast(outcome.ok ? 'filled' : `refused: ${outcome.error?.message}`);
  };

  return (
    <div data-testid='forms-agent' className={form}>
      <FieldRoot className={field}>
        <FieldLabel className={label}>Contact email</FieldLabel>
        <input type='email' name='contact' ref={join} className={input(false)} />
      </FieldRoot>
      <div className={row}>
        <button type='button' className={outline} onClick={handleAsk}>
          Ask the agent to fill
        </button>
        <output data-testid='forms-agent-last' className={note}>
          Agent: {last}
        </output>
      </div>
    </div>
  );
};
