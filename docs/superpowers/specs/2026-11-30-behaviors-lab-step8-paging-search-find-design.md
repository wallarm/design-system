# Behaviors Lab, step 8: paging, server search and find-in-page, as in UI SDK

Parent specs: steps 1–7. Their layout, story, gate, API, license, oracle-probe and no-Ark rules carry over unchanged. Step 7: `2026-11-30-behaviors-lab-step7-virtualization-design.md`.

Recon (session scratchpad, not in the repo): `step8-recon/{synthesis,uisdk-loadmore,uisdk-async,uisdk-findable,kernel-lab-fit,ds-oracle}.md`. Plans copy what they need. `synthesis.md` §4 lists the changes by file:line, and §5 lists decisions D1–D15.

## 1. Intent

The user asked what is still missing compared with UI SDK. The answer was:
- paged loading (`onLoadMore` + `status`);
- server search (`createAsyncOptions` + `filter={false}`);
- `findable` (Ctrl+F over unrendered rows).

The user then said: "давай добьем все что осталось". UI SDK's Combobox, Command and Autocomplete are out of scope: DS has none of them, and lab mirrors DS. DS Table stays on TanStack, as decided in step 7.

## 2. What UI SDK does

- **`createLoadMore({ count, status, onLoadMore })`.** This is a gate that asks once per page:
  - it never asks while `loading`;
  - it asks again at the same count only after an `error`.
- **Two triggers feed the gate.**
  - Any highlight that lands on the last enabled visible item (`onLastReached`). Keys, hover, focus and auto-highlight all count.
  - A capture-phase `scroll` listener on the popup content that fires within 40px of the end.
  - The virtualizer's own `onEnd` is never wired to the gate.
- **`status: 'idle' | 'loading' | 'error'`.** Loading puts `aria-busy` on the `role=listbox` element.
- **Coverage.** Select, Combobox, Autocomplete and Command have the gate. Listbox and Tree do not.
- **`createAsyncOptions(load, { debounce = 200, query, immediate })`** returns `getState`, `subscribe`, `setQuery`, `reload`, `loadMore` and `cancel`.
  - `setQuery` reports `loading` as soon as a key is pressed.
  - Only the latest answer lands; earlier requests are aborted.
  - Old items stay visible while the next page loads.
  - React wraps it as `useAsyncOptions`.
  - A consumer passes `filter={false}` so the list does not filter the server's results again.
- **`findable`.**
  - Each unrendered row gets a `hidden="until-found"` stand-in.
  - On a match, `beforematch` scrolls to the row and moves the matched text into the row's `findableText` slots.
  - The row carries `found` until the next pointerdown or keydown.
  - It works only where `onbeforematch` exists (Chromium). Elsewhere the slots just hold the text.

## 3. Goals

- **Kernel (UI SDK names).**
  - `createLoadMore` and `ListStatus` in `behaviors/loadMore.ts`.
  - `createAsyncOptions` in `behaviors/asyncOptions.ts`, and `useAsyncOptions` in `react/`.
  - `findable` in `createVirtualizer`: `findable` option, `connect(el, { findable })`, `findableText`, `VirtualItem.found`, `behaviors/findableRows.ts`.
  - All of them exported.
- **Primitives (`select`, `listbox`, `tree`).**
  - `onLoadMore` and `status` options.
  - Highlight-on-last triggers the gate; so do End or ArrowDown at the clamped end.
  - A capture scroll listener on the list scroller.
  - `aria-busy` while loading.
  - A Retry trigger with no parent.
- **Lab.**
  - **`onLoadMore` and `status` props** on Select, Listbox and Tree.
  - **Status rows after the last row**, in the DS FilterCascade look: three skeleton rows while loading, and "Couldn’t load" with a ghost Retry button on error.
  - **Empty state** is hidden while loading.
  - **Server search.** `useSelectSearch(collection, { filter: false })` forces top-level search and ignores `searchThreshold`.
  - **Find in page.** `virtual: { findable: true }` renders each turnkey row label through `findableText`.
  - **Stories:** `InfiniteScroll` (Select, Listbox, Tree), `AsyncSearch` (Select), `FindInPage` (Listbox, Tree).
- **Probes** against :6007 recorded in `2026-11-30-behaviors-lab-step8-measurements.md`. They port these UI SDK scenarios:
  - `list.rows.spec.ts` "loading more": keyboard to the last row loads a page, wheel to the end loads a page, and the last page loads no more;
  - a findable `beforematch` probe.

## 4. Non-goals

- Combobox, Command and Autocomplete components.
- A `Status` part with custom text.
- A `total` / `aria-setsize` override: `aria-setsize` is the number of loaded rows, as in UI SDK.
- Paging inside nested Select levels or Tree branches (those use `loadChildren`).
- Scroll paging for a non-virtual Listbox or Tree whose scroller is an ancestor: there, paging works only from the keyboard, and the docs say so.
- Committed e2e or screenshot baselines (R97 carries over).

## 5. Anti-goals

- Ark, Zag or `@tanstack/*` reachable from lab or behaviors code, and no new runtime dependency.
- A visible change to any lab component that does not pass the new props: with no props, the DOM is byte-identical and the pinned "same DOM" tests stay green.
- One scroll firing two loads: the gate is the only dedupe.
- Scrolling a nested Select panel that is not the top level calls the root `onLoadMore`.
- A new visual style with no DS source.
- React Compiler bailouts in lab or behaviors.

## 6. Decisions (from recon §5, numbered as rulings)

| Ruling | Decision | Cost if wrong |
|---|---|---|
| R100 (D1) | Listbox and Tree get `onLoadMore` / `status` even though UI SDK has none. Tree pages root rows in flat `items` mode only. | Low. The props are opt-in. |
| R101 (D2) | One kernel gate, shared by all three primitives. | Medium. |
| R102 (D3) | The lab never wires the virtualizer's `onEnd`. The kernel scroll capture hears the same scroller. | Medium: two gates would fire twice. |
| R103 (D4) | `bind(el, accept)` pages only for a scroller marked `data-load-more`: the flat viewport, the top panel and the search list. | High: deep panels would page the root. |
| R104 (D5) | End or ArrowDown at the clamped end also triggers the gate, so a keyboard user can retry after an error. rovingFocus gets a callback with no `preventDefault`. | Low. |
| R105 (D6) | Fix UI SDK's `page = next` before success: a failed page is requested again. Pinned by a test. | Medium. |
| R106 (D7) | `filter: false` forces `in: 'top'` and makes the list searchable. | High: `pathSearch` would filter the server's results again. |
| R107 (D8) | The gate re-arms when `count()` drops (a new query). This differs from UI SDK and is pinned. | Low–medium. |
| R108 (D9) | Status rows plus kernel `announce` ("Loading", "Couldn’t load more."); no exported Status part. | Low. |
| R109 (D10) | Findable layers attach to a lab-owned wrapper that holds only the sizer, so React siblings never land after `layers.after`. | High. |
| R110 (D11) | `findableRows` is imported lazily. | Low. |
| R111 (D12) | Turnkey rows use `findableText` slots. | Medium. |
| R112 (D13) | No style for a found row; only `data-found` is exposed. | Low. |
| R113 (D14) | `aria-setsize` is the number of loaded rows. | Low. |
| R114 (D15) | `virtual.findable` exists on Select for symmetry. In a popup, Ctrl+F only searches open content. | Low. |

## 7. Constraints

Everything in steps 1–7 applies. Every ported file starts with `// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.` and gets a `THIRD_PARTY_NOTICES.md` entry. Stories follow the existing rules: overlays start closed, no wrapper components, no inline arrow callbacks in JSX. Fake fetchers live at module scope.
