# WallyAssistant: composable parts, logic in hooks, item attributes for analytics (WDS-211)

Jira: WDS-211 (parent WDS-81). Consumer: agentic-layer `packages/copilot-widget` (AGL-307).

## Why

The Wally chat in the Wallarm Console must be covered with Amplitude events (AGL-307). The console
captures clicks through GTM by `closest('[data-analytics-id]')`; the remote only has to put
`data-analytics-id` / `data-analytics-props` on the real click targets.

`WallyAssistant` renders several targets internally with no way to reach them
(`ANALYTICS_GAPS.md`: suggestion pills, textarea / Send / Stop, permissions trigger and rows, context
chip remove). Its own escape hatch, the `input` slot, means re-implementing the composer logic that
lives inside the component (draft, submit guard, suggestion select). The gap file names the next
decision point: "when product asks for per-target analytics inside the closed panel" — that is now.

## Goals

1. **Item attributes.** The data items that become repeated click targets carry arbitrary HTML
   attributes the DS forwards verbatim to the real target, so the prebuilt `WallyAssistant` is
   analytics-ready without extra props:
   - `ChatSuggestionItem.attributes` → the suggestion pill `<button>`;
   - `ChatToolPermission.attributes` → the permission switch (its interactive root);
   - `ChatContextItem.attributes` → the chip's remove button (`TagClose`).
2. **Logic in hooks.** Everything `WallyAssistant` decides today moves into exported hooks;
   `WallyAssistant` becomes a composition of those hooks and exported parts, behaviour unchanged.
3. **Composable parts.** The internal pieces become exported components, so a consumer can rebuild
   the panel (or only its `input`) from the same parts and tag every single target (textarea,
   Send/Stop, permissions trigger) directly.

## Non-goals

- No analytics SDK, provider, event schema or analytics-named prop in the DS (`docs/metrics/contract.md`).
- No change to the look, a11y model, or behaviour of `WallyAssistant` for current consumers.
- Message actions (copy, thumbs), approval options and retry keep their existing seams
  (`renderMessageActions`, `renderPart`); this spec only adds a story recipe for them.
- Scroll-to-latest, step toggles, markdown links stay as recorded in `ANALYTICS_GAPS.md`.

## Anti-goals

- A consumer has to copy DS logic to tag a target (what this removes).
- `data-analytics-props` parsed, reshaped or dropped on the way.
- Consumer attributes able to break the component: `onClick` / `onCheckedChange` replacing the DS
  handler, or `disabled` / `checked` overriding DS state.

## Approaches considered

| | Approach | Trade-off |
|---|---|---|
| **A (chosen)** | `attributes` on data items for repeated targets; single targets (textarea, Send/Stop, permissions trigger) through the `input` slot composed from new hooks and parts; message actions, approval, retry through existing seams | Fits the contract (generic attributes, no analytics names); the prebuilt panel covers the list targets with zero layout code; Send/Stop needs a small `input` composition |
| B | A render prop per target (`renderSuggestion`, `renderPermissionItem`, `renderSubmit`, …) | Contract-compliant but adds ~6 props and verbose consumer code for the same result |
| C | One resolver `getTargetProps(target, ctx)` | Most compact, but it is a slot prop for analytics, which the contract forbids; needs a contract change |

Chosen by Ilya Pashkov: A.

## Design

### 1. Item attributes

```ts
/** Plain, serializable DOM attributes for an item's click target, forwarded verbatim. No handlers:
 *  chat data stays plain data (model.ts), interactions are reported through the existing callbacks. */
type ChatItemAttributes = {
  readonly id?: string;
  readonly className?: string;
  readonly title?: string;
} & { readonly [key: `data-${string}`]: string | number | boolean | undefined }
  & { readonly [key: `aria-${string}`]: string | number | boolean | undefined };

interface ChatSuggestionItem { /* … */ readonly attributes?: ChatItemAttributes; } // pill <button>
interface ChatToolPermission { /* … */ readonly attributes?: ChatItemAttributes; } // switch root
interface ChatContextItem   { /* … */ readonly attributes?: ChatItemAttributes; } // remove button
```

`attributes` holds strings, numbers and booleans only, so a snapshot stays JSON-serializable and is
still produced by one pure mapper (the rule in `model.ts`). Event handlers are not accepted; the
consumer already gets every interaction through `onSuggestionSelect`, `onPermissionChange`,
`onContextRemove`.

Merge rule, identical for the three parts (one helper, tested once):

- consumer attributes spread first; DS-owned props (`disabled`, `checked`, `name`, `type`,
  `data-testid`, `data-slot`, `aria-label` of the remove button) are applied after and win;
- `className` merges (`cn`);
- `data-analytics-props` and every other `data-*` pass byte-for-byte.

`ChatToolPermission.attributes` lands on the switch's interactive root, the element a click
resolves to; the exact node is confirmed by the analytics test with `captureAnalyticsClicks`
(contract testing rule 4), not assumed.

`meta` stays as it is (never written to the DOM); `attributes` is the DOM channel.

### 2. Hooks

Hooks in `WallyAssistant/hooks/`, the composer context in `WallyAssistant/WallyComposerContext/`,
the merge helper in `WallyAssistant/lib/` (the compound-component layout of
`packages/design-system/docs/adding-components.md`); all exported from the `WallyAssistant` entry.
The parts in `WallyAssistant/parts/` follow the component API: native attributes of their root,
`ref`, `...props` and `TestableProps` with the `data-testid` cascade, and an exported `…Props` type.

**One composer per panel.** `WallyAssistant` runs `useWallyComposer` once and provides the result
through `WallyComposerContext`. Inside the `input` slot (or `footerStart`, `emptyState`) the consumer
reads it with **`useWallyComposerContext()`**, so a custom input, the footer suggestion pills and
the guards share one draft and one `submit`. A fully custom layout without `WallyAssistant` calls
`useWallyComposer` itself and may wrap its tree in `WallyComposerProvider`.

- **`useWallyComposer(options)`** — the composer's state and rules.
  Input: `{ messages, status, approvalPlacement?, value?, onValueChange?, disabled?, onSubmit, onStop?, onSuggestionSelect? }`.
  Output: `{ state: ChatViewState, draft, setDraft, submit(text), selectSuggestion(item), canSend, inputProps, submitProps }`, where
  `inputProps` = the `ChatInput` props (`value`, `onValueChange`, `onSubmit`, `onStop`, `isRunning`, `disabled`) and
  `submitProps` = `{ disabled }` for `ChatInputSubmit` (blocked while an approval is pending and nothing is running).
  It owns today's rules: controlled/uncontrolled draft, trimmed submit, no submit when empty / disabled / running / awaiting approval, draft cleared after an uncontrolled send, default suggestion select = `submit(prompt ?? label)`.
- **`useApprovalDockFocus()`** — today's `dockFocus` ref + effect: returns `{ ref, onFocus, onBlur }` for `ChatFooter`.
- **`useChatLabels(labels?)`** — `{ ...DEFAULT_CHAT_LABELS, ...labels }` (so custom layouts get the same defaults).

`deriveChatState` stays exported; `useWallyComposer` calls it.

### 3. Parts

Exported from the `WallyAssistant` entry; each takes the item(s) and forwards `item.attributes`:

- `WallySuggestions` — `{ items, placement, label, disabled?, onSelect(item) }` → `ChatSuggestions` + one `ChatSuggestion` per item (today's `Pill`).
- `WallyPermissionsMenu` — `{ items, labels, onChange, trigger? }`. `trigger` replaces only the
  default `ChatPermissionsTrigger` (the contract's substitution seam for an auto-rendered default,
  like `DialogClose`); the rows, their allowed/others split, the separator and per-item
  `attributes` stay the DS's. Tagging the trigger therefore means passing
  `trigger={<ChatPermissionsTrigger aria-label=… data-analytics-id=… />}` inside a custom `input`.
- `WallyContextChip` — today's `ContextChip`, remove button forwards `attributes`.
- `WallyCodeHighlighting` — provider for today's lazy Prism adapter (outer `CodeSnippetAdapterProvider` still wins).

`WallyAssistant` is rewritten on top of the hooks and parts; its public props do not change.

### 4. Analytics recipes (Storybook + docs)

One story, "Analytics", showing the full panel tagged:

- suggestions, permissions, context chips — through `attributes` on the data;
- textarea, Send/Stop, permissions trigger — `input` slot composed from `useWallyComposerContext()` + `ChatInput`, `ChatInputTextarea`, `WallyPermissionsMenu trigger=…`, `WallyContextChip`, `ChatInputSubmit` (Send/Stop is one button: the consumer picks the id from `state.running`). The story keeps this composition short: it is the recipe AGL-307 copies;
- copy and thumbs — `renderMessageActions` with `MessageAction`;
- approval options and retry — `renderPart`.

### 5. Contract and gap file

- `docs/metrics/contract.md`, Decision Tree: add a row "Repeated targets generated from data
  items → an `attributes` field on the item, forwarded verbatim to the item's real target".
- `WallyAssistant/ANALYTICS_GAPS.md`: move suggestions, permissions rows, context remove to "covered"
  (item `attributes`); textarea / Send / Stop / permissions trigger to "covered" (`input` +
  `useWallyComposer`); update owner/date.

## Compatibility and release

Additive (new optional fields, new exports, no prop change): `feat(wally-assistant): …`, a minor
release, no migration. agentic-layer pins 4.28.0 while DS main is 5.0.0, so AGL-307 takes it with a
4.x → 5.x bump (the 5.0.0 migrator applies; separate commit in AGL-307).

## Testing

- `WallyAssistant.analytics.test.tsx` (contract testing rules): for each of the three items,
  `data-analytics-id` lands on the real target, `data-analytics-props` verbatim, survives a state
  change (suggestions disabled → enabled; permission toggled; chip list re-rendered), consumer
  `disabled`/`checked`/`data-testid` in `attributes` do not override DS state.
- Composer context: a custom `input` reading `useWallyComposerContext()` shares the draft with the
  footer suggestion pills (a pill sends, the custom textarea clears).
  Permission switch: click resolution via `captureAnalyticsClicks`.
- Hooks: unit tests for `useWallyComposer` covering every guard listed above and controlled vs
  uncontrolled draft; `useApprovalDockFocus` through the existing approval-focus tests.
- Existing `WallyAssistant.test.tsx` and e2e snapshots pass unchanged (behaviour and look unchanged).
- Story "Analytics" doubles as the consumer recipe.

## Calls made after the builder review (not discussed with Ilya)

- `attributes` carries no event handlers (chat data stays serializable; callbacks already exist).
- `WallyPermissionsMenu` gets a `trigger` substitution slot instead of a full `children` override.
- One composer per panel, shared through `WallyComposerContext`; `useWallyComposer` stays exported
  for layouts without `WallyAssistant`.

## Left to the builder

- File layout inside `WallyAssistant/` (one file per hook/part or grouped), names of internal helpers.
- Whether `WallySuggestions` keeps the `suggestion-${index}` test ids (it must, for current tests).
- Exact typing of `ChatItemAttributes` beyond the shape above, as long as `data-*` keys type-check.
