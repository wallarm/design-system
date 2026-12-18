# Behaviors Lab, step 7: virtualization as in UI SDK

Parent specs: steps 1–6 (`2026-11-27-behaviors-lab-step6-design.md` and earlier). Their layout, story, gate, API, license, oracle-probe and no-Ark rules carry over unchanged.

Recon (session scratchpad, not in the repo): `virt-recon/{uisdk-virtualizer,uisdk-wiring,kernel-fit,lab-fit,synthesis}.md`. Plans copy what they need; `synthesis.md` §3.3 is the table of DOM assumptions to change, by file:line.

## 1. Intent

The user: "Нужно виртуализацию как в UI SDK". Asked how a consumer turns it on, the user chose **"as UI SDK + a prop"**: the kernel and the low-level API are UI SDK's, and the lab components add a turnkey prop on top so an ordinary consumer writes nothing.

## 2. What UI SDK does (the model we port)

- Two layers that never import each other: a framework-free windowing calculator `createVirtualizer` (`foundation/lists/virtualizer.ts`), and collection engines that run keys, typeahead and filtering on **indexes over data**, not on mounted rows.
- Every highlight move calls `onHighlight(key, { index })`; the consumer scrolls its window to `index`; the row mounts and the engine finishes the move (real focus: focus in a microtask once mounted; active-descendant: the idref appears once mounted).
- A highlighted row that only scrolled out stays highlighted while its key is in the data. Item `index` sets `aria-posinset` / `aria-setsize` (filtered count).
- Virtualized in UI SDK: Select, Combobox, Command, Autocomplete, Listbox, Tree. **Not** trigger-menu.

## 3. Goals

- **Kernel `virtualizer` behavior**, a port of UI SDK `createVirtualizer` without `findable`: `count`, `estimate`, `key`, `overscan` (4), `horizontal`, `scrollMargin`, `keep`, `onEnd`, `endThreshold` (10); `items()` (stable snapshot), `size()`, `subscribe`, `connect`, `measure`, `scrollToIndex(i, { align: auto|start|center|end })`, `refresh`, `reset`. Measured rows (one shared ResizeObserver, sizes keyed by data key, scroll anchoring when a row above the viewport resizes). React `useVirtualizer` over `useSyncExternalStore`. Exported from `@wallarm-org/behaviors`.
- **Data-driven engines** in the `select`, `listbox` and `tree` primitives, same contract for each:
  1. order from data (`items`) wherever data is given; DOM registry stays the fallback for JSX-only lists;
  2. `onHighlight(key, { index, event })` on every non-pointer highlight move;
  3. item `index` → `aria-posinset` / `aria-setsize`; Tree gets level / posinset / setsize from data;
  4. late mount: a move to an unmounted key is pending and completes on the row's bind;
  5. unmount is not removal: recover only when the key left the data;
  6. arrows, Home/End, PageUp/PageDown (±10; ends in an open Select, as UI SDK), typeahead, Shift ranges, Ctrl+A, the tree check cascade all run over data.
- **Composition API, UI SDK names:** Select `items`, `onHighlight`, `SelectItem index`, the list render-fn state `{ items }` (filtered visible items), `SelectContent viewportRef`; Listbox `items`, `onHighlight`, `ListboxItem index`, render state `items`; Tree flat mode `items`, `expanded`, `onExpandedChange`, `onHighlight`, rows as flat siblings, `visibleTreeRows` re-exported. Nested Select levels: one window per level panel.
- **Turnkey prop** on lab `Select` (flat, nested levels, search), `Tree` and `Listbox`: `virtual` (`true` or `{ estimate?, overscan? }`), which needs `items` and builds the window itself with the kernel virtualizer and the component's default row render. No look change against the non-virtual component apart from rows being windowed; the scroll area thumb works (`viewportRef`, content `h-auto min-h-full`).
- **Probes:** port UI SDK `combobox.virtual.spec.ts` and `command.virtual.spec.ts` scenarios onto lab Select with search, plus Tree and Listbox probes; run the same scenarios against UI SDK's own virtual fixture as the behavior oracle. Port UI SDK's windowing unit tests (`rebuilt-blocks.test.ts` virtualizer cases).
- **Side fix:** lab DropdownMenu gets highlight-reveal (scroll the highlighted item into view); it is not virtualized, as UI SDK.

## 4. Non-goals

- `findable` (Ctrl+F over unrendered rows): Chromium-only, additive later (landed in step 8).
- Virtualizing DropdownMenu / Menu (UI SDK does not).
- Moving DS components (Select, FilterCascade, TreeView, Table) onto the kernel virtualizer; DS Table keeps `@tanstack/react-virtual`.
- Variable-height rows in stories beyond one measured-row story; Fenwick-tree prefix sums (O(n) rebuild is fine at 10k).

## 5. Anti-goals

- Ark, Zag or `@tanstack/react-virtual` reachable from lab or `behaviors` code; no new runtime dependency.
- A virtualized list that silently falls back to DOM order (wrong End / Ctrl+A / cascade). Turning on `virtual` without `items` is a dev warning and renders non-virtual.
- React Compiler bailouts in lab or behaviors (the reason for the port over TanStack).
- Any regression of a non-virtual lab component's existing parity tests.

## 6. Constraints

All of steps 1–6. Ported files carry `// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.` and a `THIRD_PARTY_NOTICES.md` entry. Measure UI SDK behavior (playground fixture) before matching and commit the measurements (`docs/superpowers/specs/2026-11-30-behaviors-lab-step7-measurements.md`). Inline `top` / `height` from the virtualizer are runtime geometry: allowed in the turnkey render and in stories via the kernel `paintStyle` path or a style prop, stated once in `lab/README.md`. Update the deferral lines (`lab/Listbox/API.md`, `lab/README.md`, `lab/Select/Select.stories.tsx`).

## 7. Approaches (decided)

- **Kernel port of UI SDK virtualizer** over `@tanstack/react-virtual` (already a DS dependency): no dependency in `behaviors`, Compiler-clean (DS Table must leave its TanStack owners uncompiled), same windowing as the reference. Cost: ~300 lines to own.
- **UI SDK composition + turnkey prop** (user's choice) over composition only or prop only. The prop is a thin lab layer over the public composition API; nothing the prop does is unavailable to a hand-written window.
- **Order:** kernel virtualizer → Select (data model exists, active-descendant focus) → Listbox → Tree (flat mode next to the nested DOM, not replacing it) → turnkey props → probes and docs.

## 8. Left to the builder

File split; the exact `virtual` option shape beyond `estimate` / `overscan`; whether the active-descendant idref is withheld until mount (UI SDK withholds — default) via a mounted set; how `rovingFocus` skips its O(n log n) resort in data mode; the Tree flat-mode render; measured-row story content. UI SDK behavior measured in the playground wins over these defaults.
