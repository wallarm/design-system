# @wallarm-org/behaviors

The Ark-free behaviors engine: primitives, behaviors, React parts, the testing kit and the agent bridge. The design-system lab builds its twins on it. Entries and the bridge are described in [README.md](./README.md).

## Layer rule

A source imports only its own layer or a lower one, type-only imports included: `kernel` (0); `behaviors`, `collections`, `text`, `date`, `geometry`, `image` (1); `primitives`, `testing`, `agent` and the root entry (2); `react` (3). Only `react` imports React. Nothing here imports the design system or the lab, and no Ark or Zag. `src/layers.test.ts` enforces it. No new runtime dependency: `@floating-ui/dom` is the only one.

Development checks are imported from `#dev` (`package.json` `imports`): the `development` condition resolves `src/kernel/dev.ts`, every other build `devStub.ts`, which has the same export names and does nothing. Runtime code never imports `kernel/dev` by path (the layer gate flags it); a helper production needs too, like `closest`, lives in its own kernel file. `check:packed` fails when a production bundle contains `__WDS__`, `wds.devtools.history@1` or `console.warn`.

## Layout

`src/<layer>/` is one layer of the rule above. `kernel`, `collections`, `text`, `date`, `geometry`, `image`, `testing` and `agent` are flat. `behaviors/<slug>/` is a group of `src/tests/docs/groups.ts` (below). `primitives/<name>/` matches `react/parts/<name>/`; `primitives/overlay/` holds what the popup primitives share. A test sits next to its source. Doc pages are keyed by basename, so a source's basename is unique across `src` (`render.test.ts`).

## Ports from UI SDK

- A ported file starts with `// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.` on line 1 (older ports name `220c1a0`). Markdown wraps it as `<!-- // Ported from … -->`, CSS as `/* Ported from … */`; a `SKILL.md` puts it on the line after its front matter.
- Every port has a line in [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md), marked ``(at `64223f12`)`` for a port or re-sync at that commit, or ``(at `c0159a7b`)`` / ``(at `c6507be6`)`` (with that header) for the later re-syncs. A fix cherry-picked into a `220c1a0` port appends `; fixes from 64223f12: <shas>` and keeps its header.
- Port, don't rewrite, so the upstream tests come along as the oracle. `noticesProblems` in `src/conventions.test.ts` checks headers and NOTICES agree under `src`, `guides` and `skills`.

## Docs

- `guides/*.md` are hand-written (tracked). Their `ts`/`tsx` blocks compile in `src/tests/docs/snippets.test.ts`; a block whose first line is `// not checked` is skipped, and a `title="x.ts"` block is a file later blocks import.
- `scripts/docs.ts` (run by `build`) generates `docs/` (gitignored): `llms.txt` (the index; a topic part per line in `docs/llms/`), `llms-full.txt` (every page in one file, no budget; `docs:check` prints its size), `README.md`, a page per primitive and behavior, the guides copied as they are, and `dist/metadata/behaviors.json`. The model is `src/tests/docs/model.ts`. `pnpm docs:check` fails on missing TSDoc or a page over budget (the `llms.txt` index 6 000 bytes, a part or a page 15 000). The behaviors in each part are listed in `src/tests/docs/groups.ts`: a new behavior page goes in one group there, and its source (with its tests) in `src/behaviors/<slug>/`, the folder of that group; `render.test.ts` checks both.
- The primitive pages are this package's Storybook: `stories/<Name>.stories.tsx` and `<Name>.mdx` (`Behaviors/Primitives/<Name>`), on a docs-only theme in `.storybook/theme/`. `pnpm storybook` serves it on port 6008 after a `build` (the blocks read `dist/metadata`). How to write a page, and what `stories/stories.test.ts` enforces: [`stories/DOCS.md`](./stories/DOCS.md). The design-system lab composes it as the `primitives` ref; CI runs axe on its every story in `lab-a11y`.

## The wallarm-ui skill

`skills/wallarm-ui/` is the consumer skill: `SKILL.md` and `references/`. It ships in the package (`files`), `.claude/skills/wallarm-ui` links to it for agents in this repo, and the root `skills.sh.json` lets `npx skills add wallarm/design-system --skill wallarm-ui` find it. `src/tests/skill.test.ts` checks its links resolve to a guide or a generated page, and that every name its code blocks import is a real export of a behaviors entry or of `@wallarm-org/design-system/recipes`. When an export, a guide or a recipe is renamed, update the skill with it.

## Size budgets

`size` gzips one production bundle per entry and per `react/parts` folder (React and Floating UI left out) and fails when one is more than 3 % over `size-budget.json`. It also bundles a few `./react` exports alone (`react SwitchRoot`), with 2 %, and fails when one takes in a primitive it doesn't use (`CLOSURE` in `scripts/size.ts`): a module-scope call or `displayName` in a shared file pins its neighbours, so a factory called at module scope is marked `/*! @__NO_SIDE_EFFECTS__ */` (`rslib.config.ts` keeps it through the minifier). When the growth is on purpose, run `size --update` and commit the file. `pnpm --filter @wallarm-org/design-system check:closure` does the same for lab parts and recipes; `size:twins` compares each lab twin with its DS component and only reports.

## Gates

Run before every commit:

- `npx rstest run` in this package (never `pnpm test`: it's watch mode);
- after a change to a drag, a scroll or anything a pointer move runs: `pnpm --filter @wallarm-org/behaviors test:browser`, the real-browser count gates (`src/tests/perf/layout.browser.test.tsx`: layout reads, style writes, frames and forced layouts per move, in headless Chromium; `npx rstest run` leaves `*.browser.test.*` out; CI runs them in `lab-a11y`);
- `pnpm --filter @wallarm-org/behaviors typecheck`;
- `pnpm --filter @wallarm-org/behaviors build && pnpm --filter @wallarm-org/behaviors check:types`;
- `pnpm --filter @wallarm-org/behaviors compiler:audit`, `docs:check` and, after the build, `size`;
- `pnpm exec oxlint --type-aware --deny-warnings <changed files>` and `pnpm exec oxfmt --check <changed files>` from the repo root;
- after a change the lab sees: rebuild, then `npx rstest run src/lab` and `pnpm --filter @wallarm-org/design-system typecheck` in `packages/design-system`.
