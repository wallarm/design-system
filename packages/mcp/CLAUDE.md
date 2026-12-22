# @wallarm-org/mcp

Standalone MCP (Model Context Protocol) server for Wallarm Design System. Provides component metadata, props, variants, design tokens, and search to AI assistants (Claude Code, Cursor, Windsurf, etc.) via stdio transport.

## Structure

```
src/
├── index.ts              # Entry point: loads metadata and guidelines, connects createServer() to stdio
├── server.ts             # createServer(): McpServer with every tool and resource registered (no transport)
├── behaviors.ts          # behaviors.json resolver (--behaviors-path → import.meta.resolve → node_modules → apps/*, packages/* → bundled), the wallarm-ui skill pages, ds://behaviors index
├── metadata.ts           # Metadata resolver: CLI arg → import.meta.resolve → node_modules walk → apps/*, packages/* → bundled snapshot; guidelines.json from the same dir (best-effort, bundled fallback)
├── env.d.ts              # `*.md?raw` module type (bundled rules.md fallback)
├── tools/
│   ├── format.ts             # Compact props tables, union collapsing, RESPONSE_LIMIT pagination
│   ├── search-component.ts   # search_component tool: word-based search with scoring + ALIASES map, weak-match cut, searchExamples (matching stories across components)
│   ├── get-component.ts      # get_component tool (getComponentText, also ds://components/{name}): overview (inlines the guide's Best practices, lists the lead story, then the guide-featured examples) and sections (props, subcomponents, examples, guide, guide/<id>, docs/<Name>, a sub-component); a sub-component name resolves to its owner
│   ├── get-example.ts        # get_example tool: one example's code, fuzzy name match; `compositions` with behaviors
│   ├── get-guarantees.ts     # get_component_guarantees: test titles of a component or a behaviors primitive
│   ├── check-contrast.ts     # check_contrast: WCAG contrast of tokens, utilities or hex
│   ├── search-token.ts       # search_token tool: token search by name, utility, value, or category; tokenUtilities()
│   ├── search-icon.ts        # search_icon tool: icon search by name words, ICON_ALIASES and category
│   ├── get-token-category.ts # get_token_category tool: full category details as markdown
│   ├── attributes.ts         # get_attribute_display: the table attribute catalog (one attribute, one cell, its look outside a table and its editor) and the status vocabulary
│   ├── guidelines.ts         # list_guidelines / get_guideline tools (incl. the `stories` section), server instructions, related guidelines
│   ├── search-primitive.ts   # search_primitive: behaviors primitives, behaviors + the list-data / menu-data schemas
│   ├── get-primitive.ts      # get_primitive: overview, sections (parts, options, api, agent, example), schemas
│   ├── get-behavior.ts       # get_behavior: a behavior's exports with signatures
│   ├── behaviors-guide.ts    # get_behaviors_guide: behaviors guides and wallarm-ui skill pages
│   ├── get-recipe.ts         # get_recipe: DS recipes from components.json recipes[]
│   └── check-component.ts    # check_component: checklist, checkComponent test, the command (runs nothing)
├── resources/
│   ├── components.ts     # ds://components resource: markdown table of all components
│   └── tokens.ts         # ds://tokens resource: all design tokens by category
└── __tests__/
    ├── fixtures/components.json  # Minimal test fixture (Button, Alert, Badge, Popover; two compositions)
    ├── fixtures/guidelines.json  # Minimal guidelines fixture (one foundation, one pattern)
    ├── fixtures/behaviors.json   # Trimmed behaviors.json (listbox, menu, tabs, tokenInput, toolbar; the layers behavior; two guides; both schemas)
    ├── fixtures/skills/          # Minimal wallarm-ui skill, laid out like the bundled snapshot
    ├── behaviors.test.ts         # Behaviors tools, loadBehaviors, and the server over InMemoryTransport
    ├── budget.test.ts            # Every component × every mode/example/page under RESPONSE_LIMIT, and every behaviors tool on the real design-system and behaviors dists (skipped when not built)
    ├── guidelines.test.ts
    ├── metadata.test.ts
    ├── server.test.ts            # The server over the protocol (in-memory client): every advertised tool has a case and answers it, annotations, validation, resources
    ├── tools.test.ts
    └── resources.test.ts
```

Tools, resources, metadata resolution, client setup and commands are documented in [README.md](./README.md).

## MCP SDK API

Uses `@modelcontextprotocol/sdk` v1.12+. The server uses the **non-deprecated** APIs:
- `server.registerTool()` with `{ description, inputSchema }` config object
- `server.registerResource()` with `ResourceTemplate` for URI templates
- `StdioServerTransport` for stdio communication

**Important**: All non-protocol output MUST go to `stderr` — this is critical for stdio transport. Use the `log()` helper in `index.ts`.

A new tool goes into `server.ts` with a call in `CASES` (`server.test.ts`): the test fails while a tool has none. Its `inputSchema` is a `z.strictObject` (unknown arguments are rejected), and it answers through `reply()`, which sets `isError` on a lookup miss (`<Kind> "<name>" not found`, the `MISS` pattern).

## Search Scoring (search-component.ts)

Queries and fields are split into normalized words (camelCase, kebab-case and letter→digit split, lowercase, plurals singularized incl. `-es` after x/z/ch/sh/ss/us, stop words dropped). Word tiers score `weight × share of query words found` and the best tier wins. Prop **types** are not searched.

| Match Type | Score |
|---|---|
| Exact name match | 100 |
| A camelCase prop name typed as is (`statusLabels` → Stepper) | 95 |
| Exact sub-component name (`TableEmptyState` → Table) | 85 |
| `ALIASES` phrase in the query (`modal` → `Dialog`) | 90 × share of query words explained by the alias and the name |
| Name starts with query | 80 |
| Name contains query (3+ chars) / name words | 60 |
| Description words | 40 |
| Prop name words | 30 |
| Variant name/option words | 20 |
| Sub-component name words | 15 |

Outside the name, a tier counts only when it covers at least 60% of the query words (`strong`). Results under half the best score are dropped — a wrong answer costs an agent more than none.

`searchExamples` (the "Matching examples" block of `search_component`): every query word for a one- or two-word query, at least half otherwise, and at least one in the component name, the story name or an alias (an alias only when the query does not name the component itself). Ranked by words matched, then the component the query names (score 90+), then story-name words, then name words, then the component's search rank.

Every `ALIASES` target must be a real component, and every `ICON_ALIASES` target a real icon — `budget.test.ts` checks both against the real metadata.

## Search Scoring (search-icon.ts)

| Match Type | Score |
|---|---|
| Exact name, separators and a trailing "icon" ignored (`trash-2` → `Trash2`) | 100 |
| `ICON_ALIASES` target (`delete` → `Trash`) | 90 × share of query words its phrases (or its name) explain |
| Every query word covered by the name | 70 − name word count (shorter names first) |
| Every query word covered by the name or category words | 30 |

A word is covered by a name word, or — for an alias word, only alongside a direct name hit — by the name containing an alias target (`add user` → `UserPlus` via `add` → `Plus`; `close` alone does not pull in `ListX`). Results under half the best score are dropped. Alias keys must not contain stop words (tested), or they collapse (`sign in` → `sign`).

## Search Scoring (search-token.ts)

| Match Type | Score |
|---|---|
| Exact token name or utility class match | 100 |
| Token name starts with query | 80 |
| Token name or utility class contains query | 60 |
| Every word of a 2+ word query is a word of the name, in any order (`text primary`, `spacing 12`) | 55 |
| Exact value match | 50 |
| Value contains query | 40 |
| Exact category match | 30 |
| Every word of a 2+ word query found in the name, a utility class or the category | 25 |
| Category contains query | 20 |

Results under half the best score are dropped.

## Dependencies

- `@modelcontextprotocol/sdk` — MCP server SDK
- `@wallarm-org/mcp-core` — devDependency (not published to npm), shared Zod schemas and types, bundled into `dist/index.js`
- `@wallarm-org/design-system` — peerDependency (optional), source of `components.json` (components, tokens and `icons` — from `src/icons/index.ts` with their gallery category; older versions lack it) and `guidelines.json` (also copied into `dist/metadata/` by `rslib.config.ts` `output.copy` as the fallback snapshot, so the design system must be built first — turbo's `^build` does it); its `src/guidelines/rules.md` is also bundled (`?raw`) as the instructions fallback for DS versions without `guidelines.json`
- `@wallarm-org/behaviors` — devDependency (private, not published): its `dist/metadata/behaviors.json`, `skills/wallarm-ui` and `THIRD_PARTY_NOTICES.md` are copied into `dist/metadata/` as the behaviors snapshot only once behaviors drops `"private"` (`rslib.config.ts`; build behaviors first — turbo's `^build` does it). Without behaviors the server registers none of its tools.
- `zod` — devDependency, used for tool input schemas in `server.ts`
