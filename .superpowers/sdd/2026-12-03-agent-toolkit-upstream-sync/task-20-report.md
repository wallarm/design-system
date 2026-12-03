# Task 20 report: focus trap re-check after Safari's Tab (B5, upstream 8060d16d)

Commit: 9a0b09f9 `refactor(behaviors): keep focus in a trap when Safari's Tab skips its buttons`

## Built
- `packages/behaviors/src/behaviors/focusTrap.ts` keydown: on a Tab the trap lets through (native move), a `setTimeout(0)` check moves focus to `(shiftKey ? end : first) ?? boxes[0]` when `doc.activeElement` is no longer inside (not in a container, not in a persistent layer, not accepted by `options.contains`), the trap is not released and it is still on top. This is upstream's popup.ts trap-mode code with our trap's notion of inside. The radio-group and cross-container steps now `return go(next)` so the check only follows native moves; with no next stop the check still runs (upstream's `index < 0` path).
- `focusTrap.test.ts`: `Tab keeps focus inside where the browser's Tab skips the buttons`. It Tabs from a text field, blurs to the body with no focusin (Safari), and after the timer focus is on `first`. With Shift it ends on `last`, and a native move that stays inside is left alone.
- `THIRD_PARTY_NOTICES.md`: the focusTrap line gains `fixes from 64223f12: 8060d16d (...)`. The headers stay at `220c1a0` (R285).

## Evidence
- Red: the new test failed (focus on body, expected `first`), 1 failed / 23 passed.
- Green: focusTrap.test.ts 24/24. Behaviors full run: 160 files, 3050 tests passed. Behaviors typecheck, build, check:types (189 .d.ts clean) and compiler:audit (0 bailouts) all clean. Biome is clean on the changed files. DS `src/lab`: 68 files, 2558 tests passed. DS typecheck clean. `git diff --stat` on DS components/theme is empty.

## Rulings
- Ruling: focusTrap.ts and its test keep the 220c1a0 header and NOTICES gains `fixes from 64223f12: 8060d16d` — why: R285, this is a cherry-picked fix; upstream's test is a Playwright spec, ported as a unit case — cost if wrong: none.
- Ruling: the re-check runs on every Tab the trap passes through, including when there is no next stop, and it counts persistent layers and `options.contains` as inside (the analog of upstream's `layerContains`) — why: this matches upstream control flow and the focusin pull-back's notion of inside — cost if wrong: none.

## Concerns
None. Parity: R288 (b) lost focus. A Tab that stays inside is unchanged, so nothing a person sees changes in Chromium/Firefox.
