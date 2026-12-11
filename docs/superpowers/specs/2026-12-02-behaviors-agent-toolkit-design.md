# Behaviors agent toolkit — design

Date: 2026-12-02. Branch: `ispashkov/feat-behaviors`. Status: draft for approval.
Recon: `2026-12-02-behaviors-agent-toolkit-recon/` (bridge, docs-skill, recipes, publish-mcp, and `gaps/MATRIX.md`, the full UI SDK comparison with 94 deduplicated rows).

## 1. Intent

The user, in their words:

- "Давай пока не заменять компоненты из DS. Мне хочется что бы слой behavior так же служил вспомогательной возможностью создавать агентом компоненты которых нет, но что бы CSS переиспользовался (точнее подходы как минимум визуальные)."
- "надо что бы и снаружи работало и внутри + надо вот это из ui sdk перенять https://ui-sdk.dev/docs/agents"
- Who operates the UI through the bridge: "да все кто угодно будут управлять".
- "Еще не забудь пройтись по ui-sdk и не упустить всякое разное по типу utilities/tools. Наше решение не должно быть хуже а должно быть лучше."

The target architecture, as the user set it:

1. **Behavior layer.** Focus, keyboard, layers, selection, dates, virtualization.
2. **Headless UI layer**, built on the behaviors.
3. **Finished components**, built on layer 1 or layer 2 plus CSS.
4. **Agent layer.** It lets an AI agent build components DS lacks, using the conventions and the look of the existing components. It also lets agents operate the UI.

Why: product teams and agents keep needing components DS does not have. Today an agent either hand-rolls ARIA and keyboard handling, or copies DS classes that then drift. UI SDK showed that a behaviors kernel, shipped docs, a skill and an agent bridge make agents both faster and correct. Their benchmark: 88% fewer tool calls and 92% fewer tokens than browser tools. We already have most of that kernel.

## 2. Mapping to what exists

| Layer | Package / entry | Exists today | Missing (P0 from MATRIX) |
|---|---|---|---|
| 1 Behaviors | `@wallarm-org/behaviors` (`.`) — `src/kernel`, `src/behaviors`, `src/date`, `src/text`… | about 45 behaviors and the kernel (`definePrimitive`, `createChange`, layers, focus trap, presence, virtualizer, dates) | `details.source` provenance (L1-01/02), a typed option schema (L1-04), layer enumeration and an overlay registry (L1-06), presence settle (L1-07), `writeValue` through the prototype setter (L1-08), a generic controller (L1-03), an accessible name check in the kernel (L1-05), a shortcut registry (L1-09), one listbox engine (L1-18), caret and text-editor adapters (L1-21) |
| 2 Headless UI | `@wallarm-org/behaviors/react` — `createParts` parts per primitive | about 30 primitives (`AccordionRoot`, `MenuItem`, `CalendarGrid`…) | public `usePart`/`useNearest` (L2-01), data-driven lists (L2-02), combobox (L2-03), token input (L2-04), trigger menu (L2-05), awaitable confirm (L2-06) |
| 3 Finished components | `@wallarm-org/design-system` (on Ark today), lab twins on layer 2 (not shipped) | 68 Ark-free `classes.ts` files; 22 of them already imported by the lab | `@wallarm-org/design-system/recipes` (K-recipes), a generated per-part `data-*`/CSS-variable reference (L3-01) |
| 4 Agent layer | new: `@wallarm-org/behaviors/agent`, a skill, docs shipped in the package, MCP tools | none | the bridge (K-bridge), docs and skill (K-docs, X-16), publishing (K-pub, X-03), `check:component` (L4-01), agent provenance (L4-02) |

## 3. Goals

- **G1. An agent can build a missing component that looks and behaves like DS**, in this repo and in any consumer repo. The ingredients are layer 1 or 2, DS recipes and tokens, the shipped docs and the `wallarm-ui` skill. A single `check:component` command then verifies the result.
- **G2. Anyone can operate the UI**: an in-product assistant, a browser agent through WebMCP, or a test agent. They use `createAgent()` with `snapshot`, `act` and `query`, plus permissions (`allow`, `source: 'agent'`, cancel), observed changes, history with undo and stage/preview, and WebMCP registration. It works on every component built on behaviors. DS components join at the later swap without consumer changes.
- **G3. Visual reuse through recipes.** DS visual recipes are published as `@wallarm-org/design-system/recipes`. DS components, lab twins and agent-built components all import them; nothing copies them.
- **G4. At least as good as UI SDK for agents, and better where it matters to Wallarm.** That means every P0 row of `gaps/MATRIX.md`, plus the selected P1 rows in §7, while keeping and extending the places where we already lead (MATRIX "Where we are already better").
- **G5. New DS components are built on layers 1–2**, not on Ark. Existing DS components stay on Ark until the swap.

## 4. Non-goals

- The DS→lab swap and removing Ark, Zag, react-aria and `@internationalized/date`. These are on hold by the user's decision. Recon on the swap blockers (MATRIX L3-05) is recorded but not done here.
- Multi-framework adapters (Vue, Svelte, Solid, Web Components). We have one framework.
- Hosting the live bridge in the stdio MCP server. MCP cannot see a page, so it documents the bridge and the toolkit only.
- The skipped list in MATRIX ("Skipped on purpose"): carousel, color picker, menubar, rating, an own positioning engine, a `render` prop, and so on.

## 5. Anti-goals (failure even if it works)

- Any change to the look or behavior of an existing DS component. Recipe moves are pure moves, checked by screenshots and `lookParity`.
- A second, parallel styling system: a `web.css`-style sheet, or class strings duplicated outside recipes.
- A bridge that drives the DOM (clicks, synthetic events) instead of the component's own API. Agent changes must go through the same `onValueChange(value, details)` path, with `details.source === 'agent'` and cancel working.
- Agent text reaching the model as instructions. Page text in tool results is data, and the tool descriptions say so.
- Rewriting UI SDK's `agent.ts` instead of porting it. A rewrite would lose its 104 tests as the oracle.
- Layer violations. Layer 1 must never import layer 2; nothing in `behaviors` may import DS or the lab.

## 6. Approaches considered

**Bridge timing.** The user chose to build the bridge now on behaviors.

- (a) Bridge now; DS joins at the swap. **Chosen.**
- (b) Swap first, then the bridge. Rejected: it contradicts the hold on the swap.
- (c) Temporary adapters that register Ark components with the bridge. Rejected: throwaway code that would diverge from the lab twins.

**Visual reuse.** The user chose (a).

- (a) Publish Ark-free DS recipes, plus a styles reference. **Chosen.**
- (b) A `web.css`-like sheet keyed on `data-slot`. Rejected: it is a second styling system, and it cannot know the parts of a new component.
- (c) Documentation only. Rejected: agents would retype classes, and those copies drift.

**Where new DS components live.** This follows from the user's four layers.

- (a) New DS components are built on behaviors, so behaviors becomes a DS runtime dependency. **Chosen.**
- (b) New DS components stay on Ark until the swap. Rejected: every new component would add to the swap backlog and stay invisible to the bridge.

## 7. Decided design

### 7.1 Packaging (K-pub, X-03)

- `@wallarm-org/behaviors` drops `private` and is published to npm.
  - Entries: `.` (layer 1), `./react` (layer 2), `./agent` (the bridge plus `agentTools` and WebMCP), `./testing`.
  - `files` adds `docs/` and `skills/`.
  - React peer `^19.0.0`, aligned with DS. `@floating-ui/dom` becomes `^1.8.0`, so it dedupes with Ark's copy.
  - License `MIT AND Apache-2.0`. The build emits legal-comment banners, and a test keeps THIRD_PARTY_NOTICES in sync with the port headers.
- Release:
  - Behaviors gets its own semantic-release config with `behaviors-v*` tags, cloned from gen-ui. It is versioned independently of DS.
  - The first version is 1.0.0. The current lab and kernel APIs count as the starting stable surface, stable exports are marked `@stable`, and the rest `@experimental`.
  - Commit analysis in this repo is not split by path. So `releaseRules` keyed on scope stop `feat(behaviors)` from bumping DS or MCP, and `require-migration` skips `behaviors`-only breaks. Those get a behaviors CHANGELOG entry instead.
  - Builder's call: verify that `release:false` overrides `breaking:true` before relying on it.
- Gate before the first publish: a packed-consumer typecheck. It packs the tarball, builds a strict scratch app, checks both `bundler` and `node16` resolution, and covers every `exports` key (X-03).
- `check:no-lab` narrows to "no `dist/lab`, and no import of lab code". DS adds `@wallarm-org/behaviors` to `dependencies`.

### 7.2 Layers 1–2: the agent-ready kernel (phase 1–2)

- **Provenance.** `details.source` is `mouse | touch | pen | keyboard | virtual | programmatic | agent`, using UI SDK's union.
  - It comes from a modality tracker (L1-02), plus `withSource` and `createCommit`.
  - Reason unions do not change: an agent's API call reports `reason: 'imperative'` (or the action's own reason) with `source: 'agent'`.
  - `API_CONVENTIONS.md` §2, §4 and §14 are updated, and the 7 lab wrappers that rebuild details pass `source` on.
- **`definePrimitive` grows two things.**
  - A typed option schema (L1-04): value, callback, action and id kinds, `commits`, and slot prop inheritance.
  - An explicit `agent` surface: `actions: Record<name, (api, ...args) => unknown>` adapters and a `read` projection.
  - We use explicit adapters instead of UI SDK's verb guessing because our APIs are nested and positional (bridge.md D1–D3).
  - The schema also generates the MCP prop tables.
- **Watchers hook** in the kernel (`add`/`change`/`commit`) at the `createChange` choke point. Three commit paths and the menu checkbox items bypass it today, and they are routed through it.
- **Accessible name moves into the kernel.** A DEV check fails tests when a control has no name (L1-05).
- **Layer enumeration** and a realm-global overlay registry under `Symbol.for('wallarm.overlays@1')`, so it survives Module Federation version groups (L1-06).
- **Presence** settles through `getAnimations()` with a timeout. It adds `onOpenChangeComplete` and a `settled()` promise (L1-07).
- **`writeValue`** goes through the prototype setter (L1-08).
- **Generic `createController`** with `open()` returning a Promise (L1-03).
- **Shortcut registry** scoped by layers, with `list()` and DEV duplicate errors (L1-09).
- **Headless additions:**
  - public `usePart`/`useNearest` (L2-01);
  - data-driven `items` (L2-02);
  - awaitable `confirm()` with `requiresHuman` (L2-06);
  - a thin `nativeField` primitive, so plain inputs join the bridge (bridge.md D8).
- **Input family (phase 3):**
  - one index-based listbox engine under Listbox, Select, Menu and Command (L1-18);
  - combobox with an autocomplete mode (L2-03);
  - caret and undoable text adapters (L1-21);
  - a typed token input, the base for FilterInput (L2-04);
  - a trigger menu for `/` and `@` (L2-05).

### 7.3 Layer 3: recipes (K-recipes, L3-01)

- `src/recipes/index.ts` is a re-export barrel with an explicit `./recipes` export key. The class strings stay in their current files, so the theme's `@source "../components"` keeps generating them and consumers need no CSS change.
- **Public names describe the visual role**: `…Recipe` for cva functions and `…Classes` for static strings. Variant keys stay unchanged.
- **Recipes that live inside Ark files are moved out first:** Field, the ScrollArea scrollbar, Tabs, Toast, the Dialog/Drawer backdrop, Tour and FilterCascade.
  - Each move is a pure move.
  - The lab then imports them instead of copying, and the "copied from DS" rows in the lab README are deleted.
- **What gets promoted first:**
  - the surface;
  - the menu panel, row, indicator and group label;
  - button and button-base;
  - input, input-group and textarea;
  - field;
  - tooltip;
  - dialog/drawer panel and backdrop;
  - scrollbar;
  - separator, kbd, skeleton, tag, badge and card;
  - the tabs trigger, the segmented control and the tree row;
  - `focusRingClasses`.
- **A test** checks that no Ark is reachable from `./recipes` and snapshots the export names. Renaming or removing an export is breaking and needs a migration. Changing a class string is a look change, not a break.
- **Generated part reference (L3-01).** Each slot's `data-*` states and CSS variables are dumped from `slotAttrs` into metadata and served by MCP `get_component`. A drift test fails when the emitted attributes diverge from it.
- **The styles reference** is the guideline `src/guidelines/foundations/custom-components.md`, inside the existing 700-word budget, so it ships through `guidelines.json`, MCP, llms.txt and Claude Design.
  - It covers the setup and its gotchas: library packages need their own `@source`, and Module Federation remotes take their classes from the host's stylesheet.
  - It also covers recipes by role, sizes (24/28/32/36), the state-attribute contract and the contrast rules adapted from UI SDK.

### 7.4 Layer 4: agent layer

- **Bridge (K-bridge).** A port, not a rewrite, of UI SDK `page/agent.ts`, `observe/registry`, `marks`, `observe`, `history`, `guard` and `stage`, about 3k lines.
  - `overlays.ts` and `shortcuts.ts` are not ported as part of the bridge, because L1-06 and L1-09 cover them.
  - The port keeps UI SDK's tool names and schemas (`snapshot`, `act`, `query`) and `agentTools`.
  - WebMCP registration is opt-in and feature-detected.
  - Parts register through a stable ref in `createParts` `usePart`, hooked on connect and disconnect.
  - Test ids act as a fallback element ref after role and name (L4-07). That is an improvement over UI SDK.
- **Agent provenance end to end (L4-02).** `source: 'agent'` reaches change callbacks, controllers and history, and every agent step emits `wds:agent-action` for analytics (§9a). Agent actions are announced politely, and popups an agent opens do not steal the human's focus.
- **Human-only gates (L4-03, P1, taken):**
  - `requiresHuman` confirms;
  - hold-to-confirm;
  - password values redacted from snapshots;
  - refusal of an agent-initiated dismiss when the app asks for it.
- **Docs and skill (K-docs, X-16).**
  - A generator, `packages/behaviors/scripts/docs.ts`, writes `docs/llms.txt` (under 30 KB), a page per primitive and per behavior, and a README. Hand-written `guides/` cover define, compose and build-a-component, ending in checkPattern plus test ids and metrics, and also platform, storage, text, number, testing, forms and controllers.
  - The generator's `--check` flag fails CI on missing header TSDoc.
  - The skill `wallarm-ui` lives in `packages/behaviors/skills/wallarm-ui/`. Its references: `build-from-ds.md` (through the DS MCP), `create-component.md` (layers 1–2 plus recipes), `styles.md`, `agent-ready.md`, `testing.md` and `patterns.md`.
  - It has a `skills.sh.json` manifest (L4-06), and the skill wires `@wallarm-org/mcp` in one step.
- **Discovery:**
  - In this repo: a `.claude/skills/wallarm-ui` symlink (Codex picks it up through `.codex/skills`), a row in the CLAUDE.md skills table, and `packages/behaviors/CLAUDE.md`.
  - Repo rule changes: `component-development.md` says new components are built on behaviors plus recipes, and the `new-component` skill, `component-architect.md`, `design-system.md` and `adding-components.md` stop pointing new work at Ark.
  - In consumer repos: `npx skills add`, the copy in `node_modules`, an AGENTS.md snippet, and one sentence in the DS MCP instructions.
- **MCP tools:** `search_primitive`, `get_primitive`, `get_behaviors_guide` and `get_recipe`, fed from `behaviors/dist/metadata/behaviors.json`.
- **`check:component <path>` (L4-01).** One command an agent runs on its own component. It runs checkPattern, checkServer, checkDirection, axe, `compiler:audit`, the conventions scan, and the test-id and metrics checks, and returns one report. It is also exposed as an MCP tool. UI SDK has nothing like it.

### 7.5 Guardrails (phase 0, cross-cutting)

- **X-01:** a layer import gate built on the `arkReach` walker. It fixes today's violation, where `behaviors/resize.ts` imports `primitives/slider/sliderValues`.
- **X-08 (stability part):** the conventions scan learns about `@stable` and `@experimental`.
- **L1-16:** a single `isComposing` helper that also handles the Safari keyCode-229 case.
- **X-03** lands before the first publish.
- **Testing kit (X-04 → X-05 → X-02):**
  - a framework-free `mount` and input kit with trusted marking and an `agent` source, which doubles as the bridge's test double;
  - table-driven `checkServer` and `checkDirection` over every primitive;
  - a coverage matrix with shrink-only exemptions.

### 7.6 Selected P1 "better than UI SDK" items

These are in scope because they serve G2 or G4 directly:

- L1-10 DEV checks with stable `WDS-B0xx` codes;
- L1-11 `runAction` for async actions;
- L1-13 dismiss attempt;
- L1-14 a final-focus fallback chain, where `opener: 'agent'` never moves the human's focus;
- L1-31 a preview session ("agent proposes, human commits"), with L4-08;
- L1-33 Wallarm input kinds (`ip`, `cidr`, `domain`, `regex`, `header`, `api-token`);
- L1-34 stick-to-bottom for Chat;
- L3-04 lab recipe compositions that double as MCP `get_example`;
- L3-06 DS e2e scenarios rerun on lab stories;
- L4-04 agent discovery through MCP;
- L4-05 gen-ui guarded validation reused for components agents build;
- X-06 real-browser axe and ARIA-snapshot parity;
- X-10 size budgets per entry;
- X-11 leak checks.

The remaining P1 and P2 rows stay in the MATRIX backlog.

## 8. Phases

Each phase gets its own spec and plan, executed with the workflow already used for lab steps 9–13: recon, spec, plan, critics, subagent-driven development, then a final review with three-vote verification.

| Phase | Content | Exit |
|---|---|---|
| 0 Guardrails | X-01, X-08 stability, L1-05, L1-16, X-03 | gates green; one known violation fixed |
| 1 Agent kernel + bridge | L1-02 → L1-01 → L1-04 → L1-06 → L1-07 → L1-08 → L1-03 → L1-10, watchers, `nativeField`, the K-bridge port with history, stage and WebMCP, L4-02, L4-03 | UI SDK bridge tests ported and passing; the Storybook agent playground works |
| 2 Agent-ready headless, recipes, docs, skill, publishable package | L2-01, L2-02, L1-09 + L2-07, L2-06, K-recipes + L3-01 + the styles guideline, X-04 → X-05 → X-02, L4-01, K-docs + X-16 + L4-06, MCP tools, repo rule changes, K-pub | an agent in a scratch consumer app builds a component from the skill alone and passes `check:component`; behaviors packs and passes the packed-consumer typecheck (no publish) |
| 3 Input family | L1-18 → L2-03 → L1-21 → L2-04 + L2-05; L1-19, L1-20, L1-34 | combobox, token input and trigger menu primitives, with lab twins where DS has a counterpart |
| 4 Better-than items | the §7.6 list not done earlier | — |

Phases run in this order. Nothing is pushed or released without the user's go-ahead. The first push of a publishable behaviors also needs a Jira key and `/vestige-audit`.

## 9. Constraints

- Every existing constraint of this branch carries over:
  - DS components are untouched, except for recipe moves;
  - no new runtime dependency in behaviors;
  - UI SDK port headers and THIRD_PARTY_NOTICES;
  - React Compiler rules;
  - tests use data-testid, never data-slot;
  - story rules;
  - commit types `refactor|test|docs|build|chore`;
  - never run the repo e2e suites locally.
- `API_CONVENTIONS.md` stays binding. Its changes for `source` and the `agent` surface are made as part of phase 1.
- Lab twins keep 1:1 parity with DS. The bridge must not change any lab behavior a human can observe.

## 9a. Calls made after the builder check (author's calls, correct if wrong)

- **No publishing in this project** (user, 2026-12-02: "а можно пока без публикации? потом ее оформлю").
  - Behaviors is made *publishable* but is not published:
    - drop `private` only in the publish step;
    - add the exports, `files`, license and THIRD_PARTY_NOTICES banners;
    - add the packed-consumer typecheck (X-03), docs and skill packing, and a dry-run `npm pack` check.
  - The semantic-release config, the scope `releaseRules`, the `require-migration` scope skip and npm auth wait for the user's publishing step. Each is listed in a "Publish checklist" section of the behaviors README.
  - Until then, "outside" use means a consumer links the workspace package or a packed tarball. The skill and docs are written for the installed-from-npm case, so they need no change at publish.
  - DS keeps behaviors as a devDependency. A shipped DS component cannot import an unpublished package, so the G5 rule change says: "new DS components are built on behaviors once it is published". The plumbing (Claude Design shim, MF sharing note, release order) is still prepared.
  - All work stays on local branches; landing on `main` is decided by the user later.
- **G5 scope.** This project changes the rules, skills and plumbing so the next new DS component is built on behaviors. It does not convert an existing component, and it does not invent a new one. Phase 2 still does the plumbing such a component needs:
  - behaviors in DS `dependencies`;
  - the Claude Design React 18 shim handling `react/compiler-runtime`;
  - a note on sharing behaviors across core-frontend Module Federation version groups;
  - a release-order rule: behaviors must be on npm before any DS release that imports it.

  When a behaviors-based DS component ships, the bridge sees it. That is intended and does not conflict with §6.
- **`check:component` has two tiers.**
  - Tier 1 ships in `@wallarm-org/behaviors/testing` as `checkComponent(render, spec)`. It runs inside the consumer's own test runner and covers checkPattern, checkServer, checkDirection, the name check, the test-id cascade and the conventions rules that apply to components outside DS. It adds no new dependency.
  - Tier 2 is a repo script, `pnpm check:component <path>`. It runs tier 1, `compiler:audit`, biome, and axe when Playwright is available, and returns one report.
  - The MCP tool returns the checklist and the exact command for the caller's repo. It never spawns runners or browsers.
  - Real-browser axe (X-06) is optional in tier 2 until phase 4.
- **L3-01 covers behaviors primitives only** (`get_primitive`, built from `behaviors.json`). DS Ark components get their part reference at the swap.
- **The UI SDK oracle clone** moves from the session scratchpad to a durable checkout pinned at 64223f12 (220c1a0 in its history), see R284. The location is the builder's call.

- **Analytics tells user actions from agent actions** (user, 2026-12-02: "аналитика должна отделять действия юзера от агента").
  - Human actions are unchanged: document-level click capture on `data-analytics-*`.
  - Each agent `act` step dispatches a bubbling, composed `CustomEvent('wds:agent-action')` from the acted-on component's element. Because it comes from that element, a listener resolves the same `data-analytics-id` / `data-analytics-props` it already uses for clicks.
  - `detail` is `{ source: 'agent', component, action, reason, ok, canceled }`. Args and values are left out, so redacted fields never leak.
  - A human click never fires this event, and an agent never produces a click, so the two streams cannot mix.
  - `details.source === 'agent'` in change callbacks stays the second, per-component signal.
  - `docs/metrics/contract.md` and `.claude/rules/metrics.md` get the new event in phase 1. It is an emitted DOM event, not an analytics-named prop, so the "no analytics props" rule holds.
  - Tests cover:
    - one event per step;
    - none for human input;
    - `data-analytics-*` resolvable from `event.target`;
    - a canceled step reports `canceled: true`.

## 10. Left to the builder

- Exact file splits and names inside the bridge port.
- The precise list of `agent` actions per primitive, to be settled following bridge.md.
- How the docs generator renders pages.
- The guideline's wording within its budget.
- The tool list for `check:component` beyond the ones named, and its report format.
- Which recipes come after the first batch.
- Per-phase task breakdown, done in each phase's own plan.
