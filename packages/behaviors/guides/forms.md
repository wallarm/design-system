# Forms

A form control needs a label that names it, a description and an error that describe it, and its `disabled`, `required`, `readOnly` and `invalid` states said in both HTML and ARIA. The `field` primitive ties these together, `fieldSet` groups fields, `input`, `textarea` and `passwordInput` are text fields on the kernel, and `nativeField` joins a plain input to it so the agent bridge and `observe` see it.

## A Field Around a Native Control

`FieldRoot` finds the native control inside it (an `input`, `select`, `textarea`, or an element with a control role like `combobox` or `slider`) and writes what it needs: the `id` the label's `for` names, `aria-describedby` for the description, `aria-errormessage` and `aria-invalid` while invalid, and `required`, `disabled`, `readOnly`. References only ever name parts that are mounted, so a description that comes and goes never leaves a dangling id. It finds the control a microtask after mount and again on each change inside it, so a test waits for it (`findByRole`).

```tsx title="EmailField.tsx"
import {
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldRoot,
  useNativeField,
} from '@wallarm-org/behaviors/react';

export function EmailField({ error }: { error?: string }) {
  const join = useNativeField();
  return (
    <FieldRoot required invalid={Boolean(error)}>
      <FieldLabel>Email</FieldLabel>
      <input type='email' name='email' ref={join} />
      <FieldDescription>We never share it.</FieldDescription>
      {error && <FieldError>{error}</FieldError>}
    </FieldRoot>
  );
}
```

- `invalid` sets `aria-invalid` on the control and `data-invalid` on every part; the error part then describes the control. Keep validation in your form library: the field shows its result.
- Every part gets `data-disabled`, `data-invalid`, `data-required` and `data-readonly`, so a recipe styles the label, the description and the control from the same state. The label says `data-required` also when the control itself is `required`. `data-focused` marks every part while focus is inside the field, for a focus ring around all of it.
- `name` on the root names a found control that has none of its own, like a custom control that submits under the field's name; the field takes it back when the control leaves.
- Several `FieldDescription`s share one id. Give one a `value` (`<FieldDescription value='format'>`) and it takes its own; the control names each, the shared one first.
- `useNativeField()` returns a stable ref callback that joins the input to the kernel (the `nativeField` primitive) without changing its markup or behavior: an agent can now read and fill it, and `observe` reports its changes with their source. Text written into the field a person is in is one edit, which Cmd+Z (Ctrl+Z) undoes.

## The Browser's Own Validation

Once a submit finds a native control invalid, the field's state holds the browser's message in `validity`, in the user's language. It follows the control from then on, and is `null` before that and after a form reset. The field only reads it: your component shows the message and marks the control.

```tsx title="WebsiteField.tsx"
import { FieldError, FieldLabel, FieldRoot, useFieldState } from '@wallarm-org/behaviors/react';

function WebsiteInput() {
  const error = useFieldState((state, _api, id) =>
    state.validity?.valid === false ? { id: id('error'), message: state.validity.message } : null,
  );
  return (
    <>
      <input
        type='url'
        name='website'
        required
        aria-invalid={error ? true : undefined}
        aria-errormessage={error?.id}
      />
      {error && <FieldError>{error.message}</FieldError>}
    </>
  );
}

export function WebsiteField() {
  return (
    <FieldRoot>
      <FieldLabel>Website</FieldLabel>
      <WebsiteInput />
    </FieldRoot>
  );
}
```

To show a message per problem instead, give each `FieldError` a `match`: a validity flag (`'valueMissing'`, `'typeMismatch'`, `'tooShort'`, …) renders it only while the browser reports that problem and you don't pass `invalid`, `true` always, `false` never. Without `match` an error is always rendered, and the control names it only while the field is `invalid`. The flags are in `validity.flags`, and `data-valid` marks the parts once a revealed validation passes, unless you pass `invalid` (even `false`).

```tsx title="EmailErrors.tsx"
import { FieldError, FieldLabel, FieldRoot } from '@wallarm-org/behaviors/react';

export function EmailErrors() {
  return (
    <FieldRoot>
      <FieldLabel>Email</FieldLabel>
      <input type='email' name='email' required />
      <FieldError match='valueMissing'>Enter your email.</FieldError>
      <FieldError match='typeMismatch'>That isn't an email address.</FieldError>
    </FieldRoot>
  );
}
```

A control with a check of its own, like text that isn't a date, calls `setComponentValidity(input, message)`. It blocks the submit and reaches the field like any native problem, and an empty message gives the input back the one your app had set.

## A Text Field That Says Why It Changed

`InputRoot` and `TextareaRoot` are a native `<input>` and `<textarea>` that keep their value native (`value`, `defaultValue`, `onChange`) and add `onValueChange(value, details)` with the reason: `input-change`, `clear-press`, `reset` or `imperative`. `details.cancel()` puts the text back. A form reset returns them to `defaultValue`, `data-filled` marks them while they hold text, and an agent reads and fills them. `InputGroup` holds one with icons, text and an `InputClear`: a press on the group's own text focuses the field, and the Clear button (or Escape) empties it with `clear-press`.

```tsx title="SiteSearch.tsx"
import { InputClear, InputGroup, InputRoot } from '@wallarm-org/behaviors/react';

export function SiteSearch({ onSearch }: { onSearch: (query: string) => void }) {
  return (
    <InputGroup role='group'>
      <span aria-hidden='true'>⌕</span>
      <InputRoot aria-label='Search' onValueChange={value => onSearch(value)} />
      <InputClear aria-label='Clear' keepMounted='inert' tabIndex={-1}>
        ×
      </InputClear>
    </InputGroup>
  );
}
```

`TextareaRoot` grows with its text with `autoResize` (bound it with CSS `max-height`) and submits on `submitShortcut` (`'enter'` or `'mod+enter'`), never while an input method composes.

## A Password the Person Can Show

`PasswordInputRoot` holds a `PasswordInputControl` and a `PasswordInputToggle`. The password hides again before its form submits or resets and when the page goes away, the control asks for `current-password` with no spellcheck or autocorrect, a pointer press on the toggle keeps focus in the field, and an agent never reads the value. Form attributes go on the root:

```tsx title="PasswordField.tsx"
import {
  PasswordInputControl,
  PasswordInputRoot,
  PasswordInputToggle,
} from '@wallarm-org/behaviors/react';

export function PasswordField() {
  return (
    <PasswordInputRoot name='password' required>
      <PasswordInputControl aria-label='Password' />
      <PasswordInputToggle aria-label='Show password'>👁</PasswordInputToggle>
    </PasswordInputRoot>
  );
}
```

The toggle's label stays the same; `aria-pressed` says whether the password shows. A design whose label changes instead passes `pressedState={false}`. For a password field you build by hand, `hideOnLeave(el, hide)` does the hiding.

## Say What a Field Holds

`inputHints(kind)` returns the attributes that suit what a field holds: a phone's keys and Return key, autofill, and capitals, corrections and spelling marks. Spread it on an `<input>` or `<textarea>`, with your own attributes after it:

```tsx title="OriginFields.tsx"
import { inputHints } from '@wallarm-org/behaviors';
import { FieldLabel, FieldRoot, useNativeField } from '@wallarm-org/behaviors/react';

export function OriginFields() {
  const joinIp = useNativeField();
  const joinToken = useNativeField();
  return (
    <>
      <FieldRoot>
        <FieldLabel>Origin IP</FieldLabel>
        <input {...inputHints('ip', { enter: 'next' })} name='ip' ref={joinIp} />
      </FieldRoot>
      <FieldRoot>
        <FieldLabel>API token</FieldLabel>
        <input {...inputHints('api-token')} name='token' ref={joinToken} />
      </FieldRoot>
    </>
  );
}
```

- For Wallarm's values: `ip`, `cidr`, `domain`, `regex`, `header` and `api-token`. All are kept exactly as typed, without autofill, and an `api-token` also reads `"[redacted]"` to an agent.
- For the rest: `search`, `email`, `tel`, `url`, `one-time-code`, `numeric`, `decimal`, `name`, `username`, `current-password`, `new-password`, `postal-code` and `message`.
- They're only hints: `type`, `required` and `pattern` stay yours to set.

## A Control of Your Own

A control that isn't a native element — a primitive's input part, or a composite — reads the field's state and registers itself, so the root stops writing to the DOM and the control renders the attributes itself:

```tsx title="TokenInput.tsx"
import type { ComponentProps, Ref } from 'react';
import { fieldControlAttrs } from '@wallarm-org/behaviors';
import { useFieldState } from '@wallarm-org/behaviors/react';

export function TokenInput(props: ComponentProps<'input'>) {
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
```

`fieldControlAttrs(state, id)` is the whole contract: the control's `id`, its `aria-describedby`, `aria-errormessage` and `aria-invalid`, its `data-*` states and the native `required`, `disabled` and `readOnly`. Your own props go after it, so they win. `useFieldState` returns `undefined` outside a field, and the control renders as a plain input.

Primitives with a form value of their own submit it through a native element part: `SelectHiddenSelect`, `DateInputHiddenInput`, `FileInputHiddenInput`, `OtpInputHiddenInput`, `SliderHiddenInput` (and `numberInput`'s input is itself native). Render that part with a `name`, and the value submits with the form, resets with it and takes part in its validation; don't add a hidden input of your own.

A control you write from scratch needs two more things from its form. `afterReset(event, run)` runs a task after a form's `reset` event, once the browser has put every field back, and not at all when the reset was canceled. `watchFieldsets(el, listener)` says whether a disabled `<fieldset>` around the element disables it, now and on every change; a native control knows by itself, a `div` with a role doesn't. A slot's `bind` is the place for both:

```ts title="bindRating.ts"
import { afterReset, watchFieldsets } from '@wallarm-org/behaviors';

export function bindRating(
  el: HTMLElement,
  reset: () => void,
  setDisabled: (disabled: boolean) => void,
) {
  const form = el.closest('form');
  const onReset = (event: Event) => afterReset(event, reset);
  form?.addEventListener('reset', onReset);
  const unwatch = watchFieldsets(el, setDisabled);
  return () => {
    form?.removeEventListener('reset', onReset);
    unwatch();
  };
}
```

## A Group of Fields

`FieldSetRoot` is a native `<fieldset>`, so `disabled` on it disables every native control inside, as browsers do. `FieldSetLegend` names the group, and `FieldSetDescription` and `FieldSetError` describe it.

```tsx title="Address.tsx"
import {
  FieldLabel,
  FieldRoot,
  FieldSetLegend,
  FieldSetRoot,
  useNativeField,
} from '@wallarm-org/behaviors/react';

export function Address({ disabled }: { disabled: boolean }) {
  const join = useNativeField();
  return (
    <FieldSetRoot disabled={disabled}>
      <FieldSetLegend>Shipping address</FieldSetLegend>
      <FieldRoot>
        <FieldLabel>Street</FieldLabel>
        <input name='street' ref={join} />
      </FieldRoot>
    </FieldSetRoot>
  );
}
```

## Agents and Forms

A field's label is how the agent bridge names its control (`snapshot` lists it as `{ label: 'Email', value: '' }`), so an unlabeled control is one an agent can't find. Mark a password or token with `data-agent-secret` and its value reaches the model as `"[redacted]"`; mark a field only a person may submit with `data-agent-human`. See [Agents](agents.md).
