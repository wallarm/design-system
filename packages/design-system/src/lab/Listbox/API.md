# Lab Listbox — API sketch

A new widget (no DS listbox; `Select` draws its options inside an Ark popup) on the behaviors
`listbox` primitive: a named `role="listbox"` of `role="option"`s that stays on the page. One tab
stop through `createRovingFocus` with typeahead (no `aria-activedescendant`), the selection through
`createSelection` (single, or multiple with Shift ranges). Options, groups, group labels,
separators, hints and indicators look 1:1 like `components/Select`'s `SelectOption*`,
`SelectGroup*` and `SelectSeparator` (the shared `dropdownMenuItemVariants` /
`dropdownMenuLabelVariants` recipes, the rest copied). No Ark/Zag type or import; flat named
exports only.

## Parts

| Part | Element (`ref` lands on) | `data-slot` | Test id |
| --- | --- | --- | --- |
| `Listbox` | `div` `role="listbox"` | `listbox` | `{id}` |
| `ListboxItem` | `div` `role="option"` (the interactive node: `ref` and every prop) | `listbox-item` | `{id}` or `{list}--option` |
| `ListboxLabel` | `span`, the option's text | `listbox-item-text` | `{list}--option-text` |
| `ListboxDescription` | `span`, a second line | `listbox-item-description` | `{list}--option-description` |
| `ListboxHint` | `span`, right-side text (a count) | `listbox-item-hint` | `{id}` or `{list}--option-hint` |
| `ListboxIndicator` | a placing `div` (test id) around the mark `div` (`aria-hidden`; `ref` and props): a check (single, `hidden` unless selected) or a `Checkmark` (multiple, always shown) | `listbox-item-indicator` (the mark) | `{list}--option-indicator` (on the wrapper, as today) |
| `ListboxGroup` | `div` `role="group"`, labelled by its label | `listbox-group` | `{id}` or `{list}--group` |
| `ListboxGroupLabel` | `div` | `listbox-group-label` | `{id}` or `{list}--group-label` |
| `ListboxSeparator` | `hr` `role="none"` (decorative; a listbox owns only options and groups) | `listbox-separator` | `{list}--separator` |

State attributes: the listbox has `aria-orientation`, `aria-multiselectable`, `aria-disabled`,
`data-orientation`, `data-disabled`; each option `aria-selected`, `data-state="checked" |
"unchecked"` (as Ark), `data-disabled` + `aria-disabled`; label and description repeat their
option's `data-state` / `data-disabled`, the indicator its `data-state` (as Ark's item parts).

## Props

```ts
type ListboxChangeDetails = ChangeDetails<'item-press' | 'select-all'>; // reason, event, cancel()

type ListboxValueProps =
  | {
      multiple?: false;
      value?: string | null;            // the selected option; null = none
      defaultValue?: string | null;
      onValueChange?: (value: string | null, details: ListboxChangeDetails) => void;
      deselectable?: boolean;           // default false: pressing the selected option clears it
    }
  | {
      multiple: true;                   // any set; Shift extends a range, Ctrl/Cmd+A selects all
      value?: string[];
      defaultValue?: string[];
      onValueChange?: (value: string[], details: ListboxChangeDetails) => void;
      deselectable?: never;             // multiple always toggles
    };

type ListboxProps = Omit<ComponentPropsWithRef<'div'>, 'defaultValue' | 'onChange'> &
  TestableProps &
  ListboxValueProps & {
    disabled?: boolean;                       // disables every option
    orientation?: 'horizontal' | 'vertical';  // default vertical: which arrows move
    loop?: boolean;                           // default false: arrows stop at the ends
    asChild?: boolean;
  };

interface ListboxItemProps extends Omit<ComponentPropsWithRef<'div'>, 'value'>, TestableProps {
  value: string;                                  // its key in the value
  disabled?: boolean;
  variant?: 'default' | 'brand' | 'destructive';  // SelectOption's
  asChild?: boolean;
}

// Each of these: ComponentPropsWithRef<host> & TestableProps & { asChild?: boolean }
type ListboxLabelProps;        // span
type ListboxDescriptionProps;  // span
type ListboxHintProps;         // span
type ListboxIndicatorProps;    // div
type ListboxGroupProps;        // div
type ListboxGroupLabelProps;   // div
type ListboxSeparatorProps;    // hr
```

Rules (spec §5.6): `value` / `defaultValue` / `onValueChange` (1); `(value, details)` with
`cancel()` (2); `multiple` absent → `string | null`, `multiple` → `string[]`, a discriminated union
(3); only DS/behaviors and DOM types (4); `Listbox` + `ListboxItem` / `Label` / `Description` /
`Indicator` / `Group` / `Separator`, flat, plus `ListboxHint` and `ListboxGroupLabel` for today's
`SelectOptionHint` / `SelectGroupLabel`; `disabled` on `Listbox` and `ListboxItem` (5); `ref` and
consumer props on the `role="option"` (6); `asChild`, `className`, `style` on every part (7);
styling keys on `data-slot`, `data-state`, `data-disabled`, `aria-selected` (8); `multiple`,
`deselectable`, `orientation`, `loop`, `variant` are props (9); test ids cascade as today's Select
(`--option`, `--option-text`, …) so locators keep working (10).

## Usage

```tsx
const [framework, setFramework] = useState<string | null>('react');
const [skills, setSkills] = useState<string[]>([]);

<Listbox aria-label='Framework' value={framework} onValueChange={setFramework}>
  <ListboxItem value='react' data-analytics-id='PICK_REACT'>
    <ListboxLabel>React</ListboxLabel>
    <ListboxIndicator />
  </ListboxItem>
  <ListboxItem value='vue' disabled>
    <ListboxLabel>Vue</ListboxLabel>
    <ListboxIndicator />
  </ListboxItem>
</Listbox>

<Listbox aria-label='Skills' multiple value={skills} onValueChange={setSkills}>
  <ListboxGroup>
    <ListboxGroupLabel>Frontend</ListboxGroupLabel>
    <ListboxItem value='react'>
      <LayoutGrid />
      <ListboxLabel>React</ListboxLabel>
      <ListboxDescription>A UI library</ListboxDescription>
      <ListboxHint>12</ListboxHint>
      <ListboxIndicator />
    </ListboxItem>
  </ListboxGroup>
  <ListboxSeparator />
  …
</Listbox>
```

## Migration (today → lab)

New widget: there is no DS `Listbox`. The options of a `Select` move like this when the list is
shown on the page instead of in a popup:

| Today (`Select` options) | Lab |
| --- | --- |
| `createListCollection({ items, isItemDisabled, groupBy })` + `collection` | gone: the options are the children; `disabled` per `ListboxItem`, groups are `ListboxGroup`s |
| `value` / `defaultValue` (`string[]`, also for single) | `value` / `defaultValue`: `string \| null`, or `string[]` with `multiple` |
| `onValueChange({ value, items })` (Ark details) | `onValueChange(value, details)` — `details.event`, `details.cancel()` vetoes |
| `multiple`, `disabled`, `deselectable`, `loopFocus` | `multiple`, `disabled`, `deselectable`, `loop` |
| `SelectOption item={item}` | `ListboxItem value='…'` |
| `SelectOption variant` | `ListboxItem variant` |
| `SelectOption` props (Ark `ItemProps`) → the option `div` | `ListboxItem` props → the `role="option"` (`ref`, `className`, `style`, `asChild` new) |
| `SelectOptionText` | `ListboxLabel` (`className`, `asChild` new) |
| `SelectOptionDescription` | `ListboxDescription` |
| `SelectOptionHint` | `ListboxHint` |
| `SelectOptionIndicator` | `ListboxIndicator` (check when single, `Checkmark` when multiple, as today) |
| `SelectGroup`, `SelectGroupLabel` | `ListboxGroup`, `ListboxGroupLabel`; the group is labelled by its label |
| `SelectSeparator` (`hr`) | `ListboxSeparator` (`hr role="none"`) |
| `SelectContent` / `SelectPositioner` / `SelectButton` / `SelectInput` / search / footer / clear trigger / `SelectValueIcon` | out of scope: the popup and trigger come with the lab Select (spec step 4) |
| highlight follows the pointer and the keyboard (`data-highlighted`), focus stays on the trigger | focus moves to the option (roving); the hover/focus look is the recipe's `hover:` / `focus:` |
| test ids `{id}--option`, `--option-text`, `--option-description`, `--option-hint`, `--option-indicator`, `--group`, `--group-label`, `--separator` (`{id}--content--option…` inside `SelectContent`) | same suffixes on the listbox's id: `{id}--option`, … (no content part in between) |
| `SelectGroup data-slot` override | gone: `data-slot` is the kernel's (`listbox-group`) |
| `data-scope` / `data-part` / Zag ids | gone; style on `data-slot` and state attributes |

## Not covered (kept for later)

- No form participation (Select's hidden `<select>`): add a `name` and a hidden input when a form
  needs a page listbox.
- No `aria-activedescendant` mode and no virtualization: roving focus needs the options rendered.
- The Tab stop on entry is the first key of `value` (as ToggleGroup), not the first selected
  option in document order (APG multi-select).
