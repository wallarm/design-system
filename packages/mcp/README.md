# @wallarm-org/mcp

MCP (Model Context Protocol) server for Wallarm Design System. Provides component metadata, props, variants, design tokens, design guidelines (foundations, patterns and templates), and search capabilities to AI assistants via stdio transport.

Full guide: [design.wallarm.com/ai/mcp](https://design.wallarm.com/ai/mcp).

## 🚀 Quick Start

### Using npx (recommended)

Add the server to your AI assistant's MCP configuration:

```json
{
  "mcpServers": {
    "@wallarm-org/mcp": {
      "command": "npx",
      "args": ["-y", "@wallarm-org/mcp"]
    }
  }
}
```

### With custom metadata path

For local development or custom setups:

```json
{
  "mcpServers": {
    "@wallarm-org/mcp": {
      "command": "node",
      "args": [
        "./packages/mcp/dist/index.js",
        "--metadata-path",
        "./packages/design-system/dist/metadata/components.json"
      ]
    }
  }
}
```

## 🤖 Supported AI Assistants

- [Claude Code](https://docs.anthropic.com/en/docs/claude-code)
- [Cursor](https://cursor.com)
- [Windsurf](https://windsurf.com)
- Any MCP-compatible client using stdio transport

## 🔧 MCP Capabilities

### Tools

| Tool | Input | Description |
|---|---|---|
| `search_component` | `{ query: string }` | Word-based search over names, descriptions, prop names, variants and an alias map (`modal` → `Dialog`). Prop types are not searched. Top 10 by relevance (a sub-component's name finds its owner); weak matches are dropped (a partial hit outside the name, or under half the best score), so a miss returns nothing rather than noise. Then up to 5 matching examples across all components (story name, component name or alias, description), as `get_example` arguments |
| `get_component` | `{ component: string, section?: string, page?: number }` | Overview by default (description, best practices from the component guide, import, compact props, variants, sub-component and example names — the lead story, then the guide's featured ones, guide sections, usage docs, related guidelines). `section`: `props` (with variants), `subcomponents`, `examples`, `guide` (the whole component guide; Do / Don't pairs include example code) or `guide/<id>` (`about`, `anatomy`, `content`, `accessibility`, `related`), `docs/<Name>` or a sub-component name for full detail. A sub-component as `component` (`PageHeader`) returns its section of the parent |
| `get_example` | `{ component: string, example: string, page?: number }` | One example’s code with public imports, the data and helpers it uses, then the story. Replace imports marked `// Story-local import.` with your own data or implementation. This also applies to `get_component` examples and guideline stories. Keys are story names, `<Story file>/<name>` when a name repeats; fuzzy match (4+ characters, flagged as "Closest match"), lists names on a miss. `component: 'compositions'` has whole components built on behaviors and DS recipes, each with its files (only with behaviors) |
| `get_component_guarantees` | `{ component: string, page?: number }` | What the tests of a component, or of a behaviors primitive, check, by their titles. Both when they share a name |
| `search_token` | `{ query: string }` | Search design tokens by name, Tailwind class, value, or category, or by several words in any order (`text primary`); results include the utility classes. Top 20 by relevance, weak matches dropped |
| `search_icon` | `{ query: string }` | Icons from `@wallarm-org/design-system/icons` by glyph name words (`arrow up right`, `trash-2`), action alias (`delete` → `Trash`, `add user` → `UserPlus`) or gallery category (`security`). A name or category match needs every query word; an alias target scores by the share of the query it explains; weak matches are dropped. Top 20 with the import and `size` / `title` usage. Design-system versions without an icon list say so |
| `get_token_category` | `{ name: string, page?: number }` | All tokens in a category (case-insensitive) with Tailwind classes, e.g. `spacing`, `colors-primary` |
| `check_contrast` | `{ foreground: string, background: string, theme?: 'light' \| 'dark' }` | WCAG contrast of two tokens, Tailwind classes or hex colors: `4.57:1 (light) passes AA for text (4.5)`. A half-transparent background is put on `--color-bg-surface-2` first |
| `list_guidelines` | `{ kind?: 'foundation' \| 'pattern' \| 'template' }` | Guidelines with slug, title, description and the components they use |
| `get_guideline` | `{ slug: string, section?: string, page?: number }` | A guideline as markdown, or one section (`rules`, `example`, …). A pattern's examples carry its stories' code, and the overview ends with their names; `section: 'stories'` returns all story code. Long pages and sections are paginated. Also accepts a guideline's own relative links (`../foundations/spacing.md#rules`, the anchor picks the section). Unknown slugs get the nearest slugs |
| `get_attribute_display` | `{ attribute?: string }` | The cell the design system uses for a table attribute ("status", "last seen", "created by"): JSX, column widths, how the column grows, several values and none, the look outside a table (an `Attribute` row, a card) and the editor that edits it in place. For `status` it adds the status vocabulary. No argument lists the catalog; an unknown attribute gets the steps for choosing a cell |
| `search_primitive` | `{ query: string }` | For a component the DS lacks: word-based search over `@wallarm-org/behaviors` primitives and behaviors (names, part or export names, summaries), plus the `list-data` / `menu-data` schemas. Top 10 |
| `get_primitive` | `{ name: string, section?: 'parts' \| 'options' \| 'api' \| 'agent' \| 'example' \| 'schema', page?: number }` | A primitive's imports, React parts (`data-slot`, role, states, CSS variables), options, API, reasons and agent actions, or one section. `list-data` / `menu-data` with `section: 'schema'` return that JSON Schema |
| `get_behavior` | `{ name: string, page?: number }` | A behavior's exports with their signatures and the entry they come from. Also takes an export's name |
| `get_behaviors_guide` | `{ topic?: string, page?: number }` | The `wallarm-ui` skill (`skill`, `skill/<reference>`) and the behaviors guides; no topic lists them |
| `get_recipe` | `{ name?: string }` | A recipe of `@wallarm-org/design-system/recipes` (the DS look without Ark): import, variants, defaults. No name lists every recipe by role |
| `check_component` | `{ path: string, repo: 'consumer' \| 'design-system' }` | The checklist, a `checkComponent` test for the component at `path`, and the command to run: `pnpm check:component <path>` in the design-system repo, `npx rstest run <test>` elsewhere. It runs nothing |

Every tool is annotated `readOnlyHint: true` and `openWorldHint: false`: it only reads the bundled metadata, so clients may run it without a confirmation.

Input schemas are closed (`additionalProperties: false`): an unknown argument, such as `sections` for `section`, is rejected with a validation error instead of being dropped. A lookup that finds nothing (an unknown component, example, section, token category or guideline) answers with `isError: true` and the names to try; a search that matches nothing is a plain answer.

`get_component` also lists the guidelines that use the component or any of its sub-components; a sub-component's section (by `section` or as `component`) lists its parent's.

Responses stay under 40,000 characters (`RESPONSE_LIMIT`, below Claude Code's 25k-token MCP output limit). Props tables drop `undefined` from types, collapse long unions to `…(+K)`, omit empty columns, and list props shared by most sub-components (forwarded HTML attributes) once. Anything longer is paginated at headings with a `Page i/N` footer naming the next call.

### Instructions

On `initialize` the server sends `instructions`: the design-system rules digest (`src/guidelines/rules.md` in the design system) followed by which tool to use for what and the metadata source (installed design system or bundled snapshot, with its version). When the installed design system has no `guidelines.json` (versions before guidelines shipped), the `guidelines.json` bundled into this package is used and labelled as a bundled snapshot; only without it does the server fall back to the bundled `rules.md` digest and the guideline tools say guidelines are not available.

### Resources

| URI | Description |
|---|---|
| `ds://components` | Markdown table listing all components with import paths |
| `ds://tokens` | All design tokens organized by category |
| `ds://components/{name}` | Overview of a specific component (same as `get_component` without `section`) |
| `ds://behaviors` | `@wallarm-org/behaviors` index: primitives with summaries, behaviors, guide topics and the two data schemas |

## 📦 Metadata Resolution

The server automatically resolves `components.json` in this order:

1. `--metadata-path <path>` CLI argument
2. `import.meta.resolve('@wallarm-org/design-system/metadata')`
3. Walk up from `cwd` looking for `node_modules/@wallarm-org/design-system/dist/metadata/components.json`
4. `<cwd>/apps/*/node_modules` and `<cwd>/packages/*/node_modules` (monorepos that install the design system in one app)
5. The snapshot of `components.json` and `guidelines.json` bundled into this package's `dist/metadata/` at build time

`guidelines.json` is read from the same directory as the resolved `components.json`; it is optional and best-effort — a malformed or incompatible file is logged to stderr and ignored, and guidelines of an unknown `kind` are dropped, so the component and token tools keep working. With the bundled snapshot, the instructions and every `get_component` footer say `bundled snapshot vX — may differ from your installed version`; otherwise `installed @wallarm-org/design-system vX`.

`behaviors.json` (`@wallarm-org/behaviors`) resolves the same way: `--behaviors-path <path>`, `import.meta.resolve('@wallarm-org/behaviors')` (then the package's `dist/metadata/behaviors.json`), the `node_modules` walk, `apps/*` / `packages/*`, then the snapshot bundled into `dist/metadata/` with the `wallarm-ui` skill (`dist/metadata/skills/wallarm-ui`) and behaviors' `THIRD_PARTY_NOTICES.md` — bundled only once `@wallarm-org/behaviors` is publishable (not `"private"`), so a release before then carries no behaviors. An installed package's skill is read from its `skills/wallarm-ui`. A file that fails the schema is logged and the next candidate tried. Every behaviors tool response ends with its source line (`installed @wallarm-org/behaviors vX` or `bundled @wallarm-org/behaviors snapshot vX — …`). Behaviors is optional: without any `behaviors.json` the DS tools and `get_recipe` work, and the server registers no behaviors tool (`search_primitive`, `get_primitive`, `get_behavior`, `get_behaviors_guide`, `check_component`), no `ds://behaviors`, no `compositions` in `get_example` and no behaviors sentence in its instructions. `get_recipe` reads `recipes[]` from `components.json`.

## 🛠 Development

```bash
# Build
pnpm build

# Build in watch mode
pnpm dev

# Run tests
pnpm test

# Run tests once
pnpm test:run

# Type-check
pnpm typecheck

# Lint and formatting (Oxlint + Oxfmt; lint:fix applies safe fixes)
pnpm lint
```

## 📄 License

MIT © Wallarm
