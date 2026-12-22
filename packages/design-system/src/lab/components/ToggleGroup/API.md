# Lab ToggleGroup — API sketch

A new widget (no DS counterpart) on the behaviors `toggleGroup` primitive: a named
`role="group"` of native `<button aria-pressed>`s, as Ark and Radix build it, so it nests inside a
Toolbar. One tab stop through `createRovingFocus`, the pressed items through `createSelection`
(single with `deselect`, or multiple). Each item looks 1:1 like `components/ToggleButton` (its
`ButtonBase` recipe and `toggleButtonRecipe` from `recipes`, the oracle-tested copy of its
file-private `toggleButtonVariants`). No Ark/Zag type or
import; flat named exports only.

## Parts

| Part | Element (`ref` lands on) | `data-slot` | Test id |
| --- | --- | --- | --- |
| `ToggleGroup` | `div` `role="group"` | `toggle-group` (kernel) | `{id}` |
| `ToggleGroupItem` | `button` `aria-pressed` (the interactive node: `ref` and every prop) | `toggle-group-item` (kernel) | `{id}` or `{parent}--item` |

State attributes: the root has `data-orientation` and `data-disabled`; each item `aria-pressed`,
`data-pressed` when pressed (UI SDK), `data-disabled`, `data-orientation`. No `data-state`: it
collided with the `data-state="open" | "closed"` of a `TooltipTrigger asChild` around an item.

## Props

```ts
type ToggleGroupValueChangeReason = 'item-press';
type ToggleGroupValueChangeDetails = ChangeDetails<ToggleGroupValueChangeReason>; // reason, event, cancel()
type ToggleGroupVariant = 'outline' | 'ghost';
type ToggleGroupColor = 'brand' | 'neutral';
type ToggleGroupSize = 'small' | 'medium' | 'large';

type ToggleGroupValueProps =
  | {
      multiple?: false;
      value?: string | null;          // the pressed item; null = none
      defaultValue?: string | null;
      onValueChange?: (value: string | null, details: ToggleGroupValueChangeDetails) => void;
      deselectable?: boolean;         // default true: pressing the pressed item clears it
    }
  | {
      multiple: true;
      value?: string[];
      defaultValue?: string[];
      onValueChange?: (value: string[], details: ToggleGroupValueChangeDetails) => void;
      deselectable?: never;           // multiple always toggles
    };

type ToggleGroupProps = Omit<ComponentPropsWithRef<'div'>, 'defaultValue' | 'onChange' | 'color'> &
  TestableProps &
  ToggleGroupValueProps & {
    disabled?: boolean;                        // disables every item
    orientation?: 'horizontal' | 'vertical';   // default horizontal: which arrows move, the layout
    loop?: boolean;                            // default true: arrows wrap
    variant?: ToggleGroupVariant;              // default outline (ToggleButton's)
    color?: ToggleGroupColor;                  // default brand
    size?: ToggleGroupSize;                    // default large
    asChild?: boolean;
  };

interface ToggleGroupItemProps
  extends Omit<ComponentPropsWithRef<'button'>, 'value'>, TestableProps {
  value: string;        // its key in the value
  disabled?: boolean;
  loading?: boolean;    // ToggleButton's: a loader over the kept label, and disabled
  asChild?: boolean;
}
```

Rules (spec §5.6): `value` / `defaultValue` / `onValueChange` (1); `(value, details)` with
`cancel()` (2); `multiple` absent → `string | null`, `multiple` → `string[]`, a discriminated union
(3); only DS/behaviors and DOM types (4); `ToggleGroup` + `ToggleGroupItem`, flat; `disabled` on
both (5); `ref` and consumer props on the `<button>` (6); `asChild`, `className`, `style` on both
parts (7); styling keys on `data-slot`, `data-pressed`, `data-disabled`, `data-orientation`,
`aria-pressed` (8); `multiple`, `deselectable`, `orientation`, `variant`, `color`, `size` are
props (9); test ids cascade `{id}`, `{id}--item` (10).

## Usage

```tsx
const [align, setAlign] = useState<string | null>('left');
const [marks, setMarks] = useState<string[]>([]);

<ToggleGroup aria-label='Alignment' value={align} onValueChange={setAlign} variant='ghost'>
  <ToggleGroupItem value='left' data-analytics-id='ALIGN_LEFT'>Left</ToggleGroupItem>
  <ToggleGroupItem value='center'>Center</ToggleGroupItem>
  <ToggleGroupItem value='right'>Right</ToggleGroupItem>
</ToggleGroup>

<ToggleGroup aria-label='Text style' multiple value={marks} onValueChange={setMarks}>
  <ToggleGroupItem value='bold' aria-label='Bold'><Bold /></ToggleGroupItem>
  <ToggleGroupItem value='italic' aria-label='Italic'><Italic /></ToggleGroupItem>
</ToggleGroup>
```

## Migration (today → lab)

New widget: there is no DS `ToggleGroup`. A row of `ToggleButton`s that acts as one choice moves
like this:

| Today (a row of `ToggleButton`s) | Lab |
| --- | --- |
| `HStack` of `ToggleButton`s, each with its own `active` / `onToggle` | `ToggleGroup` holding `ToggleGroupItem value=…`; the pressed items are one `value` |
| `active` (`boolean`) per button | `value` on the group: `string \| null`, or `string[]` with `multiple` |
| `defaultValue` (`boolean`) per button | `defaultValue` on the group (`string \| null` / `string[]`) |
| `onToggle(active, event)` per button | `onValueChange(value, details)` on the group — `details.event`, `details.cancel()` vetoes |
| `variant`, `color`, `size` per button | the same props on `ToggleGroup`, for every item |
| `loading`, `disabled`, `asChild`, `ref` (→ `HTMLButtonElement`), button props | same on `ToggleGroupItem` |
| — (no `aria-pressed`, so a reader doesn't hear the state) | `aria-pressed` and `data-pressed` on every item |
| every button a tab stop | one tab stop (the first key of the value, else the first enabled item); arrows move by `orientation`, Home/End jump, wrap with `loop` |
| `className` dropped (ToggleButton overrides it) | `className` and `style` pass through, merged after the recipe |
| test id per button | `{group}--item` when the item has none |

## Not covered (kept for later)

- `data-[focus=true]:` in `toggleButtonRecipe` (a ring driven from outside) is kept as is; the
  item never sets `data-focus`, as ToggleButton doesn't.
- `variant` / `color` / `size` per item: the group sets them for all; add an item override if a
  mixed group shows up.
