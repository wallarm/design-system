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

Inside a `CheckboxGroup`, a `Checkbox` takes its checked state, `name` and `disabled` from the
group; its `value` is its key in the group's value and its form value.

## Props

```ts
type CheckboxCheckedState = boolean | 'indeterminate';
type CheckboxChangeDetails = ChangeDetails<'press' | 'reset'>;           // reason, event, cancel()
type CheckboxGroupChangeDetails = ChangeDetails<'item-press' | 'reset'>;

interface CheckboxProps
  extends Omit<ComponentPropsWithRef<'input'>,
      'type' | 'checked' | 'defaultChecked' | 'value' | 'onChange' | 'children'>,
    TestableProps {
  checked?: CheckboxCheckedState;
  defaultChecked?: CheckboxCheckedState;
  onCheckedChange?: (checked: CheckboxCheckedState, details: CheckboxChangeDetails) => void;
  value?: string;            // form value (default "on"); the key inside a CheckboxGroup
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
  onValueChange?: (value: string[], details: CheckboxGroupChangeDetails) => void;
  name?: string;             // every checkbox's name
  disabled?: boolean;        // disables every checkbox
  variant?: 'default' | 'card';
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

The "select all" parent is a plain `Checkbox` outside the group; inside one it would be an item.

## Migration (today → lab)

| Today | Lab |
| --- | --- |
| `Checkbox` (`ArkUiCheckbox.RootProps`) | `Checkbox` (own props, no Ark type) |
| `checked`, `defaultChecked` (`CheckboxCheckedState`) | same values (`boolean \| 'indeterminate'`) |
| `onCheckedChange({ checked })` (Ark details) | `onCheckedChange(checked, details)` — `details.cancel()` vetoes |
| `value`, `name`, `disabled`, `required`, `form` | same (now attributes of the `<input>`) |
| `invalid` | `aria-invalid` (lands on the `<input>`; the DS draws no invalid look) |
| `readOnly` | gone: control `checked` and ignore the change |
| `ids` | gone: pass `id` (the input's) |
| `ref` → `HTMLLabelElement` | `ref` → `HTMLInputElement` |
| `data-*`/`aria-*`/handlers on the `<label>` | on the `<input>` (metrics contract: the interactive node); `className`, `style`, `data-testid` stay on the label |
| `CheckboxIndicator` (no props) | same; takes `div` props (on the wrapper) and a test id |
| `asChild` on the label (Ark `RootProps`) | gone: the label must hold the input |
| `CheckboxLabel`, `CheckboxDescription` | same; `asChild` new; the input is labelled by the label (`aria-labelledby`) and described by the description (`aria-describedby`, new) |
| `CheckboxGroup` `value`, `defaultValue`, `name`, `disabled`, `variant`, `data-testid` | same |
| `CheckboxGroup` `onValueChange(value)` | `onValueChange(value, details)` with `cancel()` |
| `CheckboxGroup` `invalid`, `readOnly`, `maxSelectedValues` | gone (`maxSelectedValues`: cancel the change in `onValueChange`) |
| — | `className`, `ref`, `asChild` on `CheckboxGroup` (new) |
| `fieldSlot: 'checkbox-group'` (Field renders a fieldset) | same |
| test ids `{id}`, `--indicator`, `--label`, `--description`, `--group` | same; `--input` new |
| `data-scope`/`data-part`, Zag ids | gone; style on `data-slot` and state attributes |
