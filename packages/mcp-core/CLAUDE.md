# @wallarm-org/mcp-core

Shared contract between the metadata generator (in `design-system`) and the MCP server (in `mcp`). Contains Zod schemas and TypeScript types inferred from them.

## Structure

```
src/
├── schema.ts   # Zod schemas + inferred types (single source of truth)
└── index.ts    # Re-exports schemas and types
```

## Key Types

| Type | Description |
|---|---|
| `DesignSystemMetadata` | Root: version, generatedAt, components[], tokens[] |
| `ComponentMetadata` | Component: name, description, importPath, props, variants, subComponents, examples, docs?, guide? |
| `ComponentDoc` | Usage doc from the component folder (`docs/*.md`, `*_DESIGN.md`): name, markdown |
| `ComponentGuide` | Component guide (`<Name>.guide.md`): examples? (featured story names), markdown (Do / Don't pairs resolved to captions with paste-ready code from `<Name>.guide.tsx`), sections[] |
| `PropMetadata` | Prop: name, type, required, description?, defaultValue? |
| `VariantMetadata` | CVA variant: name, options[], defaultValue? |
| `SubComponentMetadata` | Sub-component: name, description?, props[] |
| `ExampleMetadata` | Usage example: name, code, description? |
| `TokenCategory` | Token group: name, description?, tokens[] |
| `TokenMetadata` | Single token: name, value |
| `GuidelinesMetadata` | Root of `guidelines.json`: version, rules (rules.md digest), guidelines[] |
| `Guideline` | Foundation/pattern: slug, kind, title, description, components[], keywords[], order, markdown, sections[], stories? |
| `GuidelineSection` | H2 section: id (kebab-case), heading, markdown |
| `GuidelineStory` | Pattern story (`patterns/<slug>.stories.tsx`): name, code, description? |
| `BehaviorsMetadata` | Root of `@wallarm-org/behaviors`' `behaviors.json`: version, primitives[], behaviors[], guides[], schemas (`listData`, `menuData`) |
| `PrimitiveDoc` | Primitive: name, summary, stability, example?, options[], api[], reasons[], parts[] (slot, component, dataSlot, role?, states, vars), agent? |
| `BehaviorDoc` | Behaviors module: name, file, summary, exports[] (name, kind, signature, doc, stability, entry) |

## Design Decisions

- **Types are derived from Zod schemas** via `z.infer<typeof schema>` — no separate `types.ts` file. The schema is the single source of truth for both runtime validation and compile-time types.
- **No runtime dependencies** besides `zod`. This package is intentionally minimal.
- The Zod schemas are used by:
  - The metadata generator (`design-system/scripts/metadata/generate.ts`) to validate output
  - The MCP server (`mcp/src/metadata.ts`, `mcp/src/behaviors.ts`) to validate loaded JSON
- `behaviorsMetadataSchema` mirrors `BehaviorsMetadata` in `behaviors/src/tests/docs/model.ts` (its generator); change both together.

## Commands

```bash
pnpm build       # Build with rslib
pnpm typecheck   # Type-check without emitting
```

## Consumers

- `@wallarm-org/design-system` — devDependency, uses schemas in metadata generator
- `@wallarm-org/mcp` — devDependency, bundled into `dist/index.js` (mcp-core itself is not published to npm); uses schemas for runtime validation + types for server code
