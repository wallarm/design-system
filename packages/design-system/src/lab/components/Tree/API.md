# Lab Tree (outline) — API sketch

DS `Tree` (the outline, not `TreeView`) with each `collapsible` `TreeItem` on the behaviors
`collapsible` primitive (ported from UI SDK at `c0159a7b`): the item is the root, the header's
`<button>` the trigger and `TreeItemContent` the panel (`keepMounted`). `Tree` and `TreeItemIcon`
are the DS ones; the DS item context stays, so the DS icon draws the chevron. Not the `tree`
primitive: the outline has no `role="tree"` and no roving focus.

## Sketch

```tsx
<Tree gap={8}>
  <TreeItem collapsible defaultOpen={false}>
    <TreeItemHeader icon={<Search />} action={<Code>0.8s</Code>}>Searched for ABC</TreeItemHeader>
    <TreeItemContent>…</TreeItemContent>
  </TreeItem>
</Tree>
```

## Parts

| Part | Element (`ref` lands on) | `data-slot` | Test id |
| --- | --- | --- | --- |
| `Tree` | `div` | `tree` | the consumer's |
| `TreeItem` | `div` (Collapsible root when `collapsible`) | `tree-item` | `…--item` |
| `TreeItemHeader` | `div` › `button` (trigger) | `tree-item-header`, `tree-item-trigger` | `…--header` |
| `TreeItemContent` | `div` (Collapsible panel when `collapsible`) | `tree-item-content` | `…--content` |

## Props

The DS props, unchanged (`Equals` pinned in the test); `defaultOpen` stays `true`.

- **Header button (fix).** `aria-expanded` and `aria-controls` (APG disclosure); the DS button had
  neither.
- **Closed content (fix).** `hidden` once its closing transition ends, so Tab skips its links; the
  DS kept a 0-height box in the tab order.
- **`id` on `TreeItemContent`.** Lands on the content as in the DS; a collapsible item hands it to
  the panel through its root's `ids`, so the button's `aria-controls` names it.

## Migration from `components/Tree`

See `MIGRATION.md` → `tree-outline-api`.
