# Agent toolkit upstream sync (UI SDK 64223f12) — progress ledger

## Task 0: Port-base switch in the notices-sync test (R285) — DONE

- `packages/behaviors/src/conventions.test.ts` (module-private): `type PortBase = '220c1a0' | '64223f12'`,
  `portHeader(base)`, `AT_HEAD = '(at \`64223f12\`)'`, `noticesProblems(pkgRoot)` with messages
  `missing: <rel>`, `no header: <rel>`, `wrong header: <rel> (want <base>)`, `unlisted: <rel>`,
  `conflicting base: <rel>`. A NOTICES line holding `AT_HEAD` (anywhere on the line) wants the
  `64223f12` header on every file it names; any other line wants `220c1a0`.
- `packages/behaviors/THIRD_PARTY_NOTICES.md` preamble names both bases, the `(at \`64223f12\`)`
  marker and `fixes from 64223f12: <shas>`.
- Later tasks: to re-sync a file, change its header to `portHeader('64223f12')` and add the marker to
  every NOTICES line naming it (a file named by one marked and one unmarked line fails as
  `conflicting base`).
- Ruling: `conflicting base` is reported instead of (not alongside) `no header` / `wrong header` for
  that file — one actionable message per file — cost if wrong: a later task sees one message where it
  expected two; trivial to split.
Task 0: complete (commits 22e07c2..7feb0f5, review clean; rounds 0)
  Rulings: Ruling: for a file named by both a marked and an unmarked line, `conflicting base` replaces the header checks, so there is one message per file. Why: the brief expects exactly ['conflicting base: src/e.ts']. Cost if wrong: a later task sees one message where it expected two, which is a trivial split. | Ruling: AT_HEAD is matched anywhere on the NOTICES line, as the brief says. Cost if wrong: a line that quotes the marker after ' from ' would switch base, and no line does that today. | Ruling: created progress.md, which was absent, with the Task 0 interfaces (PortBase, portHeader, AT_HEAD, the noticesProblems messages) for later tasks.
  Minors: packages/behaviors/src/conventions.test.ts: no test pins the happy path for a marked line (a line holding (at `64223f12`) plus a file whose header is portHeader('64223f12') -> []). Today only the real-repo test would catch a regression there, and that test has no marked lines until a later task adds one. A one-case test would close it. | packages/behaviors/THIRD_PARTY_NOTICES.md:8: the preamble line contains AT_HEAD literally, so the parser reads it as a 64223f12 line. That is harmless today because the line names no .ts/.tsx token before ' from ', but it couples the prose to the parser. Rewording it (e.g. 'lines marked with the 64223f12 marker') or skipping lines before 'Ported files' would remove the trap. | packages/behaviors/src/conventions.test.ts (first noticesProblems test): it still carries its own inline mkdtemp/write/rm helper, while the new problemsOf helper does the same job. It could reuse problemsOf to cut the duplication. | Commit 7feb0f52 also adds .superpowers/sdd/.../task-0-report.md, which the brief's add step does not list (it lists only progress.md). It is harmless workflow bookkeeping and touches no package path.

## Task 1: Names without hidden or secret text (A1, A8) — DONE

- Interfaces produced: `kernel/accessibleName.ts` (64223f12 header, NOTICES line marked) exports
  `apart(el, name)`, `labelElements(el)` next to `accessibleName`, `hasAccessibleName`,
  `namedByContent`, `roleOf`; `isHidden` read lazily in `contentOf`; a `fieldset` is named by its
  first `legend`. `agent/marks.ts` exports `nameOf(el)`, `unread`, and `textOf(el, skip?)` with
  upstream's `apart` spacing and `unread` skip (`namersOf` internal; `Element.closest` /
  `Element.contains`, D7). `agent.ts` and `registry.ts` no longer import `accessibleName`; every
  name they read goes through `nameOf`; `registry.ts` `rowOf` reads `labelElements` (a3bc191b).
- Port map (Task 1 rows):
  | sha | ported to |
  | --- | --- |
  | cede51f3 (nameOf part) | `marks.ts` `nameOf`/`namersOf`/`unread`; `agent.ts` `textOrName`, `renderedItems`; `registry.ts` `componentLabel` |
  | 83e116e9 | `marks.ts` (secret legend text); tests `agentSectionLandmarks.test.tsx` / `a legend inside data-agent-secret names no section`, `a legend names its section without its secret text`, `a secret element a legend points to names nothing` |
  | a91eb90f | `marks.ts` `marked` (secret region a name points into); test `an element inside a secret region that a fieldset points to names nothing` (shadow half skipped, R291) |
  | cc2582ec | `accessibleName.ts` fieldset legend, `marks.ts` legend source; tests `%s tells two buttons of one name apart` (section half only, see ruling), `a legend inside data-agent-hidden names no section`, `a legend names its section without its hidden text`, ours `a fieldset is named by its first legend`. `regions` += `section` lands with `sectionsOf` in Task 12 |
  | 4be6e4a1 | `accessibleName.ts` `apart`; test `children that aren't plain inline read as separate words, inline ones run together` |
  | 898012f5 | `marks.ts` `textOf` spacing; test `agentLabels.test.tsx` / `an item's label puts a space between its blocks, as it reads on the page` (Listbox) |
  | a3bc191b | `accessibleName.ts` `labelElements`, `registry.ts` `rowOf`; tests `a component whose element has a labels option is still named in the snapshot`, ours `an element whose labels is not the dom label list reads no labels` |
  | 0227ad1d | `accessibleName.ts` lazy `isHidden`; tests `a label of plain text names without reading styles`, `a hidden label still gives all its text` (popup half not ours: `popup-hidden-entering` is Task 8's area) |
  | 8250b4db (test only) | `agentLabels.test.tsx` / `a slider's name leaves out what its field's label keeps from agents` (thumb `aria-labelledby` stands in for the web field) |
  | agent-labels.test.ts rest | skipped, R291 (1e6aef9b, d01d7852, 89e15f79: web-adapter keying) |
- Review Focus 1 pinned: `agentLabels.test.tsx` / `a component labelled from inside data-agent-secret never shows that text to the agent` (snapshot, query, agent.subscribe records after a trusted PageUp, act error) plus `observe never shows a secret label's text either`.
- Ruling: `agentSectionLandmarks.test.tsx` reads each region's name through `nameOf` (what upstream's `sectionsOf` calls) instead of the snapshot's `section`, and the `"Account > Delete"` step half is left to Task 12 — why: `entry.sections`, the snapshot's `section` and `A > B` places are cede51f3's A15 feature, which the plan assigns to Task 12; porting them here would split that task — cost if wrong: Task 12 must swap the `sections()` helper for `entry.section` and add the act half (one helper, one step).
- Ruling: `marks.ts` keeps its 220c1a0 header and its NOTICES line gains `; fixes from 64223f12: …` (also `agent.ts`'s line: cede51f3) — why: R285 flips the `{registry,marks,observe}` and `agent.ts` lines only when the last task touching them lands; a marked line now would demand the 64223f12 header on registry/observe too — cost if wrong: none; the last task flips the line.
- Ruling: "registry.ts stops importing accessibleName" read as the function; `registry.ts` imports `labelElements` from `kernel/accessibleName` as upstream does (a3bc191b) — cost if wrong: one import moves to re-export through `marks.ts`.
- Ruling: `contentOf`'s `hidden ??=` keeps upstream's parameter assignment with a `biome-ignore lint/style/noParameterAssign` — why: port, don't rewrite — cost if wrong: a two-line local.
