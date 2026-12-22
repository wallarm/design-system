# Recon: agent docs + skill (UI SDK vs ours)

Paths: `UISDK` = `/private/tmp/claude-501/-Users-ilyapashkov-orca-workspaces-wallarm-design-system-feat-behaviors/06c10e39-68ef-4336-a20a-657e7dcfebd3/scratchpad/uisdk` (220c1a0). `REPO` = `/Users/ilyapashkov/orca/workspaces/wallarm-design-system/feat-behaviors`.

## 1. How UI SDK ships the skill

- **Location.** `UISDK/packages/core/skills/ui-sdk/` = `SKILL.md` (56 lines) + `references/` (7 files, 973 lines): `build-interface.md` 187, `create-component.md` 88, `agent-ready.md` 136, `testing.md` 172, `patterns.md` 246, `styles.md` 66, `web-components.md` 78.
- **Shipped in the tarball.** `packages/core/package.json:114` `"files": ["dist","docs","skills"]`. Adapters ship `["dist","docs"]` only (`packages/react/package.json:101-104`): there is one skill, in core.
- **Two install routes** (`apps/docs/content/docs/agents/skills.mdx`):
  1. `npx skills add vercel-labs/ui --skill ui-sdk` (scans the GitHub repo for SKILL.md).
  2. Fallback, version-matched: `node_modules/@ui-sdk/core/skills/ui-sdk/SKILL.md`.
- **Consumer bootstrap prompt** (`apps/docs/lib/setup-prompts.ts:112-144`): install packages, then "Add a note to AGENTS.md: before using ui-sdk, follow the ui-sdk skill if installed, and read `node_modules/@ui-sdk/<fw>/docs/llms.txt`. To build a new component, search `core.md` by heading and read `rendering.md`" (`:129`), then the `npx skills add` step (`:113`).
- **Repo-internal skills are separate.** `UISDK/.agents/skills/` (write-code, write-docs, unslop, expert-review), `.claude/skills -> ../.agents/skills` symlink. Its README's last line points app-builders to the packaged skill. Contributor skills and consumer skill stay separate.

### SKILL.md structure (the part to copy)

1. One-paragraph "what it is" (`SKILL.md:6-8`).
2. **Read first** (`:10-21`): `docs/llms.txt` index first, then only the pages the task needs; `core.md` is >300 KB, search it by heading; never read `dist/*.js`, `.d.ts` + docs are the API, probe with a throwaway test otherwise; prefer the installed copy over the website.
3. **Pick your path** (`:23-33`): 1 build from our components → `build-interface.md`; 2 build what we don't ship → `create-component.md`; every path ends with 3 `agent-ready.md` and 4 `testing.md`.
4. **Rules for every path** (`:35-48`): import from entries, one root+parts shape, default/controlled triad with `details`, name every control (screen readers and agents both find controls by name), style from `data-slot`/state attrs, contrast, key by id, rare comments, and "don't hand-roll what we ship": a `div role="listbox|menu|dialog…"` next to the package is a bug.
5. **When you're done** (`:50-56`): typecheck (with the `tsc -b` trap), tests always (at least the agent test), mark tests that find a bug as `test.fails`, re-read every comment in the diff, report commands with exit codes and doc gaps.

### References, what each does

- `build-interface.md`: a "person needs to → use component" table (`:8-58`, 50 rows) + composition, state, forms, styles, framework rules, a full example with `data-agent-confirm`.
- `create-component.md`: read core.md/rendering.md/types, probe-don't-read-dist; **spec before code** (APG pattern, focus on open/Tab, selection vs focus, Escape owner, parts that leave, `aria-disabled` vs `disabled`, which api methods are agent actions) (`:23-35`); then primitive rules (options triad, `schema`, `sync`, `createChange`, reasons vocabulary, slots `attrs/press/on/bind`, `agent: { actions }`) (`:37-47`); "use the blocks" list (`:51`); "a new behavior" shape (`:55`); render via `createParts` (`:59`); compose ours via controlled popup or wrapper (`:65-72`).
- `agent-ready.md`: 5-point checklist (names unique, only SDK parts are visible to `snapshot()`, state via change callbacks + `details.source === "agent"` + `cancel()`, the three marks `data-agent-confirm|secret|hidden`, primitive `agent` key table `actions/closed/items/reveals/shown/secret`) (`:9-41`); connect `createAgent` + `agentTools` + `registerTools` WebMCP (`:43-70`); a **mandatory agent test** template (`:72-137`).
- `testing.md`: setup, "which tool for what" (`:52-58`), `checkPattern`, `mount` (+`keys/type/click/hover/drag`, `changes`, `announced`, `settle`), `checkServer`, `checkDirection`, **mutation check** ("break it on purpose", `:113-117`), jsdom stubs (`:119-144`), WebMCP mock, real-browser and contrast checks.
- `patterns.md`: tested snippets the blocks leave to you (grid `move`, derived state, internal selection, typeahead, search box over `createListbox`, focus-recovery fallback, two groups, stepper roles).
- `styles.md`: tokens, icons drawn in `::before`, sizes the default CSS sets, slot naming, state contrast.

## 2. How UI SDK generates and packs the docs

- **Source of truth = the docs site's MDX** (`apps/docs/content/docs/**`; core section 32 MDX, 428 KB; 56 React component pages). Tables (props, state attrs, reasons, CSS vars, core exports) are **derived from TypeScript**: `apps/docs/lib/core-exports.ts` runs `ts.createProgram` on `packages/core/src/index.ts` and reads each export's JSDoc and members (`:1-60`); `reference-rows.ts` (287 lines) does props/state/reasons.
- **Renderer.** `apps/docs/lib/page-markdown.ts` (462 lines) turns one MDX page into Markdown with tables written out as lists; `compact` (llms.txt: no examples, one sentence per prop) and `lean` (packaged pages: later examples lose class lists) modes (`:37-42`). `section-markdown.ts` concatenates a section into one file (`core.md`, `agents.md`).
- **Packer.** `UISDK/scripts/package-docs.mjs` (53 lines) esbuild-bundles `apps/docs/lib/package-docs.ts` and runs it (`pnpm docs:packages`, root `package.json:22`). `package-docs.ts` writes per package (`:166-206`): `README.md` (index, also links the skill, `:115-117`), `core.md`, `agents.md`, `llms.txt`, and for adapters `components/<name>.md`, `hooks|utilities/<name>.md`, `<guide>.md` (rendering, forms, popups…). Links are rewritten to relative package paths (`fileOf`/`linksFrom`, `:43-86`). Core's `llms.txt` is core.md under the name agents look for (`:184-188`). An adapter's `llms.txt` (`llms.ts:115-178`) = framework guides in full + one line per component (`title: description. Import from '<entry>'`, `componentLine` `:68-84`) + utilities in compact form.
- **Not committed.** `.gitignore:24-25` `packages/*/docs/`. Generated in CI (`.github/workflows/ci.yml:109-111`) and at release; `scripts/check-packages.mjs:31-32` asserts every packed package ships `docs/llms.txt`.
- **Docs code is tested.** "Walkthrough" tests extract code blocks from the docs (`.gitignore:20-21`, `tests/docs/*.spec.ts` incl. `core/build-a-component.spec.ts`, `core/agent-key.spec.ts`).

### Testing kit docs (UI SDK)

- `apps/docs/content/docs/core/testing.mdx` (213 lines): Check a Pattern, Mount a Primitive, Typing/Hovering/Announcements, The Server's HTML, Both Directions, Reading Parts, Picking the Platform, Testing in a Framework (jsdom stubs).
- `packages/core/src/testing.ts:9-17` exports `partAttrs`, `partState`, `partPresent`, `setPlatform`, `checkDirection`, `checkPattern` (+`Pattern`), `checkServer`, `mount`. Source in `src/testing/` (13 files: `mount.ts`, `check-server.ts`, `check-direction.ts`, `check-pattern.ts` + `pattern-*.ts`, `input.ts`, `markup.ts`, `schema.ts`…).

## 3. Ours today

- **Package not publishable.** `REPO/packages/behaviors/package.json:4` `"private": true`, version `0.0.0`; `files` = `["dist","THIRD_PARTY_NOTICES.md"]` (`:24-27`); 3 entries only: `.`, `./react`, `./testing` (`:8-23`). No README, no docs, no skill (the only `.md` is `THIRD_PARTY_NOTICES.md`).
- **Testing kit is half of UI SDK's.** `REPO/packages/behaviors/src/testing/index.ts:1-8` exports `accessibleName`, `hasAccessibleName`, `checkPattern`, `Pattern`, `PatternOptions`, `patternProblems`, `STRICTER_THAN_APG`. **Missing: `mount`, `checkDirection`, `checkServer`, `partAttrs/State/Present`, `setPlatform`.** Our primitive tests go through `@testing-library/react` (`rstest.setup.ts`; 33 `*.test.tsx` in primitives).
- **No agent hooks in the kernel.** `PrimitiveConfig` (`src/kernel/definePrimitive.ts:5-15`) has `name/state/sync/controlled/options/api/slots`: no `agent` key, no prop `schema`. `source` in change details is deferred (`packages/design-system/src/lab/API_CONVENTIONS.md:437`). UI SDK's agent-ready checklist depends on both (`details.source === "agent"`, `agent: { actions }`).
- **TSDoc is good enough to generate from.** 63 of 66 behavior/primitive source files open with a `/**` header; about 177 of 356 top-level exports in `behaviors|kernel|primitives/*Primitive|testing|react` have a doc comment right above them. Option/state/api members are documented in the primitives (example `src/primitives/stepper/stepperPrimitive.ts:7-32`).
- **Unstyled usage examples exist, but in the lab.** `packages/design-system/src/lab/primitives/<Name>.stories.tsx` (33 files) are the "how to render this primitive" examples (`lab/README.md:39-41`).
- **Lab knowledge an agent guide needs is already written down.** The `API_CONVENTIONS.md` rules (§1 triad `:40`, §2 `(value, details)` `:63`, §8 parts `:271`, §11 ids/test ids/analytics `:357`, §14 what we didn't take from UI SDK: `asChild`, `positioning`, `data-state` `:428-437`). `lab/README.md:694-705` "Hand-written instead of a behavior" is explicitly labelled "inputs for the v1.5 agent guide".
- **Repo skills and agent are Ark-only.** `.claude/skills/new-component/SKILL.md` (142 lines) scaffolds cva + `data-slot` + stories + export, with no behavior layer. `.claude/agents/design-system.md:9,19,201` and `packages/design-system/docs/adding-components.md:254-264` ("Step 5: Use Ark UI") send agents to Ark.
- **Consumer agents already have a channel: the DS MCP.** `packages/mcp/src/index.ts:45-50` builds server `instructions` from `src/guidelines/rules.md`; tools `search_component`, `get_component`, `get_example`, guidelines, tokens. Data comes from `packages/design-system/scripts/metadata/generate.ts` (ts-morph → `dist/metadata/components.json`, `guidelines.json`, raw `dist/guidelines/**.md`, `:95-130`). This is the model for "generated at build, shipped in dist, read by agents".
- **Discovery plumbing exists.** `.codex/skills -> ../.claude/skills` (symlink), repo is `github.com/wallarm/design-system`, so `npx skills add wallarm/design-system --skill <name>` works once a SKILL.md lives anywhere in the repo.

## 4. Proposals

### 4.1 Skill: `wallarm-ui`

Name it after what consumers do ("build Wallarm UI"), not after a package. The skill covers DS components, behaviors, recipes and the bridge, so `behaviors` would be too narrow and `design-system` collides with the repo agent. It ships in the behaviors package, versioned with the kernel it documents:

```
packages/behaviors/skills/wallarm-ui/
  SKILL.md                      ~70 lines
  references/
    build-from-ds.md            ~80   path 1
    create-component.md         ~160  path 2 (incl. "a new behavior")
    styles.md                   ~80   recipes + tokens
    agent-ready.md              ~110  path 3 (blocked on the bridge)
    testing.md                  ~140  path 4
    patterns.md                 ~150  ported subset of UI SDK patterns.md
```
That comes to about 790 lines, against UI SDK's 1029. We have one framework, so `web-components.md` and the per-framework tables drop out.

**SKILL.md outline**
1. What it is: DS components for what exists; `@wallarm-org/behaviors` (definePrimitive + behaviors + `createParts`) for what doesn't, styled with `@wallarm-org/design-system/recipes` and DS tokens; every control is visible to the agent bridge.
2. Read first:
   - `node_modules/@wallarm-org/behaviors/docs/llms.txt`;
   - for DS components, the DS MCP (`search_component` → `get_component`, guidelines) or `node_modules/@wallarm-org/design-system/dist/guidelines/rules.md`;
   - never `dist/*.js`; probe with a throwaway test.
   - In this repo, read `packages/behaviors/src/**` TSDoc directly.
3. Pick your path: 1 build from DS components; 2 build a new component on behaviors + recipes; then always 3 make it agent-ready, 4 test it.
4. Rules:
   - API conventions: the `value/defaultValue/onValueChange(value, details)` triad, `asChild`, `positioning`, `data-state`, all from API_CONVENTIONS §1/§2/§8/§14.
   - Name every control.
   - `data-testid` cascade (`docs/test-id-pattern.md`).
   - Analytics pass-through (`docs/metrics/contract.md`): consumer agents get a 5-line digest, not the link.
   - No hand-written `role=` where DS or a primitive already ships it.
   - Tokens only, `cn()`, React Compiler rules, no hand memo.
5. When done: typecheck, tests including the agent test, mutation check for new components, report commands, exit codes and doc gaps.

**References, by path**
- `build-from-ds.md`: a "person needs → DS component" table generated from DS metadata (component name + description from `components.json`), pointers to guidelines patterns/templates, composition rules, forms (`Field`), overlays closed by default. Delegates details to the MCP instead of copying props.
- `create-component.md`:
  - The UI SDK spec-before-code checklist, kept verbatim in spirit.
  - Our `definePrimitive` shape (`kernel/definePrimitive.ts`), `createChange`, `slotProps`, and reasons as a named union per callback (API_CONVENTIONS §4).
  - A "which behavior for which job" table, generated from the behavior file headers: `createRovingFocus`, `createSelection`, `createDisclosure`, `pushLayer`, `autoPosition`, `trapFocus`, `createVirtualizer`, `createLoadMore`, `createAsyncOptions`, `createMove`/`createResize`/`createLasso`, `holdToRepeat`, `announce`…
  - Render with `createParts` from `@wallarm-org/behaviors/react`.
  - Compose an existing primitive (controlled popover). Shape of a new `create<Thing>(ctx, options)` behavior.
  - The lab README "hand-written instead of a behavior" table as a "known gaps" box.
- `styles.md`:
  - `@wallarm-org/design-system/recipes` (the cva recipes without Ark), `cn`, token class families (`bg-bg-*`, `text-text-*`, `border-border-*`), and the `data-state` / `data-slot` selectors the recipes key on.
  - Foundations from `dist/guidelines/foundations/*.md` (spacing, focus, layering, radius).
  - Contrast rules from UI SDK `styles.md:82-87`.
- `agent-ready.md`: the checklist and agent test from UI SDK `agent-ready.md`, renamed to our bridge API. Write it in the same PR as the bridge, not before. Today it would document things that don't exist (§3, no `agent` key / `source`).
- `testing.md`:
  - Rstest + `@testing-library/react` setup, with the `rstest.setup.ts` content and the jsdom stubs (lab `testing/stubScrollers.ts`, `findInPage.ts` are candidates).
  - `checkPattern` per APG pattern, accessibleName, `STRICTER_THAN_APG`.
  - The mutation check, the agent test, real browser and contrast via Storybook/Playwright for repo agents.
- `patterns.md`: port the UI SDK snippets that our behaviors support (grid move, derived state, focus-recovery fallback, typeahead, search over listbox, stepper roles), renamed. Drop the rest.

### 4.2 Testing kit gap (prerequisite for the skill's path 4)

Port **`mount` + `checkDirection`** from `UISDK/packages/core/src/testing/{mount,input,markup,check-direction}.ts` into `packages/behaviors/src/testing/` and export them from `index.ts`. That makes "test a primitive without React" possible and gives the skill a framework-free recipe.
- Skipped: `checkServer`. Consumers (core-frontend MF SPA) don't server-render. Add it when SSR appears.
- Skipped: `setPlatform`. Add it if a shortcut-label test needs it.
- Estimate: ~600 to 900 lines with tests. Risk: `mount` reads UI SDK's slot `props` schema (`testing/schema.ts`), which our kernel lacks. The port needs a markup-attribute → part-props rule of its own, or a smaller `mount` that takes props as an object.

### 4.3 Docs generated into the behaviors package

Output `packages/behaviors/docs/` (gitignored, like UISDK `.gitignore:24-25`), built in `prepack` and in CI:

| File | Content | Source |
|---|---|---|
| `llms.txt` (target ≤ 30 KB) | what the kit is, the kernel in brief (define → change → slots → createParts), conventions digest; one line per primitive (`Name: header sentence. Parts: … Import from '@wallarm-org/behaviors/react'`); one line per behavior; testing; links to every page and the skill | hand-written `guides/overview.md` + generated lists |
| `kernel.md` | define a primitive, handle changes, render a primitive, style a component | hand-written `packages/behaviors/guides/*.md` (tracked). Nothing exists yet, so this is real writing, ~400 lines |
| `primitives/<name>.md` (32) | header TSDoc; `Options` / `State` / `Api` members with TSDoc; reason union; slot names; React parts exported by `<Name>.tsx`; one unstyled example | TS compiler on `src/primitives/<name>/*Primitive.ts` + `<Name>.tsx`; example from `design-system/src/lab/primitives/<Name>.stories.tsx` |
| `behaviors/<name>.md` (~45) | header TSDoc, exported functions with signatures, options interfaces | TS compiler on `src/behaviors/*.ts` |
| `testing.md` | the API + recipes | hand-written guide + generated export list |
| `agents.md` | bridge docs | hand-written, lands with the bridge |
| `README.md` | index + link to `../skills/wallarm-ui/SKILL.md` | generated |

**Generator:** one file, `packages/behaviors/scripts/docs.ts` (~300 lines), run with `tsx` (already a devDep). It uses `typescript` (already a devDep): `ts.createProgram` on `src/index.ts` and `src/react/index.ts`, then `checker.getExportsOfModule`, `getDocumentationComment`, `getJSDocTags`, the way `UISDK/apps/docs/lib/core-exports.ts` does. Pages are grouped by source folder (`primitives/<x>`, `behaviors/<x>`), so no per-component entries are needed. It prints a "missing TSDoc" list, like UI SDK's `missing`. With `--check`, that list fails CI for primitive/behavior headers and Options members; non-header exports are reported only, since today about half of them lack a comment.
- Scripts: `"docs": "tsx scripts/docs.ts"`, `"prepack": "pnpm build && pnpm docs"`.
- `package.json`: drop `private`, set `files: ["dist","docs","skills","THIRD_PARTY_NOTICES.md"]`, add `publishConfig.access: public`.
- A packed-tarball assertion that `docs/llms.txt` and `skills/wallarm-ui/SKILL.md` exist. One `tar -tf` line in the release job is enough: skipped a check-packages clone.
- Skipped: walkthrough tests of doc code blocks (UI SDK `tests/docs`). Add them when the hand-written guides grow past the four kernel pages. Until then, keep guide snippets copied from tested lab code.

### 4.4 How each agent finds it

**Repo-internal (Claude Code / Codex in this repo)**
- Symlink `.claude/skills/wallarm-ui -> ../../packages/behaviors/skills/wallarm-ui`. Codex gets it through the existing `.codex/skills` symlink.
- Add a row to the CLAUDE.md skills table.
- In-repo, the skill's "Read first" says: read `packages/behaviors/src/**` TSDoc and `guides/`, or run `pnpm --filter @wallarm-org/behaviors docs` and read `packages/behaviors/docs/llms.txt`.
- At the swap, update `.claude/agents/design-system.md:9,19,201` and `packages/design-system/docs/adding-components.md:254-264` to "behaviors, see the wallarm-ui skill", and give `new-component` a Step 0 branch: "needs behavior DS lacks → wallarm-ui path 2". Until the swap, add one line to `lab/README.md` pointing to the skill.

**Consumer repo (core-frontend, rules-frontend…)**
1. `npx skills add wallarm/design-system --skill wallarm-ui`, or the version-matched `node_modules/@wallarm-org/behaviors/skills/wallarm-ui/SKILL.md`.
2. An AGENTS.md snippet in the behaviors README, copied from UI SDK `setup-prompts.ts:129`: "Before building UI, follow the wallarm-ui skill if installed and read `node_modules/@wallarm-org/behaviors/docs/llms.txt`; for DS components use the `@wallarm-org/mcp` tools."
3. One sentence appended to the DS MCP `instructions` (`packages/mcp/src/index.ts:49`): "For a component the DS lacks, read `node_modules/@wallarm-org/behaviors/docs/llms.txt` and the wallarm-ui skill." Consumers already wire this MCP, so they get the pointer with no setup.
   - Skipped: a `get_behavior` MCP tool. Add it when the docs folder proves too big to grep.

### 4.5 Risks

- **The agent-ready path is blocked.** It needs the bridge, the `agent` key on `PrimitiveConfig` and `details.source`. Ship the skill with paths 1, 2 and 4 first, or hold it until the bridge lands. Don't document an API that doesn't exist yet.
- **Example source lives in the lab.** It moves or dies at the swap, so the generator must fall back to "no example" without failing. At the swap, move the 33 unstyled stories to `packages/behaviors/examples/`.
- **Recipes export doesn't exist yet.** The `styles.md` reference depends on `@wallarm-org/design-system/recipes`. Until then it can only point at tokens and guidelines.
- **Two sources of truth for conventions.** Keep `API_CONVENTIONS.md` authoritative and make the skill's rules a digest with a pointer in-repo. Consumers get the digest only, since the lab is not shipped.
- **Size.** Primitive sources are 1.9 MB. The generated pages must stay API-only (no source dumps). Budget: `llms.txt` ≤ 30 KB, each page ≤ 15 KB, and the generator warns when a page goes over.
- **Overlap with `new-component`.** That skill stays for DS-internal scaffolding, so the two must cross-link and not duplicate the cva/story templates.
