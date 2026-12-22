# CLAUDE.md - AI Assistant Instructions for Wallarm Monorepo

Shared instructions for Claude Code and Codex. Read the relevant scoped
`CLAUDE.md` before editing a package or component with its own instructions.

## 🎯 Project Overview

You are an expert AI assistant for the Wallarm monorepo project. This is a modern TypeScript monorepo using Turborepo, pnpm workspaces, and React, built with Rslib/Rsbuild (Rspack-based — not Vite), with unit tests on Rstest (also Rspack-based). The project consists of a UI component library and a web application with comprehensive testing and CI/CD pipelines.

**For detailed information about the project structure and commands, see [README.md](./README.md)**.

## 🏗️ Architecture & Tech Stack

- **Framework**: React 19+ with TypeScript
- **Build Tool**: Rslib
- **React Compiler**: enabled everywhere (library build, Storybook, playground, Rstest) via Rspack's native SWC compiler — `pluginReact({ reactCompiler: true })` in `packages/configs/rsbuild-config` and `packages/design-system/rslib.config.ts`, plus `tools.swc` in `packages/configs/rstest-config/src/react.ts`. Published output imports `react/compiler-runtime` (React 19 peer). Audit bailouts with `pnpm compiler:audit`; CI fails when they exceed the ceiling (`MAX_BAILOUTS` in `packages/design-system/scripts/compiler-audit.ts`), which only goes down
- **Styling**: Tailwind CSS
- **Testing**: Rstest (unit), Playwright (E2E)
- **Documentation**: Storybook 11
- **Package Manager**: pnpm 10.33.2
- **Monorepo Tool**: Turborepo
- **CI/CD**: GitHub Actions with sharded testing
- **Containerization**: Docker with multi-stage builds — for manual/local use only (`packages/design-system/Dockerfile`, `apps/playground/Dockerfile`, `docker-compose.local.yml`); CI never builds or pushes these images
- **Deployment**: after each stable release, `deploy-site.yml` builds the docs site and Storybook from the release tag and deploys both to GitHub Pages (https://design.wallarm.com/, Storybook at `/storybook/`) — there is no container registry in the pipeline; the same workflow publishes `@wallarm-org/claude-design` to npm

## 📋 Development Guidelines

### Testing Strategy

1. **Unit Tests**: Required for all logic and utilities
2. **Component Tests**: Required for all UI components
3. **E2E Tests**: Required for critical user flows
4. **Visual Tests**: Screenshot tests for UI components

### Commit Conventions

This project **enforces** [Conventional Commits](https://www.conventionalcommits.org/):

**Required format**: `type(scope): subject`

**Commit types**:

- `feat:` New features (triggers minor version bump)
- `fix:` Bug fixes (triggers patch version bump)
- `docs:` Documentation changes
- `style:` Code style changes (formatting, missing semicolons, etc.)
- `refactor:` Code refactoring (no feature change)
- `perf:` Performance improvements
- `test:` Test updates
- `build:` Build system or dependency changes
- `ci:` CI/CD changes
- `chore:` Maintenance tasks
- `revert:` Reverts a previous commit

**Breaking changes**: Add `!` after type (`feat!:`) or include `BREAKING CHANGE:` in body (triggers major version bump)

**Breaking changes must ship a migration** in `packages/migrator/src/migrations/` — write it with `/new-migration` (enforced by the `require-migration` job in `pr-title.yml`). Changes that need nothing from consumers still ship a report-only migration.

**Interactive commits**: Use `pnpm commit` for guided commit creation

**Validation**: All commits are validated by commitlint. Invalid commits will be rejected.

Special triggers:

- `[update-screenshots]` - Regenerates visual baselines in CI and commits them back to the branch (works on any branch)
- `[skip-e2e]` - Skips E2E tests execution when included in commit message

## 🤖 Agent System

> `AGENTS.md` is a symlink to this file — edit `CLAUDE.md` only.

Codex shares canonical skills and hooks through `.codex/skills` and
`.codex/hooks.json` symlinks; `.codex/agents/*.toml` points to the role bodies below.
`pnpm install` generates the local Codex MCP config from `.mcp.json`;
run `pnpm agents:sync` after changing servers and restart the agent session.
See [agent harness](docs/agent-harness.md) for discovery, hook trust and Figma setup.

Claude loads `.claude/rules/` automatically. Codex should read the relevant rules:

- [Coding standards](.claude/rules/coding-standards.md) for source and tooling edits.
- [Component development](.claude/rules/component-development.md),
  [metrics](.claude/rules/metrics.md) and [test IDs](.claude/rules/test-id.md)
  for component work; test IDs also apply when writing test locators.
- [E2E](.claude/rules/e2e.md) for `*.e2e.ts` files.
- [Icons](.claude/rules/icons.md) for icon changes or missing icons.
- [Website pages](.claude/rules/website-pages.md) for any page, theme component or style
  of the docs website (`apps/website`).
- [Charts](.claude/rules/charts.md) for chart components (`AreaChart`, `BarList`, `LineChart`, …).

For complex domain-specific tasks, use the specialized agents defined in [`.claude/agents/`](./.claude/agents/):

| Agent | Use for | File |
|-------|---------|------|
| `component-architect` | Designing a new compound component: API, sub-component tree, context, primitives, a11y model | [`component-architect.md`](./.claude/agents/component-architect.md) |
| `design-system` | Creating/modifying components, variants, Storybook stories, Tailwind/CVA styling, tokens | [`design-system.md`](./.claude/agents/design-system.md) |
| `test` | Rstest unit/component tests and Playwright E2E (visual, interaction, a11y) per `docs/e2e-test-rules.md` | [`test.md`](./.claude/agents/test.md) |
| `ci` | GitHub Actions failures, build/test time, semantic-release, sharded E2E, deployment | [`ci.md`](./.claude/agents/ci.md) |

New compound component workflow: `component-architect` → `design-system` → `test`.

### Skills (Slash Commands)

| Command | Description |
|---------|-------------|
| `/new-component` | Scaffold a new design system component |
| `/review-pr` | Review a pull request for quality and compliance |
| `/new-migration` | Write the `@wallarm-org/migrator` migration for a breaking change |
| `/metrics-audit` | Audit a component against the analytics-readiness contract |
| `/storybook-docs` | Write or level up a component's Storybook Overview page |
| `/claude-design-sync` | Build and manually sync the released design system to Claude Design |
| `/wallarm-ui` | Build a component DS lacks on @wallarm-org/behaviors + DS recipes, make it agent-ready and check it (shipped skill, packages/behaviors/skills) |
| `/vestige-audit` | Remove docs/configs/scripts the branch made obsolete — required before `gh pr create` (enforced by a hook in `.claude/settings.json`) |

## 🔧 Key Configuration Files

- `turbo.json` - Turborepo pipeline configuration
- `pnpm-workspace.yaml` - Workspace packages
- `.github/workflows/main.yml` - Main CI/CD pipeline
- `.github/pr-title-checker-config.json` - PR title validation config
- `docker-compose.local.yml` - Local Docker setup
- `packages/design-system/Dockerfile`, `apps/playground/Dockerfile` - Docker images for manual/local use (not built by CI)
- `.mcp.json` - MCP server configuration

### Environment Variables

- Never commit `.env` files
- Use GitHub Secrets for CI/CD
- Document all required variables

### CI/CD Environment

- **Node.js**: v26 LTS — single source `.nvmrc` (every `setup-node` reads it via `node-version-file`)
- **pnpm**: from `packageManager` in the root `package.json`
- **Playwright**: `-noble` image matching `@playwright/test` in the pnpm catalog
- **Runners**: Ubuntu latest

## 🎯 Best Practices

### Performance

1. Use code splitting and lazy loading
2. Optimize bundle sizes
3. Implement proper caching strategies
4. Virtualize long lists
5. Don't hand-memoize (`React.memo`, `useMemo`, `useCallback`) — React Compiler does it

### Security

1. Never expose secrets or API keys
2. Validate all user inputs
3. Use HTTPS everywhere
4. Implement CSP headers
5. Regular dependency updates

### Shared content and scrolling

Use `Prose` for running text you cannot put classes on, and the shared shimmer and
`scroll-fade` utilities. Scroller owns horizontal
paging, Toolbar owns action-group keyboard navigation, and ToggleGroup owns multiple
pressed options. ActionBar, Spoiler and Marquee supply their own presence and motion.
See the running-text, scrolling and motion foundations before adding local recipes.

### Accessibility

1. Semantic HTML elements
2. ARIA labels where needed
3. Keyboard navigation support
4. Screen reader compatibility
5. Color contrast compliance

## 📚 Documentation

### Required Documentation

1. **Component Documentation**: Props, usage examples in Storybook
2. **API Documentation**: Endpoint descriptions, request/response formats
3. **Test Documentation**: Test scenarios and coverage goals
4. **Deployment Documentation**: Environment setup, secrets management

## 🚨 Important Rules

### Never Do

1. ❌ Modify `.env` files directly
2. ❌ Commit secrets or credentials
3. ❌ Use `any` type in TypeScript
4. ❌ Skip tests before committing
5. ❌ Force push to main branch
6. ❌ Delete files without confirmation
7. ❌ Overwrite syntax highlight token mappings (`--color-syntax-*`) in `semantic.css` to match Figma — these are code-managed, not Figma-sourced. The underlying palette hex values (e.g. `--color-blue-700`) may be updated from Figma, but the semantic mapping (e.g. `keyword → blue-700`) must not change without explicit developer approval

### Always Do

1. ✅ Run tests before committing
2. ✅ Follow TypeScript strict mode
3. ✅ Use conventional commits (required for PR titles)
4. ✅ Update documentation with code changes
5. ✅ Review CI/CD status before merging (all checks must pass)
6. ✅ Use TodoWrite for task tracking when available; otherwise use the client's plan tool or a short checklist
7. ✅ Wait for the E2E job's Storybook readiness check (an HTTP polling loop, not a Docker `services:` health check) before assuming the container is ready
8. ✅ Run quality checks (lint, typecheck, test) in parallel

## 📚 Documentation References

- **[README.md](./README.md)** - Project overview and quick start
- **[.github/workflows/main.yml](./.github/workflows/main.yml)** - CI/CD pipeline implementation

## 🚦 CI/CD Pipeline

### Pipeline Jobs

`check-pr-title` (Conventional Commits) and `require-migration` (a `!` title or `BREAKING CHANGE:` body must add a file under `packages/migrator/src/migrations/`) live in a **separate** workflow ([`pr-title.yml`](./.github/workflows/pr-title.yml), triggered on `pull_request`). The GitHub Pages deploy is a third workflow, [`deploy-site.yml`](./.github/workflows/deploy-site.yml), dispatched by `release` (see item 10). Everything else is a job inside [`main.yml`](./.github/workflows/main.yml), triggered on `push` to any branch (plus manual `workflow_dispatch`):

1. **setup** - Detects triggers only (no install): `[update-screenshots]`, `[skip-e2e]` / no `E2E_PATHS` change (branch vs the merge base with its open PR's target branch — `main` before a PR exists — or `HEAD~1` on `main`), the test scope on branches (the E2E specs `scripts/ci/affected-e2e.mjs` finds through the import graph, on 1–4 shards; `rstest --changed <merge base>` for unit tests; a dependency, config or theme change runs everything; E2E skips a branch diff an earlier run already passed, e.g. after a rebase), whether to release MCP, and the Playwright container tag
2. **quality** - Lint and formatting (Oxlint + Oxfmt), typecheck, agent harness and release-notes tests, the React Compiler bailout ceiling (`compiler:audit`), the lint debt ratchet (`lint:ratchet`) and Rstest unit tests (3 shards; on branches only the tests related to the change) in parallel; the `test:harness` slot also runs the behaviors gates (build, public types, compiler audit, size budgets, the DS `check:closure`, `docs:check`, `check:packed`). Typecheck and build restore the Turborepo cache (`.turbo/cache`)
3. **build** - Builds all packages except `@wallarm-org/website` (`--filter='!@wallarm-org/website'`), and builds Storybook as GitHub Actions artifacts (`built-packages`, `storybook-static`) — no Docker image is built or pushed
4. **claude-design** - After `build`, in parallel with `e2e` and `release`: verifies the separate Claude Design build (repeatability and React 18 harness). `continue-on-error`, so a failure never fails the run or blocks a release
5. **e2e** - 4 shards on `main` (fewer on branches, which run only the affected specs) inside the public `mcr.microsoft.com/playwright` container; Storybook is served by `http-server` and a `curl` loop waits up to 60s for `/storybook/iframe.html`
6. **lab-a11y** - After `build`, in the Playwright container: runs the behaviors real-browser count gates (`pnpm --filter @wallarm-org/behaviors test:browser`, headless Chromium), then builds the lab Storybook (`STORYBOOK_LAB=1`) on the `built-packages` artifact, serves it with `http-server` and runs `pnpm --filter @wallarm-org/design-system lab:a11y` (lab twins against DS: axe, ARIA snapshots, APG keys). Then builds the behaviors Storybook (`pnpm --filter @wallarm-org/behaviors build-storybook`, the primitive pages; built only, not deployed), serves it on 6008 and runs `node scripts/check-axe.mjs packages/behaviors/stories --root packages/behaviors` (axe on every primitive story). Skipped only on `[update-screenshots]` runs, never by `E2E_PATHS`
7. **unit-test-report** / **e2e-report** - Publish JUnit results
   - **pipeline** (`CI/CD Pipeline`) - The single check the `main: required checks` ruleset requires, so a failed run blocks the merge. It fails when `setup`, `quality`, `build`, `e2e-update-screenshots`, `screenshot-specs`, `e2e`, `commit-screenshots` or `lab-a11y` failed or was cancelled, and when an `[update-screenshots]` run did not end with its baselines committed. Skipped jobs do not fail it
8. **e2e-update-screenshots** - On any branch whose head commit has `[update-screenshots]`, for the same specs and shards `e2e` would run (all on `main`, the affected ones on a branch, all when the change reaches no spec; only `[skip-e2e]` turns it off); `workflow_dispatch` never updates screenshots. A real failure (not a rewritten baseline) fails it and nothing is committed
9. **screenshot-specs → e2e → commit-screenshots** - `screenshot-specs` maps the changed baselines to their specs; `e2e` runs only those specs against the new baselines (from the update artifacts) before anything is committed; only then `commit-screenshots` pushes them to the branch (on `main` via `DEPLOY_KEY` and with `[skip ci]`). `release` releases the branch head, and `screenshot-commit-status` puts the run's result on the bot commit as a `CI/CD Pipeline` commit status — the bot commit gets no run of its own. It also approves the `pull_request` workflows GitHub holds on that commit (`pr-title.yml`), so the PR needs no manual "Approve workflows to run". **remember-verified** keys the branch's E2E diff (`git diff --raw` of `E2E_PATHS` and the CI harness, `E2E_HARNESS`, from the merge base) in the Actions cache once E2E passed, so a later push with the same diff (a rebase, with the bot commit on top) skips E2E
10. **deploy-site.yml** (separate workflow) - After a stable design-system release on `main`, `release` dispatches it with the `vX.Y.Z` tag; it builds the docs site and Storybook from that tag and deploys both to GitHub Pages (docs: https://design.wallarm.com/, Storybook: https://design.wallarm.com/storybook/). Its `claude-design` job (`continue-on-error`) builds the Claude Design export, publishes `@wallarm-org/claude-design` (the one-prompt Claude Design install, `npx -y @wallarm-org/claude-design@latest export`) at the tag's version unless already on npm, through npm Trusted Publishing (OIDC; the first version was published by hand), and attaches `claude-design-vX.Y.Z.tgz` to the release. Redeploy or roll back with `gh workflow run deploy-site.yml --ref main -f tag=vX.Y.Z`
11. **release** - `semantic-release` for `@wallarm-org/design-system`, and when needed `@wallarm-org/mcp` / `@wallarm-org/migrator` / `@wallarm-org/gen-ui` (its step is `continue-on-error`) — stable on `main`, RC on `feature/*` / `feat/*` / `fix/*` (see [RELEASE.md](./RELEASE.md))
12. **publish-code-connect** - In parallel with `release`, on `main` only when a stable release is due: publishes Figma Code Connect templates (`pnpm code-connect:publish`, needs `FIGMA_ACCESS_TOKEN`)

Secrets and branch rules: [RELEASE.md → Requirements](./RELEASE.md#requirements).

### Commit triggers

- `[update-screenshots]` in the head commit message regenerates the baselines of the specs E2E would run (on a branch, the affected ones; all when the change reaches none, e.g. an empty commit), re-runs only the specs whose baselines changed against them and, if they pass, commits them back to the branch — all in one run.
- `[skip-e2e]` in the commit message skips E2E. E2E is also skipped automatically when no path in `E2E_PATHS` (`main.yml`) changed, or on a branch when the changes reach no E2E spec or E2E already passed on the same diff (a rebase).

## 🎉 Success Criteria

You are successful when:

1. Code quality is maintained or improved
2. All CI/CD checks pass (PR title, quality, build, E2E)
3. Documentation is up-to-date
4. User requirements are met accurately
5. Best practices are followed consistently
6. Docs site and Storybook successfully built and deployed to GitHub Pages
