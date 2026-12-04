# Task 22 report: Stick-to-bottom (L1-34, C14)

Commit: 463337cd refactor(behaviors): follow a growing log with stick-to-bottom

## Built
- `packages/behaviors/src/behaviors/stickToBottom.ts`: port of UI SDK `foundation/lists/stick-to-bottom.ts` at 64223f12 (header 64223f12). The only logic change is marked `Ours:`. `options` can be an object or a getter (`settings()`), read on every use: for `initial` at creation, and for `threshold` and `onChange`. Other changes: `!` on indexed access for noUncheckedIndexedAccess, and a biome-ignore on upstream's `() => void listeners.delete(listener)`.
- `packages/behaviors/src/kernel/events.ts`: `isEditing(target)` (4d5171e8), internal. It is not exported from the package index.
- `packages/behaviors/src/react/useStickToBottom.ts`: `useStickToBottom(options?)` returns `{ ref, state, scrollToBottom }`. `log` comes from a pure `useState` lazy init over `createStickToBottom(() => latest.get())`. `latest` is a `box` set in a layout effect, as in `useVirtualizer`. `state` uses `useSyncExternalStore(log.subscribe, log.get, log.get)`. `ref` returns the React 19 cleanup.
- Exports: `createStickToBottom`, `StickToBottom`, `StickToBottomOptions` and `StickToBottomState` from `.`, and `useStickToBottom` from `./react`. All are `@experimental` with header TSDoc.
- Story `Behaviors Lab/Primitives/StickToBottom` (`BuildLog`) in `packages/design-system/src/lab/primitives/StickToBottom.stories.tsx`. It is ported from upstream's `examples/behaviors/react/stick-to-bottom.tsx` and carries the header and a NOTICES line. It streams a line every 250 ms through an interval that is cleared on unmount, and stops at 80 lines. A "Jump to latest" `buttonBaseRecipe` + `buttonRecipe` (outline/neutral) button shows while `!state.following`. The story uses named handlers, has no wrapper components and has no overlay.
- NOTICES: added a new stickToBottom line, a new story line, and on the events line `(isComposing and isEditing) ...; fixes from 64223f12: 4d5171e8`.

## Tests (TDD: red first, 11 failed / 3 passed before implementing)
- `stickToBottom.test.ts`: all of upstream's `describe("createStickToBottom")` block (lines 494-731, every test with its title), plus the `scroller` helper. That is 10 tests, not 9: upstream at 64223f12 has 10 in that range, including the fourth prepend case, "prepend right after a scroll, before its event, keeps the new position".
- `useStickToBottom.test.tsx`: "the hook's state follows the log and scrollToBottom follows again". It also pins that `onChange` is read through the latest options and that `ref` stays stable across re-renders.
- `events.test.ts`: "isEditing is true for inputs, textareas, selects and contenteditable".

## Gates
- behaviors `npx rstest run`: 210 files, 3894 passed, 21 skipped, 0 failed.
- `typecheck`: clean. `build` + `check:types`: 248 .d.ts files clean. `compiler:audit`: 249 files, 0 bailouts. `docs:check`: llms.txt 29 782 bytes (under 30 000), 174 pages.
- biome on the 9 changed source files: clean.
- DS `npx rstest run src/lab`: 71 files, 2608 passed. DS `typecheck`: exit 0.
- `git diff --stat 70e32a5a -- packages/design-system/src/components packages/design-system/src/theme`: empty.

## Rulings
- Ruling: events.ts keeps its plain 220c1a0 header, and the 4d5171e8 sha goes on its NOTICES line only — packages/behaviors/CLAUDE.md says "appends ... and keeps its header", noticesProblems requires the plain header, and Tasks 4 and 9 set this precedent — cost if wrong: a one-line header edit plus a test-rule change.
- Ruling: `ref` is built once inside the useState lazy init rather than per render as the brief's inline `el => ...` reads — a per-render callback ref would disconnect and reconnect the scroller on every state change unless React Compiler memoizes it — cost if wrong: none, since the contract and type are the same.
- Ruling: indexed access uses `!` rather than restructured guards — this keeps upstream's control flow (port, don't rewrite) — cost if wrong: none at runtime, because each index is bounds-checked just before it is used.
- Ruling: the story is ported from upstream's example but sits on `useStickToBottom`, not a definePrimitive — R347 says no primitive and no twin — cost if wrong: none.

## Concerns
- The story has not been checked in a browser. Storybook on :6007 was down (curl returned 000), and the rules forbid starting it. A headless check should run before the phase closes.
- The ledger commit includes the orchestrator's earlier uncommitted "Task 21: complete" lines in progress.md, as the add step requires.
