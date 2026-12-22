# Lab SegmentedTabs — API sketch

Pill tabs on the behaviors `tabs` primitive (APG `tabs`, no new primitive), styled 1:1 like
`components/SegmentedTabs`. Built on the lab `Tabs` root (value, `cancel()`, panels) with the
`SegmentedControl` recipes. No Ark/Zag type or import; flat named exports only.

## Parts

| Part | Element (`ref` lands on) | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `SegmentedTabs` | `div` | — | `tabs` (kernel) | `{id}` |
| `SegmentedTabsList` | `div` | `tablist` | `tabs-list` | `{id}--list` |
| `SegmentedTabsTrigger` | `button` | `tab` | `tabs-trigger` | `{id}--trigger` |
| `SegmentedTabsContent` | `div` | `tabpanel` | `tabs-content` | `{id}--content` |
| `SegmentedTabsTriggerButton` | `span` (DS `Button`) | — | `segmented-tabs-trigger-button` | `{id}--trigger-button` |
| `SegmentedTabsButton` | `button` | — | — | `{id}--button` |
| `SegmentedTabsSeparator` | `div` | `none` (inside) | — | `{id}--separator` |

`SegmentedTabsList` also renders the sliding pill (`data-slot='tabs-indicator'`, internal). The
`indicator` dot of a trigger is `data-slot='segmented-tabs-indicator'`, as today. The kernel owns
the `tabs*` slot names (the Ark version has `data-scope='tabs'` there, which Drawer CSS selects on;
its `+[data-scope=tabs]` rule needs a `+[data-slot=tabs]` twin, see Tabs/API.md → Parent CSS).

## Props

```ts
type SegmentedTabsValueChangeReason = TabsValueChangeReason; // 'item-press' | 'list-navigation'
type SegmentedTabsValueChangeDetails = TabsValueChangeDetails; // ChangeDetails<SegmentedTabsValueChangeReason>

interface SegmentedTabsProps extends Omit<ComponentPropsWithRef<'div'>, 'defaultValue' | 'onChange'>, TestableProps {
  value?: string | null;            // null = nothing selected; the first enabled tab takes Tab (Ark: none)
  defaultValue?: string | null;
  onValueChange?: (value: string, details: SegmentedTabsValueChangeDetails) => void;
  activationMode?: 'automatic' | 'manual'; // default 'automatic': arrows select
  fullWidth?: boolean;              // default false: stretch the list and every trigger
  disabled?: boolean;               // disables every trigger
  asChild?: boolean;
}
type SegmentedTabsListProps = ComponentPropsWithRef<'div'> & { asChild?: boolean }; // aria-label goes here
interface SegmentedTabsTriggerProps extends Omit<ComponentPropsWithRef<'button'>, 'value'>, TestableProps {
  value: string; disabled?: boolean; asChild?: boolean;
  indicator?: boolean;              // brand dot, shown while selected (as today)
}
interface SegmentedTabsContentProps extends Omit<ComponentPropsWithRef<'div'>, 'value'>, TestableProps {
  value: string; asChild?: boolean;
  keepMounted?: boolean;            // default false: the panel mounts on the first selection, then stays (hidden)
}
type SegmentedTabsTriggerButtonProps = Omit<ButtonProps<'span'>, 'children' | 'variant' | 'color' | 'size' | 'tabIndex' | 'as'> & { ref?: Ref<HTMLElement> }; // no `as` (R223)
type SegmentedTabsButtonProps = SegmentedControlButtonProps;       // the lab SegmentedControlButton's: no `as` (R223)
type SegmentedTabsSeparatorProps = SegmentedControlSeparatorProps; // as today
```

Rules (spec §5.6): one triad `value`/`defaultValue`/`onValueChange` (1); `(value, details)` with
`cancel()` (2); single value `string | null` (3); only DS/behaviors and DOM types (4);
`SegmentedTabs*` flat part names, `disabled` on `SegmentedTabs` and `SegmentedTabsTrigger` (5);
`ref` and consumer props on the `tablist`, `tab` and `tabpanel` elements (6); `asChild`,
`className`, `style` on every kernel part (7); styling keys on `data-slot`, `data-selected`,
`data-disabled`, `data-state` — the root's `[&_[data-part=list]]:w-full` becomes `w-full` on the
list and the triggers (8); `fullWidth`, `activationMode`, `indicator` are props (9); test ids
cascade as today (10).

## Usage

```tsx
const [scope, setScope] = useState('all');

<SegmentedTabs value={scope} onValueChange={setScope} data-testid='scope'>
  <SegmentedTabsList aria-label='Scope'>
    <SegmentedTabsTrigger value='all'>All</SegmentedTabsTrigger>
    <SegmentedTabsTrigger value='custom' indicator>
      Custom
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <SegmentedTabsTriggerButton />
        </DropdownMenuTrigger>
        <DropdownMenuContent>…</DropdownMenuContent>
      </DropdownMenu>
    </SegmentedTabsTrigger>
  </SegmentedTabsList>
  <SegmentedTabsContent value='all'>…</SegmentedTabsContent>
  <SegmentedTabsContent value='custom'>…</SegmentedTabsContent>
</SegmentedTabs>
```

## Migration (`MIGRATION.md` → `segmented-tabs-api`)

| Today | Lab |
| --- | --- |
| `SegmentedTabs` | `SegmentedTabs` |
| `value`, `defaultValue` | same, also accept `null` (nothing selected) |
| `onChange(value)` | `onValueChange(value, details)` — `details.cancel()` vetoes |
| `fullWidth`, `data-testid` | same |
| `lazyMount` (default `true`), `unmountOnExit` (default `true`) | removed; `unmountOnExit={false}` → `keepMounted` on each `SegmentedTabsContent`. By default a panel is in the page only while it is selected (today's default) |
| — | `activationMode`, `disabled`, `asChild`, `className`, `ref`, any `div` prop (new) |
| `SegmentedTabsList` `children` (only prop) | same; plus `aria-label`/`aria-labelledby` (the tablist now needs a name), `className`, `ref`, `asChild`, `div` props |
| `SegmentedTabsTrigger` `value`, `disabled`, `asChild`, `indicator`, `className`, button props, `data-testid` | same |
| `SegmentedTabsContent` `value`, `children`, `asChild` | same; plus `className`, `ref`, `div` props, `keepMounted` |
| `SegmentedTabsContent` unmounted when not selected | same (the primitive's panel presence); a tab's `aria-controls` is left out while its panel is out of the page (Ark points at a missing id) |
| `SegmentedTabsTriggerButton`, `SegmentedTabsButton`, `SegmentedTabsSeparator` | same, except `SegmentedTabsTriggerButton` and `SegmentedTabsButton` `as` (removed: one polymorphism prop per part, R223; the part keeps `asChild`) (`SegmentedTabsTriggerButtonProps`, `SegmentedTabsButtonProps`, `SegmentedTabsSeparatorProps` now exported) |
| test ids `{id}`, `--list`, `--trigger`, `--content`, `--trigger-button`, `--button`, `--separator` | same |
| `data-scope`/`data-part`, Zag ids; root `[&_[data-part=list]]:w-full` | gone; style on `data-slot` and state attributes, `w-full` on the list and triggers |
