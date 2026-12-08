# Lab Switch — API sketch

Switch on the behaviors `switch` primitive (APG `switch`: a native `<input type="checkbox"
role="switch">` inside a `<label>`, on/off through the `checked` behavior). Styled 1:1 like
`components/Switch`. No Ark/Zag type or import; flat named exports only.

## Parts

| Part | Element (`ref` lands on) | `data-slot` | Test id |
| --- | --- | --- | --- |
| `Switch` | `<label>` (layout) + `<input type="checkbox" role="switch">` (the control; `ref` and consumer props) | `switch` (input: `switch-input`) | `{id}` on the label, `{id}--input` (new) |
| `SwitchIndicator` | `span` track (`aria-hidden`) holding the thumb | `switch-control`, thumb `switch-thumb` | `{id}--control` |
| `SwitchLabel` | `span` | `switch-label` | `{id}--label` |
| `SwitchDescription` | `p` | `switch-description` | `{id}--description` |

## Props

```ts
type SwitchCheckedChangeReason = 'press' | 'reset' | 'restore' | 'imperative';
type SwitchCheckedChangeDetails = ChangeDetails<SwitchCheckedChangeReason>; // reason, event, cancel()

interface SwitchProps
  extends Omit<ComponentPropsWithRef<'input'>,
      'type' | 'role' | 'checked' | 'defaultChecked' | 'value' | 'onChange' | 'children'>,
    TestableProps {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean, details: SwitchCheckedChangeDetails) => void;
  value?: string;            // form value (default "on")
  invalid?: boolean;         // aria-invalid on the <input>; readOnly blocks a press (both: Field default)
  // name, disabled, required, form, aria-*, data-*, id, ref, handlers → the <input>
  // className, style, data-testid → the <label>
  children?: ReactNode;      // inside the label, before the input
}
interface SwitchIndicatorProps extends ComponentPropsWithRef<'span'>, TestableProps {
  variant?: 'default' | 'icons'; // 'icons': a tick when on, a cross when off (was Switch a11yMode)
}
interface SwitchLabelProps extends ComponentPropsWithRef<'span'>, TestableProps { asChild?: boolean }
interface SwitchDescriptionProps
  extends Omit<ComponentPropsWithRef<'p'>, 'color'>, TestableProps { asChild?: boolean }
```

Rules (spec §5.6): `checked`/`defaultChecked`/`onCheckedChange` (1); `(checked, details)` with
`cancel()` (2); a switch is on or off, `boolean` only (3); only DS/behaviors and DOM types (4);
`Switch*` flat names after `Root`/`Indicator`/`Label`/`Description`, `disabled` on `Switch` (the
only part with state) (5); `ref` and consumer props on the `<input>`, the label is the layout
wrapper (keeps `className`/`style`/`data-testid`) (6); `asChild`, `className`, `style` pass
through (7) — not on `Switch` (its label must hold the input) nor on `SwitchIndicator` (it draws the
thumb and the icons); styling keys on `data-slot`, `data-state`, `data-disabled`, `data-hover`,
`data-active`, `data-focus-visible` (8); the one-off `a11yMode` flag becomes the indicator's
`variant` (9); test ids cascade as today (`--control` stays the track's), plus `--input` (10).

## Usage

```tsx
const [on, setOn] = useState(false);

<Switch name='notifications' checked={on} onCheckedChange={setOn} data-testid='notifications'>
  <SwitchIndicator variant='icons' />
  <SwitchLabel>Email notifications</SwitchLabel>
  <SwitchDescription>Receive email about important updates.</SwitchDescription>
</Switch>
```

## In a lab Field (R66)

The `Switch` is the Field's control part, as a single lab `Checkbox`: its `<input>` takes the
control id (a `FieldLabel` click toggles it), `aria-describedby` and `aria-errormessage` (mounted
parts only), and `disabled`, `required`, `invalid` and `readOnly` as `own ?? field`. The Ark switch
label part taking `field::<id>::label` (a duplicate id next to a `FieldLabel`) is not copied.

A mounted `SwitchLabel` / `SwitchDescription` wins `aria-labelledby` / `aria-describedby` over the
Field's, so a `FieldDescription` beside a mounted `SwitchDescription` no longer describes the input
(Ark's input always names the field's helper text). A valid input leaves `aria-invalid` out; Ark
renders `aria-invalid="false"` (same meaning to assistive tech).

## Migration (`MIGRATION.md` → `switch-api`)

| Today | Lab |
| --- | --- |
| `Switch` (`ArkUiSwitch.RootProps`) | `Switch` (own props, no Ark type) |
| `checked`, `defaultChecked` | same (`boolean`) |
| `onCheckedChange({ checked })` (Ark details) | `onCheckedChange(checked, details)` — `details.cancel()` vetoes |
| `value`, `name`, `disabled`, `required`, `form`, `id` | same (now attributes of the `<input>`; `id` is the input's) |
| `invalid` | same: `aria-invalid` on the `<input>`, `data-invalid` on the parts (the DS draws no invalid look) |
| `readOnly` | same: a press and Space do nothing, focus stays; `data-readonly` on the parts, nothing on the input (Zag) |
| `ids`, `label`, `dir`, `getRootNode` | gone: pass `id`; name it with `SwitchLabel` or `aria-label`; `dir` from the page |
| `a11yMode` (on `Switch`, through `SwitchContext`) | `SwitchIndicator variant='icons'`; `SwitchContext` gone |
| `ref` → `HTMLLabelElement` | `ref` → `HTMLInputElement` |
| `data-*`/`aria-*`/handlers on the `<label>` | on the `<input>` (metrics contract: the interactive node); `className`, `style`, `data-testid` stay on the label |
| `asChild` on the label (Ark `RootProps`) | gone: the label must hold the input |
| `SwitchControl` (no props) | `SwitchIndicator`; takes `span` props (on the track), `variant` and a test id |
| `SwitchLabel` (`ArkUiSwitch.LabelProps`) | same name, `span` props; `asChild` stays; the input is labelled by it (`aria-labelledby`) |
| `SwitchDescription` (no `className`) | same; `className`, `asChild` new; the input is described by it (`aria-describedby`, new) |
| the input is a plain checkbox to assistive tech (no `role="switch"`) | `role="switch"` on the input (APG switch) |
| in a DS `Field` (Ark): control id, describedby, `disabled`/`required`/`invalid`/`readOnly` from the Field | the same from the lab `Field` (`Lab/Field`), `own ?? field`; plus `aria-errormessage`; inside a DS Field it takes nothing |
| the Ark label part takes `field::<id>::label` (a duplicate id next to a `FieldLabel`) | not copied |
| test ids `{id}`, `--control`, `--label`, `--description` | same; `--input` new |
| `data-scope`/`data-part`, Zag ids | gone; style on `data-slot` and state attributes |
