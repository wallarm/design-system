# Recon: distribution (publish-mcp)

Repo: `feat-behaviors` worktree, branch `ispashkov/feat-behaviors`. Paths are repo-relative. Read-only.

## 1. Publishing `@wallarm-org/behaviors`

### Current state
- `packages/behaviors/package.json:3-4`: `version: 0.0.0`, `private: true`. `:6` `license: MIT`.
- Exports `.`, `./react`, `./testing`, each with `development` → `src/*`, `types`, `default` → `dist/*` (`:8-24`).
- `files: ["dist", "THIRD_PARTY_NOTICES.md"]` (`:25-28`). No README, no CHANGELOG, no `.releaserc.mjs`.
  It has no `publishConfig`, `repository`, `prepublishOnly` or `postpublish` either (compare `packages/mcp/package.json:4-12,29-30`).
- Build: `rslib build` (`:30`), `packages/behaviors/rslib.config.ts`: ESM, `bundle: false`, dts, React Compiler,
  and excludes `*.test.*`, `src/tests/**`, `src/contract/**`.
- Runtime deps: `@floating-ui/dom 1.8.0`, an exact pin (`:41`). Peers: `react`/`react-dom ^19.2.3`, both optional (`:65-75`).
- Built dist (measured): 163 JS files, 896 KB raw / **~188 KB gzip total** (all subpaths, no tree-shaking), 2.0 MB on disk with d.ts.
  `dist/testing` is 152 KB. External imports in dist: `react`, `react/jsx-runtime`, **`react/compiler-runtime` (24 files)**, `react-dom`, `@floating-ui/dom`.
  Nothing else, so it is Ark- and Zag-free.
- DS consumes it only as a devDependency (`packages/design-system/package.json:136`). `scripts/check-no-lab.ts:1-28` fails the
  DS build if any dist file contains the string `@wallarm-org/behaviors`.

### Release machinery (how mcp / migrator / gen-ui do it)
- All packages use `packages/configs/publishing/releaserc.mjs:20-112` (`defineConfig`): branches `main`, plus RC on `feature/*|feat/*|fix/*`
  (`:35-47`), conventionalcommits, changelog and git only on main (`:85-99`). Each package adds a thin `.releaserc.mjs` with its own `tagFormat`:
  `packages/mcp/.releaserc.mjs:4` `mcp-v${version}` and `packages/gen-ui/.releaserc.mjs:4` `gen-ui-v${version}`.
- `prepublishOnly: prepare-publish` / `postpublish: restore-package` (`packages/configs/publishing/prepare-publish.ts:38-55`) strip the
  `development` export condition and resolve `workspace:*`. Behaviors needs this because its exports carry `development`.
- `.github/workflows/main.yml` `release` job (`:653-873`) runs DS first (`:788`), then migrator (`:813-839`), mcp (`:841-848`, gated by
  `setup` `check-mcp` `:100-130`), and gen-ui (`:850-873`, gated by "changed since last `gen-ui-v*` tag", `continue-on-error`). The gen-ui
  gate is the right template for behaviors.
- `RELEASE.md:158` and `:182` list the packages. `NPM_TOKEN` must be allowed to create new `@wallarm-org` packages for a first publish.
- **Commit analysis is not path-scoped.** There is no semantic-release-monorepo plugin (root `package.json:53-65`), so every sub-package
  version is computed from *all* repo commits since its last tag. That is why mcp is at 3.6.0 and gen-ui at 1.9.0.

### What must change
| Item | Change |
|---|---|
| `package.json` | Drop `private`. Add `publishConfig {access: public}`, `repository.directory`, `author`, `prepublishOnly`/`postpublish`, `README.md` and `CHANGELOG.md` in `files`. Set `license` to `"MIT AND Apache-2.0"` (SPDX). It is MIT today, but 109 files are Apache-2.0 ports. |
| `.releaserc.mjs` | New file, a copy of gen-ui's with `tagFormat: 'behaviors-v${version}'` and gitAssets `packages/behaviors/{package.json,CHANGELOG.md}`. |
| `main.yml` | `Check behaviors release` and `Release behaviors` steps cloned from gen-ui (`:850-873`), placed before gen-ui and `continue-on-error: true` while it is experimental. |
| Versioning | **Independent** of DS. The kernel's API changes on its own cadence, and "lab may break API" (memory `project_behaviors_lab_breaking_ok`). Do not version in lock-step: DS is 4.18 while behaviors starts at 1.0.0, because semantic-release's first release is always 1.0.0 (`version: 0.0.0` is ignored). |
| Docs | `RELEASE.md:3,158,182` and `CLAUDE.md` pipeline item 10 must name the new package. |
| React peer | `^19.2.3` vs DS `^19.0.0` (`packages/design-system/package.json:213`). Nothing found that needs 19.2 (no `useEffectEvent`; `usePrimitive.ts:46` only *mentions* `<Activity>`). Either lower it to `^19.0.0` or document why. Make the peers non-optional for `./react`: `react/compiler-runtime` is imported unconditionally. |
| `@floating-ui/dom` | Change `1.8.0` to `^1.8.0`, so it dedupes with Ark's floating-ui in consumer apps that use both. |

### Apache-2.0 obligations (UI SDK is Apache-2.0, upstream `packages/core/package.json:21`; no NOTICE file upstream)
- §4(a), a copy of the license: covered. `THIRD_PARTY_NOTICES.md` (279 lines) has the full text and is in `files`.
- §4(b), prominent change notices: source headers `// Ported from UI SDK ... modified.` exist in 109 src files, **but SWC strips them; only
  2 dist files keep the header**. The notices file lists every ported file and says "modified", which is enough for object form. Option:
  emit a `/*! ... */` legal comment or a rslib banner so the attribution survives in dist (cheap, removes the doubt).
- §4(c), retain notices: OK. §4(d), NOTICE: not applicable (upstream has none).
- Risk: the "keep this list current" file list in THIRD_PARTY_NOTICES drifts. Add a test that every file with the header is listed.

### Release risks
1. **Breaking-change cross-talk.** A `feat(behaviors)!:` PR title (a) requires a migrator migration (`pr-title.yml:38`, not path-scoped),
   (b) bumps **DS to a major** (DS commit-analyzer sees every commit), and (c) triggers an mcp major (`main.yml:116-119`).
   Conversely, every DS `feat:` bumps behaviors' minor. Mitigations, cheapest first: scope-based `releaseRules` (`{scope:'behaviors', release:false}`
   in the DS/mcp configs, a scope-only rule in behaviors). Verify that commit-analyzer lets `release:false` override `breaking:true`; I have not
   checked this. Also make `require-migration` skip `(behaviors)` scope titles. The proper fix is a path filter (a `semantic-release-monorepo`-style
   commit filter). Until one exists, keep behaviors breaking changes out of `!` titles and accept that its semver tracks repo-wide commits like mcp's does.
2. The RC channel works only on `feat/*|feature/*|fix/*`. This branch (`ispashkov/feat-behaviors`) gets no RC. Use a `feat/WDS-…` branch for the first dry run.
3. The first publish needs an `NPM_TOKEN` scope grant (`RELEASE.md:182`), or set up Trusted Publishing as `claude-design` does.
4. `./testing` pulls in nothing heavy, but it ships to every consumer. That is fine at 152 KB raw and helps agents (`checkPattern`).

## 2. Our MCP (`packages/mcp`, `packages/mcp-core`)

### What exists
- stdio server (`packages/mcp/src/index.ts:24-343`) with 7 tools: `search_component`, `get_component`, `get_example`, `search_token`,
  `get_token_category`, `list_guidelines`, `get_guideline`. It has 3 resources: `ds://components`, `ds://tokens`, `ds://components/{name}`.
  Server `instructions` = `rules.md` digest (`:46-51`).
- Data comes only from DS build artifacts: `dist/metadata/components.json` and `guidelines.json`, resolved by
  `packages/mcp/src/metadata.ts:13-20` (CLI arg, `import.meta.resolve`, node_modules walk, workspaces, then the bundled snapshot).
- Schemas live in `packages/mcp-core/src/schema.ts` (140 lines). `guidelineKindSchema` = `foundation|pattern|template` (`:49`).
  Guidelines have word budgets of 700/1000 (`scripts/metadata/parse-guidelines.ts:178-181`).
- Metadata generator: `packages/design-system/scripts/metadata/generate.ts:27-31` scans only `src/components/*` (minus `INTERNAL_COMPONENTS`).
  The lab is invisible to it, which is correct.

### How MCP can serve behaviors docs, skill and recipes
Proposal, following the existing resolver pattern so the version always matches what the consumer has installed:
1. **behaviors ships its own agent docs** in the npm package, like UI SDK (`files: ["dist","docs","skills"]`, upstream `packages/core/package.json:114-118`;
   skill = `packages/core/skills/ui-sdk/SKILL.md` 56 lines + 7 references, ~1000 lines). Proposed `packages/behaviors/skills/wallarm-behaviors/SKILL.md`
   (≤80 lines) + `references/{create-component,primitives,agent-bridge,testing,styles}.md`. A build step emits `dist/metadata/behaviors.json`
   (primitives: name, parts, options, slots, data attrs, a11y pattern, example). Zod schema `behaviorsMetadataSchema` goes in mcp-core.
2. **MCP tools** (in `packages/mcp`, with a resolver clone `loadBehaviorsMetadata()` looking for `@wallarm-org/behaviors/dist/metadata/behaviors.json`):
   - `search_primitive(query)` and `get_primitive(name, section?)`: parts, options, keyboard map, example.
   - `get_behaviors_guide(topic?)`: serves the skill and its references (paginate like `get_guideline`).
   - `get_recipe(name)` and a `search_token` extension: the cva recipe source and variants from `@wallarm-org/design-system/recipes`. Simplest: add
     `recipes[]` (name, importPath, variants, slots) to `components.json` via the generator, optional in `designSystemMetadataSchema` for old DS versions.
   - A resource `ds://behaviors`. Add a line to `buildInstructions`: "DS has no component for X? Build it with @wallarm-org/behaviors + recipes; read get_behaviors_guide".
   - Keep it working without behaviors installed: bundle a snapshot like `rslib.config.ts` `output.copy` does for DS metadata.
   Size: about 4 new tool files of ~100 lines each, ~60 lines of schema, ~80 lines of resolver. The `budget.test.ts` per-response limit applies.
3. A styles reference ("how to style a custom component like DS") fits as **a new foundation guideline** `foundations/custom-components.md`
   (≤700 words, enforced) in `packages/design-system/src/guidelines/`. It flows through the existing `list_guidelines`/`get_guideline`, llms.txt,
   and Claude Design docs with zero MCP code.

### Agent bridge: MCP vs WebMCP
- `@wallarm-org/mcp` is a **stdio Node process on the developer machine** (`index.ts:335`). It has no access to a running page's state, so it
  cannot snapshot/act/observe/undo live UI. Putting bridge tools there would need a page↔server relay (WebSocket from a dev-only page script).
  That is new infra plus an auth surface, so not now.
- UI SDK's own answer is in-page: `createAgent` registers tools with `document.modelContext.registerTool` (WebMCP) when available
  (`uisdk packages/core/src/page/agent/agent.ts:1912-1938`, 74 KB file) and otherwise exposes a JS API.
- **Recommendation:** ship the bridge as `@wallarm-org/behaviors/agent` (in-page: `createAgent`, permissions guard, history; WebMCP
  registration opt-in). Repo agents (Claude Code) and consumer agents drive it today through browser tooling, e.g. Playwright MCP / Claude in Chrome
  `evaluate(() => window.__wallarmAgent.snapshot())` (expose it on a dev flag). Our stdio MCP only *documents* it (`get_behaviors_guide('agent-bridge')`).
  Revisit an MCP relay (`wallarm-ds-mcp --bridge`) once a consumer actually needs a headless desktop agent driving a deployed app.
- Risk: WebMCP is pre-standard (browser flag). Keep registration behind feature detection, as UI SDK does, and never require it.

## 3. Overlap with `gen-ui` and `claude-design`
- **gen-ui** (`packages/gen-ui/CLAUDE.md`): a catalog of 17 DS components (`src/components/*.tsx`) rendered from agent specs (A2UI, json-render,
  OpenUI). Actions are allowlisted (`README.md:77`, `src/core/check.ts`). It is generative *output*; the bridge is agent *operation* of an
  existing UI. They are complementary. **No change needed now.** Later: (a) gen-ui surfaces can register their allowlisted actions as bridge
  tools, so one permissions model covers both (reuse gen-ui's allowlist semantics in the bridge guard); (b) a catalog entry may wrap a behaviors-built
  component only once it lives in DS. gen-ui peers `@wallarm-org/design-system >=4.14.0`. It never needs `@wallarm-org/behaviors` directly.
- **claude-design** bundles DS source for Claude Design with a React 18 shim (`src/bundle/react18-shim.ts`, `react18-shim.test.ts`) and a
  React 18 harness job in `main.yml` (`:604-650`). It needs nothing for the bridge. For recipes it gets them for free if recipes are part of DS
  (they are plain cva). **Risk at the swap**: behaviors dist imports `react/compiler-runtime` (24 files) and targets React 19. The shim must cover
  it, so this is a swap-time item, not now. Add the custom-components foundation guideline and it reaches Claude Design through `src/docs/*` automatically.

## 4. Repo-internal agent instructions
These currently push Ark everywhere:
- `.claude/agents/component-architect.md:23,104-124,327,359`: "Always check Ark UI first ... wrap it".
- `.claude/agents/design-system.md:9,19,201`: "Primitives: Ark UI".
- `packages/design-system/docs/adding-components.md:254-264,463`: "Step 5: Use Ark UI".
- `.claude/skills/new-component/SKILL.md` (142 lines) has no primitive guidance; it covers cva, stories and registration only (`:38-133`).
- `.claude/rules/component-development.md` has no primitive rule.

Proposed changes (docs only, about 60 lines total):
1. `.claude/rules/component-development.md`: one hard rule. **Existing DS components stay on Ark until the swap. Do not migrate them piecemeal.
   A *new* interactive component built outside `src/components` (a consumer repo or the lab) uses `@wallarm-org/behaviors` + DS recipes.
   New components *inside* `src/components` stay on Ark until the swap.** The second sentence is the decision the user must confirm.
   Option B: allow behaviors in `src/components` for new components only. That breaks `check:no-lab` (it bans the string in dist) and
   makes behaviors a real DS dependency early.
2. `component-architect.md`: rewrite "Pattern 4: Ark UI Wrapper" into "Primitive source": Ark for `src/components`, behaviors (`definePrimitive`
   + `createParts`) for lab and consumers. Point to `src/lab/API_CONVENTIONS.md` (triads, `(value, details)` callbacks).
3. `design-system.md:19`: name both stacks and say when each applies.
4. `new-component` skill: a Step 0.5 "Which primitive layer?" branch. The behaviors path links to `packages/behaviors/skills/wallarm-behaviors/SKILL.md`
   (the same file that ships to npm, one source of truth).
5. `CLAUDE.md` Agent table / skills: no new skill needed. Consumer agents get the packaged skill; internal agents get the rule plus the link.
   Add `packages/behaviors/CLAUDE.md` (missing today) pointing to THIRD_PARTY_NOTICES upkeep and the port header.

## Concrete proposal list
| # | Change | Files | Size | Risk |
|---|---|---|---|---|
| P1 | Make behaviors publishable | `packages/behaviors/package.json`, new `.releaserc.mjs`, `README.md`, `CHANGELOG.md` | ~40 lines | first publish needs NPM scope grant |
| P2 | CI release step | `.github/workflows/main.yml` (clone of `:850-873`) | ~25 lines | continue-on-error while experimental |
| P3 | Version isolation | `packages/configs/publishing/releaserc.mjs` scope rules + `pr-title.yml` skip for `(behaviors)!` | ~20 lines | **behaviors `!` bumps DS major today**; verify `release:false` vs `breaking` precedence |
| P4 | License hygiene | `license: "MIT AND Apache-2.0"`, rslib legal-comment banner, notices-list test | ~30 lines | low |
| P5 | Peer/deps | React peer `^19.0.0` (or justify 19.2.3), `@floating-ui/dom ^1.8.0` | 2 lines | low |
| P6 | Packaged skill + `behaviors.json` | `packages/behaviors/skills/**`, `scripts/generateMetadata.ts` | ~600 lines docs, ~150 code | docs drift; add a test that every primitive has an entry |
| P7 | MCP tools | `packages/mcp/src/tools/{search-primitive,get-primitive,behaviors-guide,get-recipe}.ts`, `mcp-core` schema | ~500 lines | resolver must tolerate behaviors absent; mcp release fires on any mcp change (fine) |
| P8 | Recipes in metadata | DS `scripts/metadata/generate.ts` + optional `recipes[]` in schema | ~120 lines | new `./recipes` export must be an explicit key (the `./*` wildcard maps to `dist/components/*`, `design-system/package.json:65-71`); keep recipes out of `src/components` or the generator lists them as components |
| P9 | Foundation guideline "custom components" | `packages/design-system/src/guidelines/foundations/custom-components.md` | ≤700 words | reaches MCP, llms.txt, Claude Design for free |
| P10 | Bridge as `@wallarm-org/behaviors/agent`, WebMCP opt-in; no MCP relay now | behaviors | n/a (other recon) | WebMCP pre-standard; feature-detect |
| P11 | Internal agent docs | `component-development.md`, `component-architect.md`, `design-system.md`, `adding-components.md`, `new-component/SKILL.md`, new `packages/behaviors/CLAUDE.md` | ~60 lines | needs user call on "new components in src/components: Ark or behaviors" |
| — | gen-ui / claude-design | none now; swap-time: React 18 shim vs `react/compiler-runtime` | — | swap-time only |
