# Lab SegmentedControl — API sketch

A segmented control on the behaviors `radioGroup` primitive (no new primitive) with
`itemTabStops`: native `<input type="radio">`s inside `<label>`s, the value through
`createSelection`. The keyboard is Ark's SegmentGroup, not APG radio group: every enabled segment
(the label) is a tab stop and arrows on it do nothing; Space or Enter checks it and focuses its
radio, where arrows check and wrap. Styled 1:1
like `components/SegmentedControl` with its `classes.ts` recipes. No Ark/Zag type or import; flat
named exports only.

## Parts

| Part | Element (`ref` lands on) | `data-slot` | Test id |
| --- | --- | --- | --- |
| `SegmentedControl` | `div` `role="radiogroup"` | `radio-group` (kernel) | `{id}` |
| `SegmentedControlItem` | `<label>` (layout) + `<input type="radio">` (the control; `ref` and consumer props) | `radio-group-item` (input: `radio-group-item-input`) | `{id}` or `{parent}--item` on the label, `{item}--input` (new) |
| `SegmentedControlButton` | `button` (DS `ButtonBase`, as today) | — | `{parent}--button` |
| `SegmentedControlSeparator` | `div` (as today) | — | `{parent}--separator` |

The root also renders the sliding pill (the radio group's `indicator`: `div`,
`data-slot='radio-group-indicator'`, internal; Ark's inline position, `hidden` until measured,
`data-moving` while it slides) under the checked item; the root adds `relative` for Ark's inline
`position: relative`, and each item an invisible `aria-hidden` control
(`radio-group-item-control`, as Ark's `item-control`). The kernel owns the `radio-group*` slot
names; Ark's are `data-scope='segment-group'`.

## Props

```ts
type SegmentedControlValueChangeReason = 'item-press' | 'list-navigation' | 'reset';
type SegmentedControlValueChangeDetails = ChangeDetails<SegmentedControlValueChangeReason>; // reason, event, cancel()

interface SegmentedControlProps
  extends Omit<ComponentPropsWithRef<'div'>, 'defaultValue' | 'onChange'>, TestableProps {
  value?: string | null;          // the checked item; null = none
  defaultValue?: string | null;
  onValueChange?: (value: string | null, details: SegmentedControlValueChangeDetails) => void; // null only on a reset to none
  name?: string;                  // every radio's input name (form value)
  disabled?: boolean;             // disables every item
  fullWidth?: boolean;            // default false: stretch and split the width evenly
  asChild?: boolean;
}

interface SegmentedControlItemProps
  extends Omit<ComponentPropsWithRef<'input'>,
      'type' | 'checked' | 'defaultChecked' | 'value' | 'name' | 'required' | 'onChange' | 'children'>,
    TestableProps {
  value: string;              // its key in the value and its form value
  disabled?: boolean;
  // aria-*, data-*, id, form, ref, handlers → the <input>
  // className, style, data-testid → the <label>
  children?: ReactNode;       // the visible content (text, icon, NumericBadge)
}
type SegmentedControlButtonProps = Omit<ButtonBaseProps, 'as'> & { ref?: Ref<HTMLButtonElement> };   // no `as` (R223)
type SegmentedControlSeparatorProps = SeparatorProps & { mx?: …; className?: string };  // as today
```

Rules (spec §5.6): `value`/`defaultValue`/`onValueChange` (1); `(value, details)` with `cancel()`
(2); single by nature, `string | null`, never an array (3); only DS/behaviors and DOM types (4);
`SegmentedControl*` flat names — the item is `…Item`; `Button` and `Separator` keep their DS names
(today's public parts, not rule-5 roles); `disabled` on `SegmentedControl` and
`SegmentedControlItem` (5); `ref` and consumer props on the `<input>` (the radio), the label is
the layout wrapper (keeps `className`/`style`/`data-testid`) (6); `asChild`, `className`, `style`
on the root, `className`/`style` on the item — no `asChild` there (its label must hold the input)
(7); styling keys on `data-slot`, `data-state`, `data-disabled`; the item's focus ring shows while
the label or the input inside it has visible focus (8); `fullWidth` is a
prop (9); test ids cascade as today, plus `--input` (10).

## Usage

```tsx
const [view, setView] = useState<string | null>('list');

<SegmentedControl aria-label='View' name='view' value={view} onValueChange={setView}>
  <SegmentedControlItem value='list' data-analytics-id='VIEW_LIST'>List</SegmentedControlItem>
  <SegmentedControlItem value='grid' data-analytics-id='VIEW_GRID'>
    Grid
    <NumericBadge>3</NumericBadge>
  </SegmentedControlItem>
  <SegmentedControlSeparator />
  <SegmentedControlButton onClick={showMore}>More</SegmentedControlButton>
</SegmentedControl>
```

## Migration (`MIGRATION.md` → `segmented-control-api`)

| Today | Lab |
| --- | --- |
| `SegmentedControl` (div props + Ark `SegmentGroup.Root` underneath) | `SegmentedControl` (own props, no Ark type) |
| `value`, `defaultValue` (`string`) | same, also accept `null` (nothing checked) |
| `onChange(value)` | `onValueChange(value, details)` — `details.cancel()` vetoes |
| `fullWidth`, `className`, `ref`, `data-testid`, div props | same |
| — | `name`, `disabled`, `asChild` (new) |
| — | `invalid` / `required` / `readOnly` / `form`: absent in DS and lab; deferred (R214) |
| `SegmentedControlItem` `value`, `disabled`, `children`, `className` | same |
| `SegmentedControlItem` `ref` → `HTMLLabelElement` | `ref` → `HTMLInputElement` |
| `SegmentedControlItem` `data-*`/`aria-*`/handlers on the `<label>` | on the `<input>` (metrics contract: the interactive node); `className`, `style`, `data-testid` stay on the label |
| `SegmentedControlItem` `onKeyDown` (label) | `onKeyDown` on the input |
| `SegmentedControlButton`, `SegmentedControlSeparator` | same components (re-exported); `SegmentedControlButton` `as` removed (R223, `segmented-control-api` #3) |
| test ids `{id}`, `--item`, `--button`, `--separator` | same; `--input` new |
| every item a tab stop (`tabindex=0` labels); Space/Enter check and focus the radio | same |
| the focus ring vanishes once the radio inside the label has focus | the ring stays (an Ark bug not copied) |
| a form submits Ark's generated `name` | nothing submitted without `name`; with `name`, `name=value` of the checked item; `form.reset()` restores the first value |
| `data-scope`/`data-part`, Zag ids, `aria-labelledby` to a label part that isn't rendered | gone; name the group with `aria-label`/`aria-labelledby` |

## Same as Ark (not fixed)

- `aria-orientation`/`data-orientation` stay `vertical` (Ark's and the primitive's default) on a
  row that is drawn horizontally; arrows move on both axes, so the keyboard isn't affected.
  Changing it changes the `data-orientation` the look parity pins; do it when the component moves.
- `SegmentedControlButton` (and anything focusable inside an item) is a second tab stop inside the
  `radiogroup`, which APG doesn't allow; `SegmentedControlSeparator` (`role="none"`) sits in it too.
- Every segment is a tab stop and arrows need Space, Enter or a click first (APG radio group wants
  one tab stop and arrows from it).
