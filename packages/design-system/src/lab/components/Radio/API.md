# Lab RadioGroup — API sketch

RadioGroup on the behaviors `radioGroup` primitive (APG `radio-group`: native
`<input type="radio">`s inside `<label>`s, one tab stop through `createRovingFocus`, the value
through `createSelection` with select-follows-focus), styled 1:1 like `components/Radio`. The
keyboard is the browser's native radio keys, as in Ark: arrows on both axes check and wrap, Home
and End do nothing. No
Ark/Zag type or import; flat named exports only.

## Parts

| Part | Element (`ref` lands on) | `data-slot` | Test id |
| --- | --- | --- | --- |
| `RadioGroup` | `div` `role="radiogroup"` | `radio-group` | `{id}` or `{parent}--group` |
| `RadioGroupItem` | `<label>` (layout) + `<input type="radio">` (the control; `ref` and consumer props) | `radio-group-item` (input: `radio-group-item-input`) | `{id}` on the label, `{id}--input` (new) |
| `RadioGroupIndicator` | `div` (`aria-hidden`), a persistent dot that fades in when checked | `radio-group-item-control` | `{id}--indicator` |
| `RadioGroupLabel` | `span` | `radio-group-item-text` | `{id}--label` |
| `RadioGroupDescription` | `p` | `radio-group-description` | `{id}--description` |

The slot names follow Ark's parts (`item-control`, `item-text`) so DS CSS keyed today on
`[data-part=…]` reads the same on `[data-slot=radio-group-…]`.

## Props

```ts
type RadioGroupValueChangeReason = 'item-press' | 'list-navigation' | 'reset';
type RadioGroupValueChangeDetails = ChangeDetails<RadioGroupValueChangeReason>; // reason, event, cancel()

interface RadioGroupProps
  extends Omit<ComponentPropsWithRef<'div'>, 'defaultValue' | 'onChange'>, TestableProps {
  value?: string | null;          // the checked item; null = none
  defaultValue?: string | null;
  onValueChange?: (value: string | null, details: RadioGroupValueChangeDetails) => void; // null only on a reset to none
  name?: string;                  // every radio's input name; default a generated one (Zag)
  disabled?: boolean;             // disables every item
  invalid?: boolean;              // data-invalid on the parts, aria-invalid on every <input>
  required?: boolean;             // every radio is required (native)
  readOnly?: boolean;             // aria-readonly on the group, data-readonly on the item parts, every radio disabled (Zag)
  form?: string;                  // every radio's input form
  orientation?: 'horizontal' | 'vertical'; // aria-/data-orientation, default 'vertical'; arrows work on both axes
  variant?: 'default' | 'card';
  asChild?: boolean;
}

interface RadioGroupItemProps
  extends Omit<ComponentPropsWithRef<'input'>,
      'type' | 'checked' | 'defaultChecked' | 'value' | 'name' | 'required' | 'onChange' | 'children'>,
    TestableProps {
  value: string;              // its key in the group's value and its form value
  disabled?: boolean;
  // aria-*, data-*, id, form, ref, handlers → the <input>
  // className, style, data-testid → the <label>
  children?: ReactNode;       // inside the label, before the input
}
interface RadioGroupIndicatorProps extends ComponentPropsWithRef<'div'>, TestableProps { asChild?: boolean }
interface RadioGroupLabelProps extends ComponentPropsWithRef<'span'>, TestableProps { asChild?: boolean }
interface RadioGroupDescriptionProps
  extends Omit<ComponentPropsWithRef<'p'>, 'color'>, TestableProps { asChild?: boolean }
```

Rules (spec §5.6): `value`/`defaultValue`/`onValueChange` (1); `(value, details)` with `cancel()`
(2); single by nature, so `string | null`, never an array (3); only DS/behaviors and DOM types
(4); `RadioGroup*` flat names after `Root`/`Item`/`Indicator`/`Label`/`Description`, `disabled` on
`RadioGroup` and `RadioGroupItem` (5); `ref` and consumer props on the `<input>` (the radio), the
label is the layout wrapper (keeps `className`/`style`/`data-testid`) (6); `asChild`, `className`,
`style` pass through (7) — not on `RadioGroupItem` (its label must hold the input); styling keys
on `data-slot`, `data-state`, `data-disabled`, `data-orientation` (8); `variant`, `orientation` are
props (9); test ids cascade as today, plus `--input` (10).

## Usage

```tsx
const [value, setValue] = useState<string | null>('svelte');

<RadioGroup name='framework' aria-label='Framework' value={value} onValueChange={setValue}>
  <RadioGroupItem value='react' data-testid='radio-react' data-analytics-id='PICK_REACT'>
    <RadioGroupIndicator />
    <RadioGroupLabel>React</RadioGroupLabel>
    <RadioGroupDescription>A UI library.</RadioGroupDescription>
  </RadioGroupItem>
  <RadioGroupItem value='vue' disabled>
    <RadioGroupIndicator />
    <RadioGroupLabel>Vue</RadioGroupLabel>
  </RadioGroupItem>
</RadioGroup>
```

## In a lab Field (R58, W4)

- **In a fieldset-mode Field** (one holding a `CheckboxGroup`): `disabled ?? fieldset.disabled`,
  `invalid ?? fieldset.invalid`, and `aria-labelledby` is the `FieldLegend` id while one is
  mounted (Ark always names it, and it dangles when there is no legend part).
- **In a `div` Field** it takes nothing (Ark's radio group reads only the Fieldset): no `disabled`,
  `invalid` or `required`. It stands as the control part, so the Field writes nothing to it: it
  gets the control id (the `FieldLabel`'s `for`) and is named by the `FieldLabel` while one is
  mounted. Ark names it by its own label part, which DS never renders, so its name dangles.
- An own `aria-labelledby`, `id`, `disabled` or `invalid` wins.

## Migration (`MIGRATION.md` → `radio-group-api`)

| Today | Lab |
| --- | --- |
| `RadioGroup` (`Omit<ArkUiRadioGroup.RootProps, 'className'>`) | `RadioGroup` (own props, no Ark type) |
| `value`, `defaultValue` (`string \| null`) | same |
| `onValueChange({ value })` (Ark details) | `onValueChange(value, details)` — `details.cancel()` vetoes |
| `name`, `disabled`, `orientation`, `variant`, `data-testid` | same |
| `required` | same (native `required` on every radio) |
| `readOnly` | same (R213): `aria-readonly` on the group, `data-readonly` on the item parts, every radio disabled, so a click or an arrow changes nothing |
| `form` | same (R213): on every radio input |
| `ids` | gone |
| `invalid` | same: `data-invalid` on the group and items, `aria-invalid` on every `<input>` (the DS draws no invalid look) |
| — | `className`, `ref`, `asChild` on `RadioGroup` (new) |
| `Radio` (`ArkUiRadioGroup.ItemProps`) | `RadioGroupItem` |
| `Radio` `value`, `disabled` | same |
| `Radio` `ref` → `HTMLLabelElement` | `ref` → `HTMLInputElement` |
| `Radio` `data-*`/`aria-*`/handlers on the `<label>` | on the `<input>` (metrics contract: the interactive node); `className`, `style`, `data-testid` stay on the label |
| `Radio` `invalid`, `asChild` | gone (the label must hold the input) |
| `RadioIndicator` (no props) | `RadioGroupIndicator`; takes `div` props, `asChild` and a test id |
| `RadioLabel` | `RadioGroupLabel`; `asChild` new; the input is labelled by it (`aria-labelledby`) |
| `RadioDescription` | `RadioGroupDescription`; `asChild` new; the input is described by it (`aria-describedby`, new) |
| in a DS fieldset-mode `Field`: `disabled` / `invalid` from it, `aria-labelledby` the legend id (dangles) | the same from a lab fieldset-mode `Field` (`Lab/Field`); `aria-labelledby` only while a `FieldLegend` is mounted |
| in a DS `div` `Field`: nothing; named by a label part that isn't rendered | still nothing from the Field, but the group takes the control id and is named by the `FieldLabel` |
| test ids `{id}`, `--group`, `--indicator`, `--label`, `--description` | same; `--input` new |
| the browser's native radio keyboard (Zag adds none) | the same keys from the primitive, also without a `name`: one tab stop (the checked radio, else the first enabled), arrows on both axes check and wrap, Home/End do nothing |
| `data-scope`/`data-part`, Zag ids, `aria-labelledby` to a label part that isn't rendered | gone; style on `data-slot` and state attributes; name the group with `aria-label`/`aria-labelledby` |

## Known limits (same in Ark)

- Radios are native, so a named group whose checked radio is disabled has no tab stop in the
  browser (Chromium focuses only the checked radio of a named group), and two groups sharing a
  `name` are one native group. Give each group its own `name`; don't default to a disabled value.
  The Ark `FormField` story renders two groups named `framework`, so the browser unchecks the
  first one's radio and Tab skips that group: a story bug the lab story doesn't copy.
- A focusable element inside a label (the stories' `Tooltip` trigger) is a second tab stop inside
  the radiogroup, which APG radio group doesn't allow.

