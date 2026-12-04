# Task 16 report: Token input React parts and story (L2-04)

## Built
- `packages/behaviors/src/react/parts/tokenInput/TokenInput.tsx` (port of UI SDK `packages/react/src/token-input.tsx`, 64223f12): `createTokenInputParts(elements)` on `createParts`, with wrapped `Root` (takes `renderToken`; portals each token's content into its core-made host, toggles `setCustom` in a layout effect), `Editor` (first value as `dangerouslySetInnerHTML` from `renderStaticHtml`, `suppressHydrationWarning`, so a server render shows it), `Token` / `TokenRemove` (read the token id from a context set inside `renderToken`; outside it they throw `WDS-B024`). Default set exported; `useTokenInputState = parts.useRoot`.
- Exports from `./react`: `createTokenInputParts`, `TokenInputRoot`, `TokenInputEditor`, `TokenInputToken`, `TokenInputTokenRemove`, `TokenInputFormInput`, `useTokenInputState`, types `TokenInputElements`, `TokenInputParts` (`react/index.ts`, `react/primitives.ts`).
- `TokenInput.test.tsx`: 6 upstream tests (titles upstream's) + 5 ours: test-id cascade (`tokens--editor`, `tokens--token`, `tokens--token-remove`, `tokens--form-input`), the editor is a `role="textbox"` with `aria-multiline` and its name, server render shows the first value, analytics attrs land on the contenteditable, `an agent insert reports source agent` (createAgent().act). No `checkPattern(`.
- Story `packages/design-system/src/lab/primitives/TokenInput.stories.tsx` (`Behaviors Lab/Primitives/TokenInput`): `Mentions` (tokens styled with `tagRecipe` + `badgeRecipe`, remove button), `Submit` (`submitShortcut: 'mod+enter'`, FormInput, sent text output). Named handlers, no wrappers, no overlays.
- `THIRD_PARTY_NOTICES.md`: one line for TokenInput.tsx and its test (at `64223f12`).

## Rulings
- Ruling: the root renders a `div` (upstream TokenInput has no element) — why: the test-id base and className/analytics need a node, as Combobox's root — cost if wrong: a `root: null` spec in the default set.
- Ruling: `FormInput` is a part the consumer renders (upstream renders it inside TokenInput automatically) — why: the brief lists `TokenInputFormInput` as an export, and Combobox does the same — cost if wrong: a forgotten FormInput submits nothing under `name`.
- Ruling: no field context (upstream `useFieldControl`/`controlRender`) — why: our React parts have no field context (Combobox/Autocomplete don't either) — cost if wrong: a Field around it won't pass name/disabled.
- Ruling: `Token`/`TokenRemove` pass only `token` (upstream also passes `id` as the key) — why: `id` would render a DOM id (WDS-B022 territory) and collide across instances — cost if wrong: parts map keyed '' for tokens (agent does not address tokens by part).
- Ruling: `Tokens` uses `'use no memo'` — why: it reads `api.internal.hosts()` (instance state) each store change; the compiler would cache it on the never-changing api — cost if wrong: none.
- Ruling: upstream's "first value in markup" is pinned with `renderToString`, since a client render binds at once.

## Test evidence
- `npx rstest run src/react/parts/tokenInput`: failed first (module missing), then 11 passed.
- Behaviors full: 202 files, 3778 passed / 21 skipped.
- behaviors typecheck clean; build + check:types (238 .d.ts clean); compiler:audit 0 bailouts; docs:check (llms.txt 29 863 bytes, unchanged).
- biome clean on changed files (one `biome-ignore` for `noDangerouslySetInnerHtml`: renderStaticHtml escapes labels/types).
- DS `npx rstest run src/lab`: 70 files, 2606 passed; DS typecheck green. `git diff --stat -- packages/design-system/src/components packages/design-system/src/theme` empty.

## Concerns
- Storybook on :6007 was not running, so the story was not checked in a browser (typecheck only).
- llms.txt still at 29 863 / 30 000 bytes; parts don't appear to add to it, but the next root exports will need a trim.
