# Lab Field — API sketch

Field on the behaviors `field` and `fieldSet` primitives (ported from UI SDK `components/field/*`,
with Ark's ids and attributes), styled 1:1 like `components/Field`. No Ark/Zag type or import; flat
named exports only. Same props as the DS Field; what changes is that every lab control reads it.

## Parts

| Part | Element (`ref` lands on) | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `Field` | `div` (the kernel `FieldRoot`); a `<fieldset>` (`FieldSetRoot`) when a direct child is a `CheckboxGroup` | `group` | `field` | `{id}` |
| `FieldLabel` | `label` (kernel `FieldLabel`: `for` = the control id); a plain `label` outside a Field or in a fieldset-mode one | — | `field-label` | `{id}--label` |
| `FieldDescription` | `p` (kernel `FieldDescription`, or `FieldSetDescription` in fieldset mode) | — | `field-description` | `{id}--description` |
| `FieldError` | `div` (kernel `FieldError` / `FieldSetError`), always rendered | `alert` | `field-error` | `{id}--error` |
| `FieldLegend` | `legend` (kernel `FieldSetLegend` in fieldset mode) | — | `field-legend` | `{id}--legend` |
| `FieldIndicator` | DS `Text`: `*` in a required Field, else `(Optional)` | — | — | `{id}--indicator` |
| `FieldAction` | `button type="button"` (or the `asChild` child) | — | — | `{id}--action` |
| `FieldContent`, `FieldGroup`, `FieldSet`, `FieldTitle` | the DS parts themselves, re-exported (no Ark in them) | — | as the DS | as the DS |
| `FieldSeparator` | the lab `Separator` (`separator` primitive, decorative as the DS) | — | as the DS | `{id}--separator` |

Redrawn here because the DS part reaches Ark: `Field`, `FieldLabel`, `FieldDescription`,
`FieldError`, `FieldIndicator`; `FieldLegend` (it needs the legend slot) and `FieldAction` (for
`type="button"`; its link color is `color`, R209). Their classes are imported from `components/Field/classes.ts`; the markup is redrawn (see README → Hand-written).

For lab controls and custom readers, `index.ts` also exports `useField()` (Ark's
`useFieldContext()` shape: `disabled`, `invalid`, `readOnly`, `required`, `ids`, plus
`ariaDescribedby` / `ariaLabelledby` while the part is mounted), `useFieldControl()` (the control
attrs and the control-part ref) and `useFieldSet()`. `FieldControlScope` and `definedProps` are
internal: lab controls import them from `./FieldContext` (R209).

Exports: `Field`, `FieldLabel`, `FieldDescription`, `FieldError`, `FieldLegend`, `FieldIndicator`,
`FieldAction`, `FieldContent`, `FieldGroup`, `FieldSeparator`, `FieldSet`, `FieldTitle`, `useField`,
`useFieldControl`, `useFieldSet`; types `FieldProps`, `FieldLabelProps`, `FieldDescriptionProps`,
`FieldErrorProps`, `FieldLegendProps`, `FieldIndicatorProps`, `FieldActionProps`,
`FieldActionColor`, `FieldContentProps`, `FieldGroupProps`, `FieldSeparatorProps`,
`FieldSetProps`, `FieldTitleProps`, `FieldContextValue`, `FieldControl`, `FieldSetContextValue`.

## Props

```ts
interface FieldProps extends Omit<HTMLAttributes<HTMLElement>, 'className'>, TestableProps {
  id?: string;                // the control's id; part ids derive from it. Default useId()
  orientation?: 'vertical' | 'horizontal' | 'responsive';  // default 'vertical'
  disabled?: boolean;         // default: an enclosing fieldset-mode Field's (R58)
  invalid?: boolean;
  readOnly?: boolean;
  required?: boolean;
  ref?: Ref<HTMLElement>;
}
type FieldLabelProps = ComponentPropsWithRef<'label'> & TestableProps & { asChild?: boolean };
type FieldDescriptionProps = ComponentPropsWithRef<'p'> & TestableProps;
type FieldErrorProps = ComponentPropsWithRef<'div'> & TestableProps;
interface FieldLegendProps extends ComponentPropsWithRef<'legend'>, TestableProps {
  variant?: 'legend' | 'label';   // default 'legend'
}
interface FieldActionProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className' | 'color' | 'disabled' | 'type'> {
  asChild?: boolean;
  color?: FieldActionColor;   // the link color (DS linkVariants type); the button is type="button"
  ref?: Ref<HTMLButtonElement>;
}
```

## Usage

```tsx
<Field invalid required>
  <FieldLabel>
    Email <FieldIndicator />
  </FieldLabel>
  <Input placeholder='name@example.com' />
  <FieldDescription>We never share it.</FieldDescription>
  <FieldError>Enter a valid email.</FieldError>
</Field>
```

## Two control modes (R54, UI SDK's)

- **Control part.** A lab control (Input, Textarea, PasswordInput, Select, Checkbox, Switch,
  Slider, NumberInput, FileUpload, and in a `div` Field a RadioGroup or wrapped CheckboxGroup)
  calls `useFieldControl()`, renders the attrs under its own props and registers its element (UI
  SDK `adopt`). React renders every attribute; the Field writes nothing to the DOM. A control part with its own `id` keeps it,
  and `FieldLabel`'s `for` follows it (R57).
- **Found control.** With no control part registered, the root finds the first control in its
  subtree (UI SDK `controlSelector` / `findControl`: a native `<input>`, `<select>`, `<textarea>`,
  a DS control or an element with a control role) and writes the attrs onto it (UI SDK
  `bindFoundControl`): a microtask find, a `MutationObserver` on the root, and on release only the
  attributes the field wrote are removed. An attribute the author set is never overwritten; the
  author's own `aria-describedby` comes first, the Field's ids after it. A control in a nested
  Field belongs to that Field. A found control that a `<label for>` cannot name gets
  `aria-labelledby` = the label id while the label is mounted, and a `FieldLabel` click does
  what the browser does for a native control: it focuses the control, then clicks it (only the
  focus in a read-only Field, nothing in a disabled one, nothing from a link or button inside
  the label or a click that ends a text selection).
- Ark has only the first mode: a plain `<input>` in a DS Field gets nothing. The second is an
  improvement, kept.

## Ids and references (R55, Ark's)

- `<id> = props.id ?? useId()`. Root `field::<id>`, label `field::<id>::label`, description
  `field::<id>::helper-text`, error `field::<id>::error-text`, control `<id>`. Fieldset mode:
  legend `fieldset::<id>::legend`, description `fieldset::<id>::helper-text`, error
  `fieldset::<id>::error-text`; the `<fieldset>` has no id.
- Control attrs: `aria-describedby` = the description, only while it is mounted;
  `aria-errormessage` = the error, only while it is mounted **and** the Field is invalid (the error
  is never in `aria-describedby`); `aria-invalid="true"` when invalid; native `required`,
  `disabled`, `readOnly`; `data-invalid`, `data-required`, `data-readonly` as `""`. The root has
  `data-invalid`, `data-disabled`, `data-readonly` (no `data-required`, as Ark).
- No idref names a missing element: references follow mount and unmount (a `FieldDescription`
  mounted later adds `aria-describedby`; unmounting it removes it). One exception, as Ark: with no
  control at all, the label's `for` names nothing. A found control a label cannot name (a `div`
  with a control role) still takes the id; the label's click focuses and clicks it.
- A consumer `id` on `FieldLabel`, `FieldDescription`, `FieldError` or `FieldLegend` becomes the
  Field's id for that slot, so every reference names it (from the second render; the first has
  the generated id). With Ark the part takes the id and every reference to it dangles. Two parts
  of one slot that both carry an id share the slot: unmounting one drops the other back to the
  generated id.
- A consumer `data-testid` on a sub-part is dropped: the slot test id wins (DS quirk, kept).
- Not ported from UI SDK (DS Field has none): the invalid-focus claim and error announcements.
  The kernel's additive UI SDK state reaches the twin's parts unasked and changes no look (no DS
  selector reads it): `data-focused` while focus is inside, and `data-required` on the label when
  the control itself is required. `data-valid` never shows: the twin always passes `invalid`
  (default `false`), which UI SDK reads as the app deciding.
  The twin opts out of the rest by not passing it: no `match` on `FieldError` (always rendered,
  the DS contract), no `name`, no keyed `FieldDescription` (descriptions share one id, as Ark's).
  Ark's `data-scope` / `data-part` are not rendered (no DS selector reads them).

## Precedence (R56)

`own ?? field`, key by key, and `undefined` never erases the Field's value: `<Input invalid={false}
disabled={false}>` in an invalid, disabled Field is valid and enabled; `<Select>` with no
`disabled` prop in a disabled Field is disabled. Ark spreads `{...field, ...props}`, so
`disabled={undefined}` erases the Field's value (that is how the DS Select loses a Field's
`disabled`): an oracle bug, not copied. `definedProps(props)` (internal, `./FieldContext`) is the
helper lab controls use.
Slider keeps DS's `error || field.invalid` (`components/Slider/Slider.tsx:86`), DS's own split, as
`invalid || field.invalid` (the lab `invalid` is the DS `error`), and so does FileUpload
(`components/FileUpload/FileUpload.tsx`); NumberInput takes `invalid ?? field.invalid` (R70).

| Control | Control part | Takes from the Field |
| --- | --- | --- |
| NumberInput (R70) | the `input` (`role=spinbutton`); the steppers' `aria-controls` follow its id | the control id, `aria-describedby`, `aria-errormessage` (while the NumberInput is invalid), `required`, `disabled`, `readOnly`; `invalid = invalid ?? field.invalid` |
| FileUpload | the hidden `input type=file` (`aria-hidden`), so a label click opens the picker (canceled while it is blocked) | the control id and `aria-describedby` on the hidden input; the `FieldLabel` names the Dropzone (`aria-labelledby`, while mounted); `disabled`, `readOnly`, `required` own `??` Field; `invalid = invalid \|\| field.invalid` (DS `error \|\| field.invalid`; `error` is `invalid`, `file-upload-api` #1) |

## Inheritance (R58, Ark's, through React context)

- A Field's `disabled` defaults to an enclosing fieldset-mode Field's `disabled`. Nothing else
  inherits into a Field.
- CheckboxGroup and RadioGroup take `disabled` and `invalid` from a fieldset-mode Field. A
  RadioGroup takes nothing from a `div` Field (Ark's radio group reads only the Fieldset).
- A native `<fieldset disabled>` still disables native controls.

## Fieldset mode (R59)

- The Field renders a `<fieldset>` when a direct child carries `fieldSlot === 'checkbox-group'`
  (`checkContainCheckboxGroup` from `components/Field/utils.ts`, Ark-free; the lab CheckboxGroup is
  tagged).
- `aria-labelledby` is the legend id only while a `FieldLegend` is mounted.
- `aria-describedby` is the error (invalid and mounted), then the description (mounted), in
  Ark's order.
- Only `disabled` (native, plus `data-disabled`) and `invalid` reach the `<fieldset>`;
  `required`, `readOnly`, `ids` and `target` are not rendered.
- A `FieldLabel` inside a fieldset-mode Field is a plain label (no id, no `for`), as Ark's.
- The `FieldSet` part stays a plain `<fieldset>` re-exported from DS (R60): it has no context, so
  a `FieldDescription` inside it wires nothing, as today.

## DS / Ark bugs not copied

| DS / Ark | Lab |
| --- | --- |
| `disabled={undefined}` erases the Field's value; the DS Select in a disabled Field stays enabled (R56) | `own ?? field`; the Select is disabled |
| a control with its own `id` leaves `FieldLabel htmlFor` dangling (R57) | the label follows the control's id |
| a fieldset-mode Field's `aria-labelledby` names a legend id no element has (`FieldLegend` never takes it) (R59) | the legend takes the id; `aria-labelledby` only while it is mounted |
| `required` / `readOnly` leak onto the `<fieldset>` (R59) | not rendered |
| a consumer `id` on a sub-part leaves the references to it dangling | the consumer id becomes the slot's id |
| `FieldIndicator` throws outside a Field (R61) | renders `(Optional)` |
| `FieldAction` has no native `type`, so it submits its form (R61) | `type="button"` (an `asChild` child keeps its own) |
| the Checkbox / Switch label part takes `field::<id>::label`, so next to a `FieldLabel` the id exists twice (R66) | not copied |
| the Select trigger has no description, so `FieldDescription` / `FieldError` are never heard on it (R65) | the trigger takes both |
| the Select's hidden `<select>` takes the control id, so a label click opens Chrome's native picker | the trigger takes it: the label clicks it and the list opens, as UI SDK's |
| the Select search input takes the Field's control id, the hidden select's too (R64, W6) | fenced (`FieldControlScope value={null}`) |
| a plain `<input>` in a DS Field gets nothing (R54) | found and wired |
| the NumberInput in an invalid Field with a mounted `FieldError` has no `aria-errormessage` (R70, N14) | it names the error |

DS quirks kept, for look or harmless (R61): the dead `data-[invalid=true]` (root) and
`group-data-[disabled=true]` (label) selectors (Ark renders `data-invalid=""`, so they never
match), `FieldTitle`'s `data-slot="field-label"`, no `aria-hidden` on `FieldIndicator`, a
consumer `data-testid` on a sub-part dropped.

Differences that are not bugs (named in the story overview): a RadioGroup or wrapped
CheckboxGroup in a `div` Field is the control part, takes the control id and is named by the
`FieldLabel` (Ark's `radio-group:<id>:label` names nothing); the Checkbox and Switch inputs take
`aria-errormessage`; a mounted CheckboxLabel / SwitchLabel names the input instead of the
`FieldLabel`, and a mounted CheckboxDescription / SwitchDescription replaces the
`FieldDescription`; the Select trigger and the Checkbox / Switch inputs leave `aria-invalid` /
`aria-required` out when false (Ark renders `"false"`; assistive tech hears the same).

## Migration (`MIGRATION.md` → `field-api`)

| Today | Lab |
| --- | --- |
| `import { Field, FieldLabel, … } from '@wallarm-org/design-system'` (or `components/Field`) | the same names from the lab Field; props unchanged |
| `FieldAction`, `FieldIndicator` from `components/Field` (not in the package root) | exported from the lab Field |
| `FieldAction type='…'` (the link color), `FieldActionType` | `color='…'`, `FieldActionColor` (`field-api` #1) |
| DS controls (`Input`, `Select`, `Checkbox`…) inside | the lab controls; a DS control or a native one is found and wired (R54) |
| `useFieldContext()` from `@ark-ui/react/field` | `useField()` (same shape, plus `ariaDescribedby` / `ariaLabelledby`); `useFieldControl()` for the control attrs |
| `<Select>` in a disabled Field stays enabled | it is disabled; pass `disabled={false}` to opt out |
| an own control `id` with a `FieldLabel` (label names nothing) | the label follows the id |
| `FieldAction` submits its form | `type="button"` |
| `FieldIndicator` outside a Field throws | renders `(Optional)` |
| `data-scope` / `data-part`, Zag ids on the parts | gone; style on `data-slot` and state attributes; the part ids are Ark's |
