# Lab Tabs — API sketch

Underline tabs on the behaviors `tabs` primitive (APG `tabs`), styled 1:1 like `components/Tabs`.
No Ark/Zag type or import; flat named exports only.

## Parts

| Part | Element (`ref` lands on) | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `Tabs` | `div` | — | `tabs` | `{id}` |
| `TabsList` | outer `div` (layout) + inner `div` (`ref`, consumer props) | inner `tablist` | `tabs-list` (both) | `{id}--list` (outer), `{id}--tablist` (inner, new) |
| `TabsTrigger` | `button` | `tab` | `tabs-trigger` | `{id}--trigger` |
| `TabsContent` | `div` | `tabpanel` | `tabs-content` | `{id}--content` |
| `TabsSeparator` | `div` | `none` (inside) | — | `{id}--separator` |
| `TabsButton` | `button` | — | — | `{id}--button` |
| `TabsLineActions` | `div` | — | — | `{id}--line-actions` |

`TabsList` also renders DS's `Scroller` (`{id}--list-previous`, `{id}--list-viewport`, `{id}--list-next`)
and the selection underline (`data-slot='tabs-indicator'`, `{id}--list-indicator`, internal, not
exported) exactly as components/Tabs.

## Props

```ts
type TabsValueChangeReason = 'item-press' | 'list-navigation';
type TabsValueChangeDetails = ChangeDetails<TabsValueChangeReason>; // reason, event, cancel()
type TabsSize = 'small' | 'medium';         // the DS components/Tabs/types unions, exported
type TabsVariant = 'default' | 'grayscale';

interface TabsProps extends Omit<ComponentPropsWithRef<'div'>, 'defaultValue' | 'onChange'>, TestableProps {
  value?: string | null;            // null = nothing selected
  defaultValue?: string | null;
  onValueChange?: (value: string, details: TabsValueChangeDetails) => void;
  activationMode?: 'automatic' | 'manual'; // default 'automatic': arrows select
  size?: TabsSize;                  // default 'medium'
  variant?: TabsVariant;            // default 'default'
  disabled?: boolean;               // disables every trigger
  asChild?: boolean;
}
interface TabsListProps extends ComponentPropsWithRef<'div'> { asChild?: boolean }  // aria-label goes here
interface TabsTriggerProps extends Omit<ComponentPropsWithRef<'button'>, 'value'>, TestableProps {
  value: string; disabled?: boolean; asChild?: boolean;
}
interface TabsContentProps extends Omit<ComponentPropsWithRef<'div'>, 'value'>, TestableProps {
  value: string; asChild?: boolean;
  keepMounted?: boolean;            // default false: the panel mounts on the first selection, then stays (hidden)
}
interface TabsButtonProps extends Omit<ButtonBaseProps, 'as'> { size?: 'small' | 'medium' } // no `as` (R223)
type TabsSeparatorProps = SegmentedControlSeparatorProps;                        // as today
interface TabsLineActionsProps { children: ReactNode }                           // as today
```

Rules (spec §5.6): one triad `value`/`defaultValue`/`onValueChange` (1); `(value, details)` with
`cancel()` (2); single value `string | null` (3); only DS/behaviors and DOM types (4); `Tabs*` flat
part names, `disabled` on `Tabs` and `TabsTrigger` (5); `ref` and consumer props on the `tablist`,
`tab` and `tabpanel` elements (6); `asChild`, `className`, `style` on every kernel part (7); styling
keys on `data-slot`, `data-selected`, `data-disabled`, `data-orientation`, `data-state` (8); `size`,
`variant`, `activationMode` are props (9); test ids cascade as today (10).

## Usage

```tsx
const [tab, setTab] = useState('overview');

const handleValueChange = (next: string, details: TabsValueChangeDetails) => {
  if (hasUnsavedChanges) details.cancel(); // veto the switch
  else setTab(next);
};

<Tabs value={tab} onValueChange={handleValueChange} data-testid='settings'>
  <TabsList aria-label='Settings'>
    <TabsTrigger value='overview'>Overview</TabsTrigger>
    <TabsTrigger value='logs' disabled>Logs</TabsTrigger>
  </TabsList>
  <TabsContent value='overview'>…</TabsContent>
  <TabsContent value='logs'>…</TabsContent>
</Tabs>
```

## Migration (`MIGRATION.md` → `tabs-api`)

| Today | Lab |
| --- | --- |
| `Tabs` | `Tabs` |
| `value`, `defaultValue` | same, also accept `null` (nothing selected) |
| `onChange(value)` | `onValueChange(value, details)` — `details.cancel()` vetoes |
| `size`, `variant`, `className`, `asChild`, `data-testid` | same |
| `lazyMount` (default `true`), `unmountOnExit` (default `true`) | removed; `unmountOnExit={false}` → `keepMounted` on each `TabsContent`. By default a panel is in the page only while it is selected (today's default) |
| — | `activationMode`, `disabled`, `ref`, any `div` prop (new) |
| `TabsList` `className`, `children` | same; plus `aria-label`/`aria-labelledby` (the tablist now needs a name), `ref` and props on the `tablist` |
| `TabsTrigger` `value`, `disabled`, `asChild`, `className`, `onFocus`, button props, `data-testid` | same |
| `TabsTrigger` always `tabIndex={0}` | same: every enabled tab is a tab stop; arrows move and select |
| `TabsContent` `value`, `children` | same; plus `className`, `ref`, `asChild`, `div` props, `keepMounted` |
| `TabsContent` unmounted when not selected | same (the primitive's panel presence); a tab's `aria-controls` is left out while its panel is out of the page (Ark points at a missing id) |
| `TabsButton`, `TabsSeparator`, `TabsLineActions` | same, except `TabsButton` `as` (removed: one polymorphism prop per part, R223) |
| `TabsSize`, `TabsVariant` types (DS `components/Tabs/types`) | same unions, now exported from the lab `Tabs` |
| test ids `{id}`, `--list`, `--trigger`, `--content`, `--button`, `--separator`, `--line-actions` | same; `--tablist` new on the inner `tablist` |
| `data-scope`/`data-part`, Zag ids | gone; style on `data-slot` and state attributes |
| `TabsList` `data-testid` | lands on the inner `tablist` (`--list` stays on the outer wrapper) |

### Parent CSS that selects on Ark parts

Look parity compares only the widget's own subtree, so these call sites outside it need the
`data-slot` selector when they move to the lab Tabs:

| Call site | Ark selector today | Lab selector |
| --- | --- | --- |
| `components/NotificationCenter/NotificationCenterTabs.tsx` (panel fills and scrolls) | `[&>[data-part=content]…]` | `[&>[data-slot=tabs-content]…]` |
| `components/CodeSnippet/CodeSnippetTabs.tsx` (indicator at `bottom-0`) | `[&_[data-part=indicator]]:bottom-0` | `[&_[data-slot=tabs-indicator]]:bottom-0` |
| `components/Drawer/classes.ts` (no body top border when Tabs follow the header) | `[data-slot=drawer-header]+[data-scope=tabs]` | `[data-slot=drawer-header]+[data-slot=tabs]` |
