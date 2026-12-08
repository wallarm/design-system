import { type FormEvent, useState } from 'react';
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
  Portal,
  SelectContent,
  SelectHiddenSelect,
  SelectItem,
  SelectItemIndicator,
  SelectItemText,
  SelectPositioner,
  SelectRoot,
  SelectTrigger,
  SelectValueText,
} from '@wallarm-org/behaviors/react';
import { Check, ChevronDown, OctagonAlert } from '../../icons';
import {
  buttonBaseRecipe,
  buttonRecipe,
  cn,
  fieldDescriptionClasses,
  fieldErrorClasses,
  fieldLabelClasses,
  fieldLegendClasses,
  fieldRecipe,
  inputRecipe,
  menuItemIndicatorClasses,
  menuItemRecipe,
  menuPanelClasses,
} from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/Field',
  component: FieldRoot,
} satisfies Meta<typeof FieldRoot>;

export default meta;

// The DS Field look from its recipes. The DS classes read Ark's `data-*=true`; the parts write
// empty `data-*` flags, so the disabled label and the error's visibility are local classes here.
const root = cn(fieldRecipe({ orientation: 'vertical' }), 'w-320');
const label = cn(fieldLabelClasses, 'data-disabled:opacity-50');
const required = 'text-sm text-text-danger';
const input = (invalid: boolean) =>
  cn(
    inputRecipe({ error: invalid, size: 'default' }),
    'disabled:cursor-not-allowed disabled:opacity-50',
  );
// The DS error row: an icon and the message. Shown only while the field is invalid.
const error = cn(fieldErrorClasses, 'hidden group-data-invalid/field:flex');
const errorIcon = 'self-start my-2';
const errorText = 'text-sm';
// DS `FieldSet` has its classes inline, with no recipe.
const set = 'group/fieldset flex w-320 min-w-0 max-w-full flex-col gap-16';
const setError = cn(fieldErrorClasses, 'hidden group-data-invalid/fieldset:flex');
const options = 'flex flex-col gap-12';
const option = 'flex items-center gap-8 text-sm text-text-primary has-disabled:opacity-50';
const checkbox = 'size-16 accent-bg-fill-brand';
const toolbar = 'flex flex-wrap gap-8';
const button = cn(
  buttonBaseRecipe({ size: 'medium', fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);

/** Click Email: the label focuses the input. Press Toggle invalid: the box turns red and the error shows. Toggle disabled dims the field; Toggle description removes the hint, and the input stops naming it. */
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
        className={root}
      >
        <FieldLabel className={label}>
          Email
          <span aria-hidden='true' className={required}>
            *
          </span>
        </FieldLabel>
        <input
          type='email'
          placeholder='name@company.com'
          className={input(invalid)}
          data-testid='input'
        />
        {described && (
          <FieldDescription className={fieldDescriptionClasses}>
            We never share it.
          </FieldDescription>
        )}
        <FieldError className={error} role='alert'>
          <OctagonAlert size='md' className={errorIcon} />
          <span className={errorText}>Enter a valid email.</span>
        </FieldError>
      </FieldRoot>
      <div className={toolbar}>
        <button
          type='button'
          onClick={toggleInvalid}
          className={button}
          data-testid='toggle-invalid'
        >
          Toggle invalid
        </button>
        <button
          type='button'
          onClick={toggleDisabled}
          className={button}
          data-testid='toggle-disabled'
        >
          Toggle disabled
        </button>
        <button
          type='button'
          onClick={toggleDescribed}
          className={button}
          data-testid='toggle-description'
        >
          Toggle description
        </button>
      </div>
    </div>
  );
};

/** Press Send with the field empty: "Enter your email." shows. Type "ada": it turns into "That isn't an email address.". Finish the address: both go, and the label turns green from `data-valid`. Reset hides them again. */
export const ErrorPerProblem: StoryFn<typeof meta> = () => {
  const handleSubmit = (event: FormEvent) => event.preventDefault();
  return (
    <form onSubmit={handleSubmit} className='flex flex-col gap-16'>
      <FieldRoot name='email' data-testid='field' className={root}>
        <FieldLabel className={cn(label, 'data-valid:text-text-success')}>Email</FieldLabel>
        <input type='email' required className={input(false)} data-testid='input' />
        <FieldDescription value='format' className={fieldDescriptionClasses}>
          Like name@company.com.
        </FieldDescription>
        <FieldError match='valueMissing' className={fieldErrorClasses} role='alert'>
          <OctagonAlert size='md' className={errorIcon} />
          <span className={errorText}>Enter your email.</span>
        </FieldError>
        <FieldError match='typeMismatch' className={fieldErrorClasses} role='alert'>
          <OctagonAlert size='md' className={errorIcon} />
          <span className={errorText}>That isn't an email address.</span>
        </FieldError>
      </FieldRoot>
      <div className={toolbar}>
        <button type='submit' className={button} data-testid='send'>
          Send
        </button>
        <button type='reset' className={button} data-testid='reset'>
          Reset
        </button>
      </div>
    </form>
  );
};

/** Press Toggle disabled: the fieldset disables Email and SMS, with no prop on either. Toggle invalid hides or shows Choose a channel. */
export const FieldSet: StoryFn<typeof meta> = () => {
  const [invalid, setInvalid] = useState(true);
  const [disabled, setDisabled] = useState(false);
  const toggleInvalid = () => setInvalid(prev => !prev);
  const toggleDisabled = () => setDisabled(prev => !prev);
  return (
    <div className='flex flex-col gap-16'>
      <FieldSetRoot invalid={invalid} disabled={disabled} data-testid='fieldset' className={set}>
        <FieldSetLegend data-variant='legend' className={fieldLegendClasses}>
          Notifications
        </FieldSetLegend>
        <FieldSetDescription className={fieldDescriptionClasses}>
          Pick at least one.
        </FieldSetDescription>
        <div className={options}>
          <label className={option}>
            <input type='checkbox' name='email' className={checkbox} /> Email
          </label>
          <label className={option}>
            <input type='checkbox' name='sms' className={checkbox} /> SMS
          </label>
        </div>
        <FieldSetError className={setError} role='alert'>
          <OctagonAlert size='md' className={errorIcon} />
          <span className={errorText}>Choose a channel.</span>
        </FieldSetError>
      </FieldSetRoot>
      <div className={toolbar}>
        <button
          type='button'
          onClick={toggleInvalid}
          className={button}
          data-testid='toggle-invalid'
        >
          Toggle invalid
        </button>
        <button
          type='button'
          onClick={toggleDisabled}
          className={button}
          data-testid='toggle-disabled'
        >
          Toggle disabled
        </button>
      </div>
    </div>
  );
};

// A DS SelectButton in a Field: an outline Button trigger and the DS dropdown panel.
const selectTrigger = cn(
  'group/trigger',
  buttonBaseRecipe({ size: 'large', fullWidth: true, hasNonTextEnd: true }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const selectArrow = 'ms-auto transition-transform group-data-[state=open]/trigger:rotate-180';
const selectContent = cn(
  menuPanelClasses,
  'min-w-[max(240px,var(--reference-width))] max-w-320 max-h-(--available-height)',
);
const selectItem = cn(
  menuItemRecipe({ variant: 'default', inset: false }),
  'data-[state=checked]:bg-states-primary-active',
);
const COUNTRIES = [
  { value: 'de', label: 'Germany' },
  { value: 'fr', label: 'France' },
  { value: 'nl', label: 'Netherlands' },
];
const countries = () => COUNTRIES;

/** Click Country: the trigger takes focus and the list stays closed, as with a native select's label. Press Down Arrow or Enter to open it. The label names the trigger and the description describes it. */
export const WithSelect: StoryFn<typeof meta> = () => (
  <FieldRoot data-testid='country-field' className={root}>
    <FieldLabel className={label}>Country</FieldLabel>
    <SelectRoot items={countries} name='country'>
      <SelectTrigger className={selectTrigger} data-testid='country-trigger'>
        <SelectValueText placeholder='Choose a country' className='truncate' />
        <ChevronDown className={selectArrow} />
      </SelectTrigger>
      <SelectHiddenSelect />
      <Portal>
        <SelectPositioner>
          <SelectContent className={selectContent}>
            {COUNTRIES.map(country => (
              <SelectItem key={country.value} value={country.value} className={selectItem}>
                <SelectItemText>{country.label}</SelectItemText>
                <SelectItemIndicator className={menuItemIndicatorClasses}>
                  <Check />
                </SelectItemIndicator>
              </SelectItem>
            ))}
          </SelectContent>
        </SelectPositioner>
      </Portal>
    </SelectRoot>
    <FieldDescription className={fieldDescriptionClasses}>Where the node runs.</FieldDescription>
  </FieldRoot>
);
