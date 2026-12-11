import { type ComponentProps, type FormEvent, type KeyboardEvent, type Ref, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { fieldControlAttrs, type PathNode } from '@wallarm-org/behaviors';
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
  useFieldState,
  useNativeField,
} from '@wallarm-org/behaviors/react';
import { Check, ChevronDown, OctagonAlert } from './icons';

const meta = {
  title: 'Behaviors/Primitives/Field',
  component: FieldRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof FieldRoot>;

export default meta;

/** Click Email: the label focuses the input. Press Invalid: the box turns red and the error shows. Disabled dims the field, Read-only keeps it focusable but fixed, and Description removes the hint, so the input stops naming it. */
export const FoundControl: StoryFn<typeof meta> = () => {
  const [invalid, setInvalid] = useState(false);
  const [disabled, setDisabled] = useState(false);
  const [readOnly, setReadOnly] = useState(false);
  const [described, setDescribed] = useState(true);

  const toggleInvalid = () => setInvalid(prev => !prev);
  const toggleDisabled = () => setDisabled(prev => !prev);
  const toggleReadOnly = () => setReadOnly(prev => !prev);
  const toggleDescribed = () => setDescribed(prev => !prev);

  return (
    <>
      <FieldRoot
        invalid={invalid}
        disabled={disabled}
        readOnly={readOnly}
        required
        data-testid='field'
      >
        <FieldLabel>
          Email
          <span aria-hidden='true'>*</span>
        </FieldLabel>
        <input type='email' placeholder='name@company.com' data-testid='input' />
        {described && <FieldDescription>We never share it.</FieldDescription>}
        {invalid && (
          <FieldError role='alert'>
            <OctagonAlert />
            Enter a valid email.
          </FieldError>
        )}
      </FieldRoot>
      <div>
        <button
          type='button'
          aria-pressed={invalid}
          onClick={toggleInvalid}
          data-testid='toggle-invalid'
        >
          Invalid
        </button>
        <button
          type='button'
          aria-pressed={disabled}
          onClick={toggleDisabled}
          data-testid='toggle-disabled'
        >
          Disabled
        </button>
        <button
          type='button'
          aria-pressed={readOnly}
          onClick={toggleReadOnly}
          data-testid='toggle-readonly'
        >
          Read-only
        </button>
        <button
          type='button'
          aria-pressed={described}
          onClick={toggleDescribed}
          data-testid='toggle-description'
        >
          Description
        </button>
      </div>
    </>
  );
};

/** Press Send with the field empty: "Enter your email." shows. Type "ada": it turns into "That isn't an email address.". Finish the address: both go, and the label turns green from `data-valid`. Reset hides them again. */
export const ErrorPerProblem: StoryFn<typeof meta> = () => {
  const handleSubmit = (event: FormEvent) => event.preventDefault();
  return (
    <form onSubmit={handleSubmit}>
      <FieldRoot name='email' data-testid='field'>
        <FieldLabel>Email</FieldLabel>
        <input type='email' required data-testid='input' />
        <FieldDescription value='format'>Like name@company.com.</FieldDescription>
        <FieldError match='valueMissing' role='alert'>
          <OctagonAlert />
          Enter your email.
        </FieldError>
        <FieldError match='typeMismatch' role='alert'>
          <OctagonAlert />
          That isn't an email address.
        </FieldError>
      </FieldRoot>
      <div>
        <button type='reset' data-testid='reset'>
          Reset
        </button>
        <button type='submit' data-testid='send'>
          Send
        </button>
      </div>
    </form>
  );
};

/** The browser's own message, in the reader's language: `useFieldState` reads `validity` once a submit reveals it. */
function BrowserMessage() {
  const message = useFieldState(state => state.validity?.message);
  return message ? (
    <FieldError match role='alert'>
      <OctagonAlert />
      {message}
    </FieldError>
  ) : null;
}

/** Press Save: the browser's own message for a value that isn't a URL shows under the field, in the browser's language. Type `https://example.com`: it goes. */
export const BrowserValidity: StoryFn<typeof meta> = () => {
  const handleSubmit = (event: FormEvent) => event.preventDefault();
  return (
    <form onSubmit={handleSubmit}>
      <FieldRoot data-testid='field-validity'>
        <FieldLabel>Webhook</FieldLabel>
        <input type='url' name='webhook' required defaultValue='hooks example' />
        <BrowserMessage />
      </FieldRoot>
      <div>
        <button type='submit'>Save</button>
      </div>
    </form>
  );
};

/** Press Disabled: the fieldset disables Email and SMS, with no prop on either. Invalid hides or shows Choose a channel. */
export const FieldSet: StoryFn<typeof meta> = () => {
  const [invalid, setInvalid] = useState(true);
  const [disabled, setDisabled] = useState(false);

  const toggleInvalid = () => setInvalid(prev => !prev);
  const toggleDisabled = () => setDisabled(prev => !prev);

  return (
    <>
      <FieldSetRoot invalid={invalid} disabled={disabled} data-testid='fieldset'>
        <FieldSetLegend>Notifications</FieldSetLegend>
        <FieldSetDescription>Pick at least one.</FieldSetDescription>
        <label>
          <input type='checkbox' name='email' /> Email
        </label>
        <label>
          <input type='checkbox' name='sms' /> SMS
        </label>
        {invalid && (
          <FieldSetError role='alert'>
            <OctagonAlert />
            Choose a channel.
          </FieldSetError>
        )}
      </FieldSetRoot>
      <div>
        <button
          type='button'
          aria-pressed={invalid}
          onClick={toggleInvalid}
          data-testid='toggle-invalid'
        >
          Invalid
        </button>
        <button
          type='button'
          aria-pressed={disabled}
          onClick={toggleDisabled}
          data-testid='toggle-disabled'
        >
          Disabled
        </button>
      </div>
    </>
  );
};

const COUNTRIES: PathNode[] = [
  { value: 'de', label: 'Germany' },
  { value: 'fr', label: 'France' },
  { value: 'nl', label: 'Netherlands' },
];
const countries = () => COUNTRIES;

/** Click Country: the list opens. The label names the trigger and the description describes it. */
export const WithSelect: StoryFn<typeof meta> = () => (
  <FieldRoot data-testid='country-field'>
    <FieldLabel>Country</FieldLabel>
    <SelectRoot
      items={countries}
      name='country'
      positioning={{ placement: 'bottom-start', gutter: 4 }}
    >
      <SelectTrigger data-testid='country-trigger'>
        <SelectValueText placeholder='Choose a country' />
        <ChevronDown />
      </SelectTrigger>
      <SelectHiddenSelect />
      <Portal>
        <SelectPositioner>
          <SelectContent>
            {COUNTRIES.map(country => (
              <SelectItem key={country.value} value={country.value}>
                <SelectItemText>{country.label}</SelectItemText>
                <SelectItemIndicator>
                  <Check />
                </SelectItemIndicator>
              </SelectItem>
            ))}
          </SelectContent>
        </SelectPositioner>
      </Portal>
    </SelectRoot>
    <FieldDescription>Where the node runs.</FieldDescription>
  </FieldRoot>
);

/** A control of your own: it reads the field's state and registers with `adopt`, so the root writes nothing to it. */
function TokenControl(props: ComponentProps<'input'>) {
  const field = useFieldState((state, api, id) => ({
    attrs: fieldControlAttrs(state, id),
    adopt: api.adopt,
  }));
  return (
    <input
      {...(field?.attrs as ComponentProps<'input'>)}
      {...props}
      ref={field?.adopt as Ref<HTMLInputElement>}
    />
  );
}

/** Type in API token: the control renders `fieldControlAttrs` itself, so the label still names it and the hint describes it. Press Invalid: the control renders `aria-invalid` and names the error. */
export const OwnControl: StoryFn<typeof meta> = () => {
  const [invalid, setInvalid] = useState(false);

  const toggleInvalid = () => setInvalid(prev => !prev);

  return (
    <>
      <FieldRoot invalid={invalid} data-testid='field-own'>
        <FieldLabel>API token</FieldLabel>
        <TokenControl placeholder='wk_…' spellCheck={false} />
        <FieldDescription>Starts with wk_.</FieldDescription>
        {invalid && (
          <FieldError role='alert'>
            <OctagonAlert />
            The token has expired.
          </FieldError>
        )}
      </FieldRoot>
      <div>
        <button type='button' aria-pressed={invalid} onClick={toggleInvalid}>
          Invalid
        </button>
      </div>
    </>
  );
};

/** Click Share with the team: a label's `for` can't name a `div`, so the control gets `aria-labelledby`, and a click on the label focuses it and clicks it, as a native checkbox's would. */
export const RoleControl: StoryFn<typeof meta> = () => {
  const [checked, setChecked] = useState(false);

  const handleToggle = () => setChecked(prev => !prev);
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== ' ') return;
    event.preventDefault();
    handleToggle();
  };

  return (
    <FieldRoot data-testid='field-role'>
      <FieldLabel>Share with the team</FieldLabel>
      <div
        role='checkbox'
        aria-checked={checked}
        tabIndex={0}
        onClick={handleToggle}
        onKeyDown={handleKeyDown}
        data-testid='field-role-control'
      >
        {checked ? <Check /> : null}
      </div>
      <FieldDescription>Everyone in the team sees the rule.</FieldDescription>
    </FieldRoot>
  );
};

/** A plain `input` joined with `useNativeField`: an agent's snapshot lists it as `native-field` with its value, and its `setValue` types into it. The markup doesn't change. */
export const NativeField: StoryFn<typeof meta> = () => {
  const join = useNativeField();
  return (
    <FieldRoot data-testid='field-native'>
      <FieldLabel>Name</FieldLabel>
      <input name='name' ref={join} placeholder='Ada Lovelace' />
    </FieldRoot>
  );
};
