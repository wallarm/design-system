# Lab SearchModal — API

DS `SearchModal` on the kernel `dialog` primitive (`createDialogParts`, R151) and the kernel
`command` primitive (`createCommandParts`, R157): focus stays in the input, the arrows move a
highlight named by `aria-activedescendant`, Enter `.click()`s it. It composes the primitives
directly, not the styled lab Dialog (a different positioner and look). No Ark/Zag type or import;
look from `components/SearchModal/classes.ts`, `Overlay`, `Kbd`, `Loader`, `Text`, icons.

## Sketch

```tsx
<SearchModal data-testid='search' onQueryChange={setQuery}>
  <SearchModalTrigger asChild>
    <Button variant='outline' color='neutral'>Search</Button>
  </SearchModalTrigger>
  <SearchModalContent>
    <SearchModalInput placeholder='Search products, features, and more…' />
    <SearchModalBody>
      <SearchModalGroup>
        <SearchModalGroupLabel>Jump to</SearchModalGroupLabel>
        <SearchModalItem asChild onSelect={track}>
          <a href='#scanner'>Scanner</a>
        </SearchModalItem>
      </SearchModalGroup>
    </SearchModalBody>
    <SearchModalFooter />
  </SearchModalContent>
</SearchModal>
```

## Props

```ts
type SearchModalOpenChangeReason = 'trigger-press' | 'shortcut' | 'escape-key' | 'outside-press' | 'close-press' | 'item-press' | 'parent-close';
type SearchModalOpenChangeDetails = ChangeDetails<SearchModalOpenChangeReason>;   // the kernel object, as is
type SearchModalQueryChangeReason = 'input-change' | 'clear-press' | 'imperative';
type SearchModalQueryChangeDetails = ChangeDetails<SearchModalQueryChangeReason>;
type SearchModalItemSelectDetails = { event: Event };
interface SearchModalProps extends TestableProps {
  children: ReactNode;
  open?: boolean; defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: SearchModalOpenChangeDetails) => void;
  query?: string; defaultQuery?: string;
  onQueryChange?: (query: string, details: SearchModalQueryChangeDetails) => void;
  autoHighlight?: boolean;   // default true
}
interface SearchModalItemProps extends Omit<ComponentPropsWithRef<'button'>, 'onSelect'>, TestableProps {
  asChild?: boolean; disabled?: boolean; closeOnSelect?: boolean; value?: string;
  onSelect?: (details: SearchModalItemSelectDetails) => void;
}
interface SearchModalInputProps extends Omit<ComponentPropsWithRef<'input'>, 'value' | 'defaultValue'>, TestableProps {
  loading?: boolean;
}
```

- Cmd/Ctrl+K toggles it from anywhere in the document (`shortcut`), controlled or not.
- Each open resets the query: uncontrolled to `defaultQuery ?? ''`, controlled to `''`, both through
  `onQueryChange(…, { reason: 'imperative' })` (SM-B4). Escape leaves the query alone.
- `SearchModalItem`: the consumer `onClick` runs, then `onSelect({ event })`, then the close
  (`item-press`) unless `closeOnSelect={false}`. With `asChild` the child's own `onClick` runs first,
  and its `preventDefault` (a hand-rolled SPA link) skips none of these, as in DS. `value` is the row's key (default: its own id), not
  a DOM attribute. A consumer `id` throws in DEV (the kernel names the row).
- `SearchModalInput`: `ref`, `className`, a consumer `data-testid`, `onChange` (composed with the
  kernel handler, conventions §5) and the rest land on the `<input>`; the cascaded
  `--input` test id is on the DS wrapper. Clear and Close (ESC) are internal (`ANALYTICS_GAPS.md`).
  A consumer `id` throws in DEV (the listbox and the rows reference it).
- `SearchModalContent`: div props, `ref`; `aria-label` defaults to "Search" (the author's wins).
- Other parts: `SearchModalTrigger` (button props, `asChild`, `value?: string`),
  `SearchModalBody`, `SearchModalGroup`, `SearchModalGroupLabel`, `SearchModalEmpty`,
  `SearchModalFooter` (the DS footer, re-exported: look only). Trigger, Content, Body and
  GroupLabel take no `id` (kernel-owned). No context hook (S1).

## DOM

| Part | element | `data-slot` | test id |
| --- | --- | --- | --- |
| root | `div.contents` (kept, D6) | `search-modal` | base |
| trigger | `button` | `search-modal-trigger` | `--trigger` |
| backdrop (DS `Overlay`) | `div` | `dialog-backdrop` (new) | — |
| positioner | `div` | `dialog-positioner` (new) | — |
| content | `div role=dialog aria-modal` | `search-modal-content` | `--content` |
| input wrapper | `div` | `search-modal-input` | `--input` |
| field | `input role=combobox` | `search-modal-input-field` (new) | a consumer one |
| body | `div role=listbox` | `search-modal-body` | `--body` |
| group / label | `div role=group` / `div` | `search-modal-group` / `search-modal-group-label` | `--group` / `--group-label` |
| item | `button role=option tabindex=-1` (or the `asChild` element) | `search-modal-item` | `--item` |
| empty / footer | `div` | `search-modal-empty` / `search-modal-footer` | `--empty` / `--footer` |

A consumer `data-testid` wins on every part (lab Dialog O1; DS's cascade overwrote it), except the
footer: `SearchModalFooter` is DS's part reused as is, so it keeps the DS rule, the cascaded
`--footer` id, and drops a consumer `data-testid`.

## Named items

Oracle bugs (DS today, fixed in the lab; recon `searchmodal.md` §2, probe
`2026-12-01-behaviors-lab-step10-measurements.md` → Task 9):

| id | DS | Lab |
| --- | --- | --- |
| SM-B1 | on a keyboard open no row is shown highlighted, but Enter runs row 0 and the first ArrowDown shows row 1 | row 0 is highlighted and named by `aria-activedescendant` (`autoHighlight`) |
| SM-B2 | rows mounting under a resting cursor take the highlight (`mouseenter`) | only `pointermove` highlights |
| SM-B3 | Tab focuses a row; Enter then runs the highlighted row, not the focused one | rows are `tabIndex=-1` and a press keeps focus in the input (S2) |
| SM-B4 | the query resets on open without `onQueryChange`, so a mirrored filter stays stale | the reset goes through `onQueryChange(…, imperative)` |
| SM-B5 | the hotkey misses non-Latin layouts and Caps Lock (`e.key === 'k'`) | `matchesKey`: the typed letter, else the physical key |
| SM-B6 | uncontrolled, the hotkey, the ESC button and a row press do nothing (they only call `onOpenChange`); no `defaultOpen` | the dialog triad; all close or toggle uncontrolled state |
| SM-B7 | nameless dialog and listbox; no combobox wiring | dialog "Search"; combobox → listbox labelled by the input; groups by their label |
| SM-B8 | a disabled `asChild` link still navigates | its click is prevented, nothing runs |
| SM-B9 | a row's active state is read from the previous commit's DOM | the highlight is kernel state, keyed by row |
| SM-B10 | a held Ctrl+K (auto-repeat) toggles on every repeat | `repeat` is skipped |
| SM-B11 | Enter during IME composition runs a row | skipped while composing |
| SM-B12 | the box is a fixed z 41: inside a Drawer or Dialog the backdrop covers it | the positioner z is its backdrop's + 1 at every level (`--layer-index`) |
| SM-B13 | a hover highlight scrolls the list | a pointer highlight never scrolls; keys scroll `nearest` |
| SM-B14 | the hotkey toggles even when another handler already `preventDefault`ed the keydown (an editor's Ctrl+K) or during IME composition | the shared `bindShortcut` skips both |

Kept from DS: Meta **or** Ctrl + K on every platform with Shift / Alt unchecked (D7; not `mod+k`);
Enter `.click()`s the row (D11: links and router `onClick`s keep working); the arrows wrap and
skip disabled rows; Home / End / PageUp / PageDown stay with the caret; Escape and an outside press
close it whatever the query; focus returns to the trigger, else to what had focus at open.

Not copied: the DS stories' `SearchTriggerButton` wrapper, inline callbacks and the
`placeholder='……'` literal (S1 in the measurements); the dead `SearchModalContent` rAF focus.

Lab-only: the page outside is `inert` with the scroll lock on `html` (R147, OB-M3; DS
`aria-hidden` + body `pointer-events:none`), as the lab Dialog. A SearchModal rendered inside a lab
Drawer or Dialog content is its logical child: closing that parent closes it with `parent-close`.

## Migration (`search-modal-api`, `../MIGRATION.md`)

| # | Change |
| --- | --- |
| S1 | `useSearchModalContext` removed (recipes in `MIGRATION.md`) |
| S2 | rows leave the Tab order |
| S3 | `SearchModalTrigger value` is native only |
| S4 | Ark DOM gone; `data-search-item` → `data-slot=search-modal-item`; `data-highlighted`, the field slot; kernel-owned ids; item `value` is a key; Input `defaultValue` → root `defaultQuery`; a consumer test id wins |
| S5 | SM-B1…B14; flag a local `code === 'KeyK'` hotkey fallback (it would toggle twice) |
