# Wallarm Design System

A comprehensive design system and component library built with React, TypeScript, and modern web technologies. This monorepo includes a UI component library with Storybook documentation and a playground application for testing and demonstration.

## 🚀 Quick Start

### Install Dependencies

Use the Node version in `.nvmrc` and the pnpm version in the root `packageManager` field.

```bash
pnpm install
```

### Dependency updates

Dependabot checks the workspace on Mondays. Routine releases wait seven days.
React and UI, editors, AI and the toolchain each have a group that includes majors.
At most two routine workspace PRs and one GitHub Actions PR stay open at once.
Security updates have a separate group.

- Keep exact pins (`.npmrc` sets `save-exact`). Share tools and private dependencies through
  `pnpm-workspace.yaml`. Keep `workspace:` links and published peer ranges intact.
- After updating the lockfile, run `pnpm deps:sync`. It aligns Zag with Ark, Shiki types
  with Shiki and Storybook addons with Storybook, then runs pnpm to refresh the lockfile.
  `pnpm test:harness` checks these versions. On a mismatch in a Dependabot run, CI also
  uploads `dependency-migration`. Review the patch and apply it with `git apply deps.patch`.
- Include code migrations and regression tests in the same PR. Run `pnpm install --frozen-lockfile`,
  `pnpm lint`, `pnpm typecheck`, `pnpm test:run` and the affected builds. Breaking changes
  to the design system also need a [consumer migration](./packages/migrator/README.md).

The React Compiler audit still needs Babel 7. Remove the jsdom compatibility patch once
Rstest and the FileUpload test helper no longer load `lib/generated/idl/utils.js`.
See the [Gen UI notes](./packages/gen-ui/README.md#how-a2ui-uses-zod) for the A2UI version constraint.

### Development

```bash
# Start all applications
pnpm dev

# Start Storybook
pnpm storybook
```

### Claude Code and Codex

Both clients share `CLAUDE.md`, `.claude/skills`, specialist roles and hooks.
`AGENTS.md` files are relative links to the corresponding `CLAUDE.md`.
`pnpm install` generates `.codex/config.toml` from the canonical `.mcp.json`;
run `pnpm agents:sync` after changing MCP servers, then restart Codex.
Run `pnpm test:harness` to check the adapter and shared PR hook.
See [agent harness](docs/agent-harness.md) for configuration, hook trust and Figma access.

### Build

```bash
# Build all packages and applications
pnpm build

# Build specific package
pnpm build --filter=@wallarm-org/design-system
```

### Testing

```bash
# Run all tests
pnpm test

# E2E testing
pnpm e2e

# E2E testing special component
pnpm e2e -- packages/design-system/src/components/Example/Example.e2e.ts

# E2E in Docker (cross-platform)
pnpm e2e:docker

# E2E in Docker special component
pnpm e2e:docker -- packages/design-system/src/components/Example/Example.e2e.ts

# E2E in Docker update screenshots
pnpm e2e:docker:update

# E2E in Docker update screenshots for special component
pnpm e2e:docker:update -- packages/design-system/src/components/Example/Example.e2e.ts
```

## 📁 Project Structure

```
design-system/
├── apps/
│   ├── playground/          # Playground application (Rsbuild + React)
│   └── website/             # Documentation site (Rspress)
├── packages/
│   ├── design-system/       # Core design system library
│   ├── behaviors/           # Behaviors kernel and APG pattern checker (private, v1)
│   ├── claude-design/       # Claude Design export
│   ├── gen-ui/              # Generative UI catalog (A2UI, json-render)
│   ├── mcp/                 # MCP server for AI assistants
│   ├── mcp-core/            # Shared MCP metadata types and schemas
│   ├── migrator/            # Migration CLI for consumer upgrades
│   └── configs/             # Shared configurations
│       ├── playwright-config/ # Playwright test configuration
│       ├── publishing/      # Shared semantic-release configuration
│       ├── rsbuild-config/  # Rsbuild bundler configuration
│       ├── tailwind-config/ # Tailwind CSS configuration
│       ├── typescript-config/ # TypeScript configuration
│       └── rstest-config/   # Rstest test configuration
├── .github/                 # GitHub configuration
│   ├── workflows/           # CI/CD pipelines
│   └── PULL_REQUEST_TEMPLATE.md
├── scripts/                 # Build and automation scripts
└── .claude/                 # AI agents and automation
```

### Applications and Packages

**Apps:**

- `@wallarm-org/playground` - Playground application for testing and demonstrating components (Rsbuild + React + TypeScript)
- `@wallarm-org/website` - Documentation site, built with Rspress and deployed to GitHub Pages with Storybook

**Packages:**

- `@wallarm-org/design-system` - Core design system library with React components and Storybook documentation
- `@wallarm-org/mcp` - MCP server that gives AI assistants component metadata, props, variants, and design tokens
- `@wallarm-org/behaviors` - Headless behaviors kernel: framework-agnostic core (primitives, roving focus, collections, dates, layers) at `.`, React parts at `./react`, the testing kit (`checkPattern`, `checkComponent`) at `./testing`, the agent bridge at `./agent` and `./layer.css`; private, not published and not used by the design system at runtime (only its tests, the lab and Storybook import it)
- `@wallarm-org/mcp-core` - Shared types and Zod schemas for MCP metadata (bundled into `@wallarm-org/mcp`, not published)
- `@wallarm-org/migrator` - Codemod CLI that migrates consumer apps across design-system breaking changes
- `@wallarm-org/gen-ui` - Generative UI catalog: one definition per component, rendered from A2UI, json-render and OpenUI (experimental)
- `@wallarm-org/claude-design` - Builds the Claude Design export and installs it from one prompt (`npx -y @wallarm-org/claude-design@latest export`); published by `deploy-site.yml` at each stable release
- `@wallarm-org/publish-scripts` - Shared semantic-release configuration
- `@wallarm-org/typescript-config` - Shared TypeScript configurations
- `@wallarm-org/playwright-config` - Shared Playwright test configurations
- `@wallarm-org/rstest-config` - Shared Rstest test configurations
- `@wallarm-org/rsbuild-config` - Shared Rsbuild bundler configurations
- `@wallarm-org/tailwind-config` - Shared Tailwind CSS configurations

## 🛠 Tech Stack

### Frontend

- **React 19** - UI library
- **TypeScript** - Type safety with strict mode
- **Rsbuild** - Modern build tool based on Rspack
- **Tailwind CSS v4.1+** - Utility-first CSS framework
- **Ark UI** - Headless component primitives
- **DnD Kit** for drag and drop behavior
- **TanStack Table** for table layouts
- **TanStack Virtual** for virtualization

### Development

- **Turborepo** - High-performance monorepo build system
- **pnpm** - Fast, disk space efficient package manager
- **Storybook v11** - Component documentation and development
- **Rstest** - Rspack-based unit testing framework
- **Playwright** - Cross-browser E2E testing
- **Oxlint + Oxfmt** - Linting and formatting
- **Husky** - Git hooks for code quality
- **Figma Code Connect** - Design-to-code synchronization

### CI/CD

- **GitHub Actions** - Automated CI/CD pipelines
- **Docker** - `Dockerfile`s and `docker-compose.local.yml` for manual/local use (not built or published by CI)
- **GitHub Pages** - Static hosting for the docs site and Storybook

## 🤖 AI Automation

Specialized agents and slash-command skills are described in [CLAUDE.md → Agent System](./CLAUDE.md#-agent-system).

### Commit triggers

```bash
# Update screenshots via commit
git commit -m "fix: button styles [update-screenshots]"

# Skip E2E tests via commit
git commit -m "docs: update readme [skip-e2e]"
```

## 📚 Documentation

- **[CLAUDE.md](./CLAUDE.md)** - AI assistant instructions and agent routing (`AGENTS.md` is a symlink to it)
- **[.claude/agents/](./.claude/agents/)** - Specialized AI agents
- **[RELEASE.md](./RELEASE.md)** - Release process (stable, RC, screenshots)
- **[VERSIONING.md](./VERSIONING.md)** - SemVer and commit format

## 🔧 Useful Commands

### Development

```bash
pnpm dev              # Start all applications
pnpm storybook        # Design system Storybook
```

### Testing

```bash
pnpm test             # Unit tests
pnpm test:coverage    # With coverage
pnpm e2e              # E2E locally
pnpm e2e:docker       # E2E in Docker
pnpm e2e:ui           # E2E with UI
```

### Build

```bash
pnpm build            # Build all packages
pnpm build:configs    # Build configuration packages
pnpm storybook        # Run Storybook development server
```

### Code Quality

```bash
pnpm lint             # Oxlint + Oxfmt check
pnpm lint:fix         # Oxlint fixes + Oxfmt formatting
pnpm format           # Oxfmt formatting
pnpm format:check     # Check formatting without writing
pnpm typecheck        # TypeScript type checking
```

Lint and format policy lives in two shared packages: `@wallarm-org/oxlint-config`
(`packages/configs/oxlint-config`, exports `base` and `tailwind()`) and
`@wallarm-org/oxfmt-config` (`packages/configs/oxfmt-config`, exports `base`). Every app and
package has its own `oxlint.config.mts` (`extends: [base]`) and `oxfmt.config.mts`
(`...base`) with only its own overrides; the root configs cover root files, `scripts/` and
`packages/configs/*`. Oxlint and Oxfmt use the nearest config, so `pnpm lint` at the root
and in a package check the same thing. Oxlint's `extends` does not carry `env`, `settings`
or `ignorePatterns`, so each config lists `ignorePatterns: [...base.ignorePatterns, ...]`.

The baseline keeps every supported error-level Biome rule as an error, including the restricted
global denylist and JSX/ARIA correctness. Additional native correctness checks for
TypeScript, React, jsx-a11y, imports, Unicorn and Oxc remain warnings, including
experimental React Compiler diagnostics. Import cycles remain warnings. `pnpm lint`
runs `oxlint --deny-warnings`, so any warning fails CI: fix it, or suppress it with
`// oxlint-disable-next-line <rule> -- <reason>`. `pnpm typecheck` is still required. Figma templates use separate type
imports because Code Connect does not accept inline type specifiers.

Tailwind uses [`eslint-plugin-better-tailwindcss`](https://github.com/schoero/eslint-plugin-better-tailwindcss)'s
published **correctness-warn** preset, loaded directly by Oxlint through `tailwind({ cwd,
entryPoint, ignore })` in the design system, website and playground configs. It checks
unknown, conflicting and dynamically concatenated classes against the real v4
stylesheet and design tokens. Only known unlayered CSS classes (`designSystemClasses` of the design system's stylesheet,
and the website's `landing-`, `sk-`, `doc-` and `site-` classes from `styles/global.css`), Rspress's `rp-` namespace, and arbitrary class
names in forwarding tests are exempted from the unknown-class check.
`tailwind({ restrict })` adds `no-restricted-classes` as an error: the design system
and playground forbid raw palette colors (`paletteColors`; stories may use them, other known
exceptions are listed file by file in the package config), and the website forbids bold weights (autofix to `font-medium`) and arbitrary
margins. The baseline also forbids `any`, `memo` / `forwardRef` from `react` (React Compiler
and React 19) and `lucide-react`.
Lint scripts run `oxlint --type-aware` (`oxlint-tsgolint`): `no-floating-promises` (off in
tests, whose runner owns the promise; mark a deliberately unawaited call with `void`),
`no-deprecated` and `switch-exhaustiveness-check` (list the missing cases, do not add a
`default`) are errors. The other type-aware correctness rules are on too; `unbound-method`
is off in tests (mock assertions) and `no-redundant-type-constituents` in `*.figma.ts`.

House rules no published plugin checks live in a local Oxlint plugin,
`packages/configs/oxlint-config/wds.mjs` (tests in `wds.test.mjs`, run by `pnpm test:harness`):
`wds/disable-needs-reason` (every disable directive says why), `wds/no-data-slot-locator`
(tests locate by `data-testid`), `wds/satisfies-meta` (stories) and, in the design system,
`wds/no-template-classname` (merge classes with `cn()`). Each message names the fix and the
`.claude/rules` file it comes from.

Debt too large to fix at once is ratcheted: `pnpm lint:ratchet` runs Oxlint with
`oxlint.ratchet.config.mts` (type casts `as` and `!`, `useMemo` / `useCallback` imports) and
compares the count per file and rule with `lint-ratchet.json`. A count that grows, or a hit in a
file not listed, fails; a count that drops fails too until `pnpm lint:ratchet --update` locks the
lower number in. It runs as a CI quality check.
The plugin is pinned because Oxlint's JavaScript plugin API is still experimental;
no ESLint runner is needed.

The Oxfmt baseline keeps single quotes, semicolons, a 100-column width and 2-space
indentation (4 for CSS). Oxfmt places `react` and its subpath imports first
(including type imports), then uses standard import groups separated by blank
lines. It also owns package.json field ordering and theme-aware Tailwind class
ordering in JSX,
`cn`, `clsx`, `cva` and `twMerge`. Side-effect imports keep their execution order.
Long class lists can use arrays passed to `cn`; the formatter does not split
string contents automatically. The Tailwind line-wrapping rule is intentionally
not enabled: it conflicts with Oxfmt indentation even with loose wrapping and
preserved whitespace. Tailwind stylistic rules are not enabled, so two
tools never compete over class order.

Root commands cover all packages and tooling; `pnpm --filter <package> lint`
checks one application or the component library. Formatting covers
JavaScript/TypeScript, JSON/JSONC and CSS. Generated parsers, `*.gen.ts`,
`__fixtures__`, theme CSS, build/report output and prose files are excluded.
Oxlint does not lint CSS or run type-aware rules. Narrow source comments retain
intentional exceptions; Storybook render callbacks are exempt from hooks ordering.

For VS Code, install the [Oxc extension](https://marketplace.visualstudio.com/items?itemName=oxc.oxc-vscode),
set `editor.defaultFormatter` to `oxc.oxc-vscode`, and enable
`editor.codeActionsOnSave: { "source.fixAll.oxc": "explicit" }`. Disable the previous
formatter extension for this workspace so only one formatter runs on save.

### Versioning & Release

```bash
pnpm commit                    # Create a conventional commit (interactive)
pnpm semantic-release          # Publish packages to NPM (CI only)
pnpm semantic-release:dry-run  # Preview the next release without publishing
```

Versions are determined automatically from Conventional Commits by
[semantic-release](https://semantic-release.gitbook.io/) — there is no manual
version-bump or changeset step. See [RELEASE.md](./RELEASE.md) for the full
branch strategy (RC versions on `feature/*`/`feat/*`/`fix/*`, production releases on
`main`).

## 🐳 Docker

### Local Development

Docker E2E runs against Storybook on the host (`host.docker.internal:6006`), so start `pnpm storybook` first.

```bash
# E2E tests in Docker
pnpm e2e:docker

# Screenshot updates
pnpm e2e:docker:update
```

### Docker images (manual, not used by CI)

The `e2e:docker` scripts set the Compose profile and read the Playwright image version from
the pnpm catalog. If you invoke Compose directly, set
`export PLAYWRIGHT_VERSION="$(bash scripts/ci/playwright-version.sh)"` first.
The standalone images use the workspace's pinned pnpm and lockfile.

```bash
# Build individual images
docker build -f packages/design-system/Dockerfile -t wallarm-design-system .
docker build -f apps/playground/Dockerfile -t wallarm-playground .
```

## 🚦 CI/CD Pipeline

GitHub Actions runs lint, typecheck, unit tests, build, and sharded E2E on every push; each stable release on `main` deploys the [docs site](https://design.wallarm.com/) and [Storybook](https://design.wallarm.com/storybook/) to GitHub Pages via `deploy-site.yml`. semantic-release publishes to npm (stable from `main`, RCs from `feature/*`/`feat/*`/`fix/*`). Jobs and triggers: [CLAUDE.md → Pipeline Jobs](./CLAUDE.md#pipeline-jobs); secrets: [RELEASE.md → Requirements](./RELEASE.md#requirements).

## 🤝 Contributing

1. Clone the repository
2. Install dependencies: `pnpm install`
3. Create feature branch: `git checkout -b feature/amazing-feature`
4. Follow code conventions (Oxlint + Oxfmt: `pnpm lint`)
5. Add tests for new functionality
6. Create Pull Request

### Commit Conventions

```bash
feat: add new feature
fix: fix bug
docs: update documentation
test: add tests
refactor: refactor code
```

The theme provides shared shimmer utilities and `scroll-fade` for native scrolling
surfaces. Use Prose for running HTML text (rendered Markdown, CMS content), Scroller for paging rows,
Toolbar for arrow-key action groups, ToggleGroup for multiple pressed options,
ActionBar for selection actions, Spoiler for inline disclosure and Marquee for
pausable decorative bands. Their Storybook pages document composition and keyboard behavior.
