# @wallarm-org/behaviors

The Ark-free behaviors engine behind the Wallarm Design System: framework-free state machines, keyboard and focus behaviors, collections, dates and layers (layer 1), React parts built on them (layer 2), and a testing kit that checks a widget against its WAI-ARIA pattern. The design-system lab builds its component twins on it.

## Entries

- `.`: layer 1, framework-free (no React).
- `./react`: layer 2, React parts on layer 1.
- `./testing`: the testing kit (pattern checks, name warnings, leak checks).
- `./agent`: the agent bridge (see below).
- `./layer.css`: import it first in the app's global stylesheet (`@import '@wallarm-org/behaviors/layer.css';`). It declares the `wds-behaviors` cascade layer before every other layer, so any app style wins over the rules behaviors adds at runtime, and server-rendered markup has those rules before it hydrates.

Server rendering, hydration and right-to-left text: [`guides/ssr-and-rtl.md`](./guides/ssr-and-rtl.md).

Only `.css` files have import side effects (`"sideEffects": ["*.css"]`); `src/tests/sideEffects.test.ts` keeps every module's top level to declarations, imports and exports, `displayName` writes and idempotent realm installs, so a bundler may drop a module nothing imports from.

Layer rule: a source imports only its own layer or a lower one, type-only imports included. Inside `src` the ranks are `kernel` (0), then `behaviors`, `collections`, `text`, `date` and `image` (1), then `primitives`, `testing` and the root entry (2), then `react` (3). Only `react` imports React, and nothing here imports the design system or the lab. `src/layers.test.ts` enforces it.

`size-budget.json` holds the gzipped size of every entry and of each component's parts, React and Floating UI left out; `pnpm --filter @wallarm-org/behaviors size` fails when one grows past it.

## Agent bridge

`@wallarm-org/behaviors/agent` lets an AI agent read and drive the page: `createAgent()` returns `snapshot`, `act` and `query`, `agentTools` and `registerTools` expose them as tools (WebMCP included), `observe` hears every change with its source, and `createHistory(agent)` records changes so `undoSource('agent')` reverts only what the agent did. Every component built on a behaviors primitive joins it on its own, through a realm-global registry, so two copies of the package on one page share it; marks such as `data-agent-confirm`, `data-agent-human`, `data-agent-hidden` and `data-agent-secret` gate or hide parts of the page. DS Ark components are invisible until the swap: only the lab twins (and anything else on behaviors) are listed.

### Benchmark an agent on a DS screen

UI SDK's `benchmarks/agent` gives a live model one task on a settings screen and counts its tool calls, text read, tokens and cost. It needs the Claude Code CLI signed in, and it spends money.

1. Write the settings screen as a lab story, with the labels and values of the harness's `src/settings.ts`. It creates the agent before it renders, and sets `window.__agent` to it and `window.__agentTools` to `agentTools`. Once it rendered it sets `document.body.dataset.mounted = ''`, and Save pushes the settings onto `window.__saved`.
2. Clone [vercel-labs/ui](https://github.com/vercel-labs/ui), check out `64223f12` and run `pnpm install` and `pnpm exec playwright install chromium`.
3. In `benchmarks/agent/harness/browser.mjs`, make `page.goto` open the story when `screen` is `wallarm`: `http://localhost:6007/iframe.html?viewMode=story&id=<story id>`.
4. In `harness/bench.mjs`, add two rows to `frameworks.react`: `{ screen: 'wallarm', tools: 'browser', library: 'Wallarm' }` and the same with `tools: 'agent'`.
5. With `pnpm --filter @wallarm-org/design-system storybook:lab` running here, run `pnpm --filter agent-benchmark bench --runs 3` there.

## Agent setup in a consumer repo

The package ships its docs (`docs/llms.txt` first: the index; open the topic part you need; `docs/llms-full.txt` is every page in one file) and the `wallarm-ui` skill, which builds a component the design system lacks on these primitives and the DS recipes, makes it agent-ready and checks it.

1. Install the skill: `npx skills@latest add wallarm/design-system --skill wallarm-ui`. Or point the agent at the copy matching the installed version, `node_modules/@wallarm-org/behaviors/skills/wallarm-ui/SKILL.md`.
2. Wire the DS MCP in `.mcp.json` under the key `@wallarm-org/mcp` (`npx -y @wallarm-org/mcp`), for the design system's components, guidelines and tokens, what each component's tests guarantee, and token contrast.
3. Add this to the repo's `AGENTS.md` (or `CLAUDE.md`):

```md
## UI

Before building UI, follow the wallarm-ui skill if it's installed, and read
`node_modules/@wallarm-org/behaviors/docs/llms.txt` (the index; open the topic part you need). For design-system components,
use the `@wallarm-org/mcp` tools. Build a component the design system lacks on
`@wallarm-org/behaviors` and style it with `@wallarm-org/design-system/recipes`.
```

In this repo the skill is linked at `.claude/skills/wallarm-ui` (`/wallarm-ui`).

## Module Federation

core-frontend shares the design system across its Module Federation containers by version group (`sharedDesignSystem`). Once DS depends on behaviors, behaviors joins the same `sharedDesignSystem` version group as DS, so each group loads one copy. When two groups put two copies on one page, the realm records (`Symbol.for('wds.*@1')`: the agent registry, the layer stack, the shortcuts registry) keep them consistent: both copies read and write the same records, so a modal from one copy pauses the other copy's page shortcuts and the agent sees both. A record's shape changes only with a new key.

## Release order

Behaviors is on npm before any DS release that imports it; then DS moves it from `devDependencies` to `dependencies`. Until then `pnpm check:no-lab` fails a DS build whose `dist` imports behaviors. New DS components follow the rule in the design-system repo's `.claude/rules/component-development.md`; anything built outside DS follows the [`wallarm-ui` skill](./skills/wallarm-ui/SKILL.md).

License: MIT AND Apache-2.0. See [`LICENSE`](./LICENSE) and [`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md) for the code ported from UI SDK.

## Publish checklist

The package is `"private": true` and publishes nothing yet. Before the first release:

- [ ] Get the user's go-ahead, a Jira key in the branch and title, and run `/vestige-audit`.
- [ ] Drop `"private": true`. Add `publishConfig` `{ "access": "public", "registry": "https://registry.npmjs.org/" }` and `repository.directory`.
- [ ] Deploy the primitive Storybook (`stories/`, `build-storybook`; its `assetPrefix` is `/design-system/behaviors/`) in `deploy-site.yml` beside the DS one, and link it from the docs site.
- [ ] Add a semantic-release config with `behaviors-v*` tags, cloned from `packages/gen-ui`. The first version is `1.0.0`.
- [ ] Add scope `releaseRules` so that `feat(behaviors)` bumps neither DS nor MCP. Verify that `release: false` overrides `breaking: true`.
- [ ] Set `@wallarm-org/mcp`'s `license` to `MIT AND Apache-2.0`: dropping `"private"` makes its build bundle the behaviors snapshot, skill and notices (`packages/mcp/rslib.config.ts`).
- [ ] Make `require-migration` skip behaviors-only breaks, which get a behaviors CHANGELOG entry instead. Tie `@stable` removals to that entry.
- [ ] Set up npm Trusted Publishing (OIDC) for `@wallarm-org/behaviors`.
- [x] Wire `pnpm --filter @wallarm-org/behaviors check:packed` into CI before release (`quality` → `test:harness` in `main.yml`).
- [x] Audit import side effects, then decide on `"sideEffects"`: `["*.css"]`, kept honest by `src/tests/sideEffects.test.ts`.
- [ ] Release order: behaviors is on npm before any DS release that imports it. Then move behaviors from DS `devDependencies` to `dependencies`.
