# Lab NavRail — API sketch

DS `NavRail` on a lab-local roving-focus primitive (`navRail.primitive.ts`: `createRovingFocus`,
vertical, `loop`, `preferred` = the active item, `remember` on), the lab `Tooltip` and `Avatar`, and
the behaviors shortcut sequences (`useShortcut('g then d')`) in place of the DS `useShortcut`.
`NavRailBody`, `NavRailFooter`, `NavRailSeparator` and `NavRailSkeleton` are the DS components
(presentational, read the DS rail context).

## Sketch

```tsx
<NavRail mode='compact'>
  <NavRailBody>
    <NavRailItem href='/' icon={Home} label='Home' shortcut={['g', 'h']} active />
  </NavRailBody>
</NavRail>
```

## Parts

| Part | Element | `data-slot` | Test id | Kernel part |
| --- | --- | --- | --- | --- |
| `NavRail` | `nav` | `nav-rail` | the consumer's | `root` |
| `NavRailItem` | `a` (or the `asChild` child) | `nav-rail-item` | `{rail}--item` | `item` (roving) |

## Keyboard

One tab stop, on the active item until the arrows move it. Up/Down wrap, Home/End jump. ArrowRight
focuses the NavPanel's stop; Enter clicks the item, then focuses the NavPanel's first item or Back
once it renders (the DS's 2 s watch). A `shortcut` sequence clicks the item, not in a text field.

## Props

The DS `NavRailProps` and `NavRailItemProps`, unchanged.

## Migration from `components/NavRail`

None for the API. Behavior: `MIGRATION.md` → `nav-rail-keys`.
