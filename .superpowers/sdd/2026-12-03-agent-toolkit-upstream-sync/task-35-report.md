# Task 35 report: B19 probes, toolbar, tree, popover, command, OTP, toast, dialog

## Probe results
| sha | component | result |
|---|---|---|
| d6174a54 | toolbar | pass: a toggle item wrapped by `Item asChild` is one item and one tab stop (ArrowLeft from Help reaches it, Space presses, Tab leaves, Shift+Tab returns) |
| 87353eeb | tree | n/a, no probe: our tree has no `current` (aria-current page) option |
| 0df3568a | tree | pass: rows re-rendered as new elements (new React keys, same values) keep their place; the branch's check reaches every row once |
| 6c1ea680 | tree | pass: a hydration that yields inside a branch (`Slow`, startTransition + hydrateRoot) logs no error; the cascade reaches the leaf (parents come from context) |
| 349836bd | popover | fail → ported: dev warning `WDS-B041` when the content holds a form and renders inside another form; quiet with fields only |
| 349836bd | command | fail → it.skip (R288, DS SearchModal also lets Enter through with no active item) |
| c6d8fea2 | command | no-list case failed → ported (`listed` state); the server-HTML and bound-list cases pass |
| bc93b25d | command | n/a, no probe: no controlled highlight (`value`) |
| c4f14ac8 | OTP | fail → it.skip (R288, Zag's hidden input has no minLength/pattern) |
| 616434e5 | OTP | pass: a controlled input edited mid-code keeps focus where an uncontrolled one does |
| 13e84a2f | toast | n/a, no probe: no joined announcement (each toast is its own role=status) |
| ef6d8ce4 | toast | pass: a second copy's `sharedToastStore()` is the first's; it reads and dismisses the first copy's toast |
| cfd026e5 | dialog | fail → ported: dev warning `WDS-B041` with 64223f12's wording ("its fields belong to that form") |
| 29306333 | dialog | n/a, no probe: no async close actions |

Each skipped probe was run active and failed (command: `expected false to be true` on defaultPrevented; OTP: `validity.valid` true).

## Files
- packages/behaviors/src/kernel/dev.ts: new code `WDS-B041` ("A popup's content renders inside a form.")
- packages/behaviors/src/primitives/popover/popoverPrimitive.ts: content bind warns (After UI SDK 349836bd)
- packages/behaviors/src/primitives/dialog/dialogPrimitive.ts: content bind warns (After UI SDK cfd026e5)
- packages/behaviors/src/primitives/command/commandPrimitive.ts: `listed: boolean | null` state; list bind sets it; input bind settles null → false a microtask later; `aria-controls` only while not `false` (keeps its 220c1a0 header)
- Tests: Toolbar.test.tsx, Tree.test.tsx, Popover.test.tsx, Command.test.tsx, OTPInput.test.tsx, Dialog.test.tsx, primitives/toast/toaster.test.ts (one describe 'UI SDK 64223f12 <name> fixes' each)
- packages/behaviors/THIRD_PARTY_NOTICES.md: command line gains c6d8fea2; a new probe-cases line (at `64223f12`)
- .superpowers/sdd/.../progress.md: probe results and rulings (also carries the orchestrator's uncommitted Task 34 completion row)

## Gates
- behaviors `npx rstest run`: 161 files, 3135 passed, 18 skipped
- behaviors typecheck: clean; build + check:types: 189 .d.ts clean
- behaviors compiler:audit: 0 bailouts
- biome on changed files: clean
- DS `npx rstest run src/lab`: 68 files, 2558 passed; DS typecheck exit 0
- `git diff eafa1ffb -- packages/design-system/src/components packages/design-system/src/theme`: empty
- TDD: the popover, dialog and command no-list probes failed before the source change and pass after it.

## Rulings
- R288: 349836bd's command half not ported — DS `SearchModalContent` prevents Enter only with `activeIndex >= 0`. Cost if wrong: Enter in an empty lab command inside a form submits it (swap backlog).
- R288: c4f14ac8 not ported — Zag 1.43.3 pin-input hidden input has maxLength only. Cost if wrong: partial codes pass native validation (swap backlog).
- c6d8fea2 ported without a DS check — drops a dangling idref only (O7); ported in our bind pattern instead of upstream's flagWhileBound/settleFlag. Cost if wrong: revert `listed`.
- Popover and dialog form warnings ported as dev-only checks under one new code WDS-B041, in our own files (R287); "Pass `container`" reads "Render it in a Portal". Cost if wrong: drop the checks and the code.
- 87353eeb, bc93b25d, 13e84a2f, 29306333: no probe — they fix features we lack. Cost if wrong: none.

## Concerns
- The tree hydration probe sets `IS_REACT_ACT_ENVIRONMENT = false` around the hydration (restored in `finally`) so React's act warnings don't count as hydration errors; whether jsdom hydration actually yields inside the branch is not asserted (upstream doesn't either).
- `WDS-B041` is a new dev code; any doc listing dev codes outside `DEV_CODES` was not found and not updated.
