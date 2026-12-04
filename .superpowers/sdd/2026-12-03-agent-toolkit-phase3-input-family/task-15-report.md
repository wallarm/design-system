# Task 15 report: token input primitive, view and editing (L2-04 port)

## Built
- `packages/behaviors/src/primitives/tokenInput/tokenInputPrimitive.ts` — port of upstream `token-input.ts`, `token-input-api.ts`, `token-input-parts.ts` (64223f12) in one file: state, sync, api (commit/undo/redo/pending tokens/announcements/editor adapter), slots `root editor token token-remove form-input`, agent actions `setValue insert removeToken clear`.
- `.../tokenInputView.ts` — port of `token-input-view.ts` (contenteditable DOM, hosts, offsets, selection, rects, `renderStaticHtml`).
- `.../tokenInputEditing.ts` — port of `token-input-editing.ts` (beforeinput/input/keys/clipboard/drag/composition/selection).
- `.../tokenInput.test.ts` — upstream `token-input.test.ts` (titles kept, through `mount`) + 7 ours.
- Modified: `src/index.ts` (exports), `tokenInputModel.ts` (TSDoc on `isToken`, header first sentence shortened), `src/kernel/reasons.ts` (`cut`, `undo`, `redo`), `src/kernel/schema.test.ts` (KEPT row), `src/tests/fixtures.ts` (HORIZONTAL fixture), `src/tests/coverageExemptions.ts` (`pattern` per brief, `direction`), `src/agent/agentKeys.test.tsx` (SAMPLES row, 38 blocks), `THIRD_PARTY_NOTICES.md`, `packages/design-system/src/lab/API_CONVENTIONS.md` §17.

## Evidence
- Red first: `npx rstest run src/primitives/tokenInput/tokenInput.test.ts` failed (modules missing) before the ports.
- `tokenInput.test.ts`: 21 passed.
- Behaviors full: 201 files, 3767 passed, 21 skipped.
- typecheck green; build + check:types 237 .d.ts clean; compiler:audit 238 files, 0 bailouts; docs:check llms.txt 29 863 bytes, 168 pages; biome clean on changed files.
- DS: `npx rstest run src/lab` 70 files, 2606 passed; DS typecheck green; `git diff --stat 0c3502e8 -- packages/design-system/src/components packages/design-system/src/theme` empty.

## Rulings
See the Task 15 section of progress.md (insert's fourth `place` argument; the wider upstream api; `held` normalization because the kernel writes a controlled value raw after `sync`; text-only fixture because hosts aren't slots; direction exemption; editor rule in `wds-behaviors`; form input written in bind; model header shortened for llms.txt).

## Concerns
- Kernel seam: our `optionState` writes controlled options after `sync`, so a primitive cannot normalize a controlled value in `sync`. Token input works around it with `held`; combobox's `shapedForMultiple` likely has the same blind spot for a controlled `value` across a `multiple` flip.
- Token hosts (`data-slot="token-input-host"`) carry state hooks the part reference doesn't list; Task 16 should decide whether the docs model learns non-slot parts.
- React concerns for Task 16: `contentEditable` children managed by the core (React must not render children into the editor; `suppressContentEditableWarning`), and token content rendered into `internal.hosts()` via portals keyed by `hosts` state.
- `llms.txt` at 29 863 / 30 000: the next export-adding task needs a trim first.
- No browser check (no React parts or story in this task).
