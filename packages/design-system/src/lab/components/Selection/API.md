# Lab Selection — API sketch

DS `Selection` (`Selection`, `SelectionAll`, `SelectionItem`, `SelectionActionBar`,
`useSelectionContext`) on behaviors: the model is `createKeySelection` (ported from UI SDK) with
Shift ranges in `toggle` mode (K7: the range takes the pressed item's new state, so it can also
clear), the checkboxes are the lab `Checkbox`, and the action bar enters and leaves through the lab
`usePresence` (`whenExitEnds`) and the behaviors `Portal`. The DS `ActionBar` surface (with its
`Toolbar` arrow keys), announcer and selection parts are used as they are: they hold no Ark, so
they need no twin; only DS `ActionBar` itself (Ark `Presence`) is replaced.

## Sketch

```tsx
<Selection items={clusters} getItemId={c => c.id} value={value} onChange={setValue}>
  <SelectionAll />
  {clusters.map(c => (
    <SelectionItem key={c.id} itemId={c.id} disabled={c.locked}>{c.title}</SelectionItem>
  ))}
  <SelectionActionBar>
    <Button>Delete</Button>
  </SelectionActionBar>
</Selection>
```

## Props

The DS props and context, unchanged (`Equals` pinned in the test).

## Differs from DS

- **Item names (fix).** Each item's checkbox is named by the item's content (`aria-labelledby` on
  the item's `id`); DS's checkbox had no name.
- **`selection-all` slot.** On the lab Checkbox's input, not its label (no CSS reads it).
- **A closed bar isn't rendered.** It unmounts after its exit animation (`whenExitEnds`, at once
  with nothing animating); DS kept it in the DOM with `hidden` (Ark `Presence`), in a browser too.
- Kept: `role="toolbar"` with the DS `Toolbar` keys (one Tab stop, arrows between actions), ids no item has
  stay in the value after the items' ids, select-all counts only enabled items and drops the
  selected disabled ones.
