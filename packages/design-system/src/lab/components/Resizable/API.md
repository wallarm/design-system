# Lab Resizable — API sketch

DS `ResizablePanelGroup`, `ResizablePanel` and `ResizableHandle` on the behaviors `resizable`
primitive (ported from UI SDK at `c0159a7b`), styled with the DS `resizableHandleVariants`
(`components/Resizable/classes.ts`, imported). The parts come from `createParts(resizable, …)` under
the DS `data-slot`s (`parts.ts`). No `react-resizable-panels` import: the props types are the DS
ones, imported as types.

## Sketch

```tsx
<ResizablePanelGroup orientation='horizontal' autoSaveId='logs' onLayoutChanged={save}>
  <ResizablePanel id='list' defaultSize='30%' minSize={200} collapsible />
  <ResizableHandle />
  <ResizablePanel id='details' />
</ResizablePanelGroup>
```

## Parts

| Part | Element | `data-slot` | Test id | Kernel part |
| --- | --- | --- | --- | --- |
| `ResizablePanelGroup` | `div` | `resizable-panel-group` | the consumer's | `root` |
| `ResizablePanel` | `div` > inner `div` (the `className`, scrolls) | `resizable-panel` | `{id}--panel`, else its `id` | `panel` |
| `ResizableHandle` | `div` (`role="separator"`) | `resizable-handle` | `{id}--handle` | `handle` |

## Props

The DS props, unchanged (`Equals` pinned in the test), mapped onto the primitive:

- **Layouts.** rrp's layouts are maps by panel id, the primitive's `number[]` in panel order: the
  group maps `onLayoutChange`, `onLayoutChanged` (`onLayoutCommit`, with `isUserInteraction` true for
  `drag`, `step-key` and `collapse`), `groupRef` (`getLayout` / `setLayout` through the primitive's
  controller) and `defaultLayout` (each panel's `defaultSize`) by the panels' ids.
- **Sizes.** A number is pixels, as in rrp (`${n}px` to the primitive, whose numbers are percent); a
  string keeps its unit (`%`, `px`, `rem`, `em`, `vh`, `vw`), no unit is percent.
- **Twin opt-outs of UI SDK defaults.** `step={5}` and `largeStep={5}` (rrp moves 5 % with or without
  Shift; UI SDK 1 % and 10 %), `doubleClick='reset'` (rrp resets a panel to its `defaultSize`; UI SDK
  collapses it).
- **`panelRef` / `onResize`.** Through the group's controller by the panel's id: `collapse`,
  `expand`, `isCollapsed`, `resize` (a number is pixels), `getSize()` (`asPercentage`, `inPixels`).
  `onResize` runs after each change of the panel's size.
- **`disabled`.** On the group (the primitive's), a handle (the primitive's), a panel (ours: the
  handles beside it stop; the panel keeps rrp's `data-disabled="true"`).
- **`disableDoubleClick`.** The handle prevents its double-click, which the primitive then skips.
- **`data-separator`.** The DS class keys its brand bar on it; the twin writes `disabled` (the handle's
  own prop, as rrp), `active` (dragged), `hover` or `inactive` from the primitive's state.
- **`groupResizeBehavior`.** Taken and ignored (MIGRATION `resizable-api` #5).

## Migration from `components/Resizable`

`resizable-api` in [`MIGRATION.md`](../../MIGRATION.md): `autoSaveId` really saves, no first-layout
callback, rounded `aria-valuenow`, rrp markup gone, `groupResizeBehavior` ignored, Enter may collapse
the panel after the handle, a disabled middle panel stops both its handles, and nested handles that
meet drag together. No consumer outside the DS uses Resizable.
