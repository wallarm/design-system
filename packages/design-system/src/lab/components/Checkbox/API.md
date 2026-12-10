# Lab Checkbox and CheckboxGroup — API sketch

Checkbox on the behaviors `checkbox` primitive (APG `checkbox`, a native `<input type="checkbox">`
inside a `<label>`, tri-state through the `checked` behavior) and CheckboxGroup on the
`checkboxGroup` primitive (`role="group"`, its value through `createSelection`, multiple). Styled
1:1 like `components/Checkbox`. No Ark/Zag type or import; flat named exports only.

## Parts

| Part | Element (`ref` lands on) | `data-slot` | Test id |
| --- | --- | --- | --- |
| `Checkbox` | `<label>` (layout) + `<input type="checkbox">` (the control; `ref` and consumer props) | `checkbox` (input: `checkbox-input`) | `{id}` on the label, `{id}--input` (new) |
| `CheckboxIndicator` | `div` wrapper around the box (`aria-hidden`) | box: `checkbox-control` | `{id}--indicator` |
| `CheckboxLabel` | `span` | `checkbox-label` | `{id}--label` |
| `CheckboxDescription` | `p` | `checkbox-description` | `{id}--description` |
| `CheckboxGroup` | `div` `role="group"` | `checkbox-group` | `{id}` or `{parent}--group` |

Inside a `CheckboxGroup`, a `Checkbox` takes its checked state, `name`, `disabled`, `invalid` and
`readOnly` (each ORed with its own) from the group; its `value` is its key in the group's value and its form value.

## Props

```ts
type CheckboxCheckedState = boolean | 'indeterminate';
type CheckboxCheckedChangeReason = 'press' | 'reset' | 'restore' | 'imperative';
type CheckboxCheckedChangeDetails = ChangeDetails<CheckboxCheckedChangeReason>; // reason, event, cancel()
type CheckboxGroupValueChangeReason = 'item-press' | 'reset' | 'restore' | 'imperative';
type CheckboxGroupValueChangeDetails = ChangeDetails<CheckboxGroupValueChangeReason>;

interface CheckboxProps
  extends Omit<ComponentPropsWithRef<'input'>,
      'type' | 'checked' | 'defaultChecked' | 'value' | 'onChange' | 'children'>,
    TestableProps {
  checked?: CheckboxCheckedState;
  defaultChecked?: CheckboxCheckedState;
  onCheckedChange?: (checked: CheckboxCheckedState, details: CheckboxCheckedChangeDetails) => void;
  value?: string;            // form value (default "on"); the key inside a CheckboxGroup
  invalid?: boolean;         // aria-invalid on the <input>; readOnly blocks a press (both: Field default)
  parent?: boolean;          // new: the group's select all (inside a CheckboxGroup)
  // name, disabled, required, form, aria-*, data-*, id, ref, handlers → the <input>
  // className, style, data-testid → the <label>
  children?: ReactNode;      // inside the label, before the input
}
interface CheckboxIndicatorProps extends ComponentPropsWithRef<'div'>, TestableProps {}
interface CheckboxLabelProps extends ComponentPropsWithRef<'span'>, TestableProps { asChild?: boolean }
interface CheckboxDescriptionProps
  extends Omit<ComponentPropsWithRef<'p'>, 'color'>, TestableProps { asChild?: boolean }

interface CheckboxGroupProps
  extends Omit<ComponentPropsWithRef<'div'>, 'defaultValue' | 'onChange'>, TestableProps {
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[], details: CheckboxGroupValueChangeDetails) => void;
  name?: string;             // every checkbox's name
  disabled?: boolean;        // disables every checkbox
  invalid?: boolean;         // marks every checkbox invalid
  readOnly?: boolean;        // every checkbox read-only (Ark getItemProps); nothing on the group
  variant?: 'default' | 'card';
  parentCounts?: 'all' | 'enabled'; // new: what a parent counts ('enabled': DS SelectionAll)
  allValues?: string[];      // new: every value a parent checks (renders it right on the server)
  asChild?: boolean;
}
```

Rules (spec §5.6): `checked`/`defaultChecked`/`onCheckedChange` and `value`/`defaultValue`/
`onValueChange` (1); `(value, details)` with `cancel()` (2); a group always holds `string[]` (it is
multiple by nature) (3); only DS/behaviors and DOM types (4); `Checkbox*` flat names, `disabled` on
`CheckboxGroup` and `Checkbox` (5); `ref` and consumer props on the `<input>`, the label is the
layout wrapper (keeps `className`/`style`/`data-testid`) (6); `asChild`, `className`, `style` pass
through (7) — not on `Checkbox` (its label must hold the input) nor on `CheckboxIndicator` (a
wrapper plus the `Checkmark` box); styling keys on `data-slot`, `data-state`, `data-disabled` (8); `variant` is a prop (9);
test ids cascade as today, plus `--input` (10).

## Usage

```tsx
const ALL = ['react', 'solid', 'vue'];
const [value, setValue] = useState<string[]>(['vue']);

const handleAllChange = () => setValue(toggleAll(ALL, value)); // from @wallarm-org/behaviors

<Checkbox checked={groupChecked(ALL, value)} onCheckedChange={handleAllChange}>
  <CheckboxIndicator />
  <CheckboxLabel>All frameworks</CheckboxLabel>
</Checkbox>
<CheckboxGroup name='framework' value={value} onValueChange={setValue} data-testid='frameworks'>
  <Checkbox value='react'>
    <CheckboxIndicator />
    <CheckboxLabel>React</CheckboxLabel>
    <CheckboxDescription>A UI library.</CheckboxDescription>
  </Checkbox>
  …
</CheckboxGroup>
```

A `Checkbox` with `parent` inside the group is its "select all" (new, behaviors `parent`): checked,
unchecked or indeterminate from the items, a press checks every enabled one (unchecks them once all
are), its input names them in `aria-controls` and submits nothing. `parentCounts='enabled'` is DS
`SelectionAll`'s rule (only enabled items count; disabled parent without one), pinned against DS
Selection in `Checkbox.test.tsx`. The one difference: DS `selectAll`/`clear` drop selected disabled
items; the parent keeps them. A plain `Checkbox` outside the group with `groupChecked`/`toggleAll`
still works.

## In a lab Field (R66, R58)

- **A single `Checkbox`** is the Field's control part: its `<input>` takes the control id (the
  `FieldLabel`'s `for`, so a label click toggles it), `aria-describedby` (the `FieldDescription`,
  while mounted) and `aria-errormessage` (the `FieldError`, while mounted and invalid). `disabled`,
  `required`, `invalid` and `readOnly` are `own ?? field`, key by key (R56). The checkbox's own
  `CheckboxLabel`/`CheckboxDescription` win `aria-labelledby`/`aria-describedby` when mounted,
  so a `FieldDescription` beside a mounted `CheckboxDescription` no longer describes the input
  (Ark's input always names the field's helper text).
- A valid input leaves `aria-invalid` out; Ark renders `aria-invalid="false"` (same meaning to
  assistive tech).
- **Not copied from Ark:** the checkbox label part taking the field's label id (`field::<id>::label`),
  which puts that id on two elements next to a `FieldLabel` (Task 1 W2). Ark's hidden input has no
  `aria-errormessage`; the lab's references the mounted error only.
- **Inside a `CheckboxGroup`** a checkbox takes nothing from the Field and keeps its own ids (DS
  passes `ids: {}`).
- **`CheckboxGroup`**: `disabled ?? fieldset.disabled`, `invalid ?? fieldset.invalid` from a
  fieldset-mode Field (Ark `useCheckboxGroup`); `invalid` reaches every item, as Ark's
  `getItemProps`. In a `div` Field (a wrapped group) it takes nothing, but stands as the control
  part, so the Field writes nothing to its first input; it gets the control id and is named by the
  `FieldLabel` while one is mounted (Ark: nothing names it).

## Migration (`MIGRATION.md` → `checkbox-api`)

| Today | Lab |
| --- | --- |
| `Checkbox` (`ArkUiCheckbox.RootProps`) | `Checkbox` (own props, no Ark type) |
| `checked`, `defaultChecked` (`CheckboxCheckedState`) | same values (`boolean \| 'indeterminate'`) |
| `onCheckedChange({ checked })` (Ark details) | `onCheckedChange(checked, details)` — `details.cancel()` vetoes |
| `value`, `name`, `disabled`, `required`, `form` | same (now attributes of the `<input>`) |
| `invalid` | same: `aria-invalid` on the `<input>`, `data-invalid` on the parts (the DS draws no invalid look) |
| `readOnly` | same: a press and Space do nothing, focus stays; `data-readonly` on the parts, and `aria-readonly` on the input (new, UI SDK; Zag puts nothing there) |
| `ids` | gone: pass `id` (the input's) |
| `ref` → `HTMLLabelElement` | `ref` → `HTMLInputElement` |
| `data-*`/`aria-*`/handlers on the `<label>` | on the `<input>` (metrics contract: the interactive node); `className`, `style`, `data-testid` stay on the label |
| `CheckboxIndicator` (no props) | same; takes `div` props (on the wrapper) and a test id |
| `asChild` on the label (Ark `RootProps`) | gone: the label must hold the input |
| `CheckboxLabel`, `CheckboxDescription` | same; `asChild` new; the input is labelled by the label (`aria-labelledby`) and described by the description (`aria-describedby`, new) |
| `CheckboxGroup` `value`, `defaultValue`, `name`, `disabled`, `variant`, `data-testid` | same |
| `CheckboxGroup` `onValueChange(value)` | `onValueChange(value, details)` with `cancel()` |
| `CheckboxGroup` `invalid` | same: every item is invalid |
| `CheckboxGroup` `readOnly` | same (R213): every item read-only, `data-readonly` on its parts, `aria-readonly` on each input (new), nothing on the group; a press and Space do nothing, focus stays |
| `CheckboxGroup` `maxSelectedValues` | gone: cancel the change in `onValueChange` |
| `CheckboxGroup` `required`, `form` | absent in DS and lab; deferred (R214) |
| — | `className`, `ref`, `asChild` on `CheckboxGroup` (new) |
| `fieldSlot: 'checkbox-group'` (Field renders a fieldset) | same, for the lab `Field` |
| in a DS `Field` (Ark): control id, describedby, `disabled`/`required`/`invalid`/`readOnly` from the Field | the same from the lab `Field` (`Lab/Field`), `own ?? field`; plus `aria-errormessage`; inside a DS Field it takes nothing |
| the Ark label part takes `field::<id>::label` (a duplicate id next to a `FieldLabel`) | not copied |
| `CheckboxGroup` in a DS fieldset-mode Field: `disabled` / `invalid` from it | the same from a lab fieldset-mode Field |
| test ids `{id}`, `--indicator`, `--label`, `--description`, `--group` | same; `--input` new |
| `data-scope`/`data-part`, Zag ids | gone; style on `data-slot` and state attributes |
