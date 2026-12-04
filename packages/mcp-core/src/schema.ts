import { z } from 'zod';

export const propMetadataSchema = z.object({
  name: z.string(),
  type: z.string(),
  required: z.boolean(),
  description: z.string().optional(),
  defaultValue: z.string().optional(),
});

export type PropMetadata = z.infer<typeof propMetadataSchema>;

export const variantMetadataSchema = z.object({
  name: z.string(),
  options: z.array(z.string()),
  defaultValue: z.string().optional(),
});

export type VariantMetadata = z.infer<typeof variantMetadataSchema>;

export const subComponentMetadataSchema = z.object({
  name: z.string(),
  description: z.string().optional(),
  props: z.array(propMetadataSchema),
});

export type SubComponentMetadata = z.infer<typeof subComponentMetadataSchema>;

export const exampleMetadataSchema = z.object({
  name: z.string(),
  code: z.string(),
  description: z.string().optional(),
  /** Relative to packages/design-system/src/components, posix. */
  storyFile: z.string().optional(),
  /** `meta.title` of the story file. */
  storyTitle: z.string().optional(),
  /** Story-level Storybook tags, e.g. `!autodocs`. */
  tags: z.array(z.string()).optional(),
});

export type ExampleMetadata = z.infer<typeof exampleMetadataSchema>;

export const componentDocSchema = z.object({
  /** File name without `.md`, e.g. `LineChart` or `TABLE_DESIGN`. */
  name: z.string(),
  markdown: z.string(),
});

export type ComponentDoc = z.infer<typeof componentDocSchema>;

export const guidelineSectionSchema = z.object({
  /** Kebab-case of the H2 text, e.g. `what-your-app-owns`. */
  id: z.string(),
  heading: z.string(),
  markdown: z.string(),
});

export type GuidelineSection = z.infer<typeof guidelineSectionSchema>;

export const componentGuideSchema = z.object({
  /** Story names the docs page features, in its order (front matter `examples`). */
  examples: z.array(z.string()).optional(),
  /**
   * `<Name>.guide.md` without front matter: About, Anatomy, Best practices, Content, Accessibility,
   * Related. Each Do / Don't pair is resolved to `**Do:**` / `**Don't:**` paragraphs with the paste-ready
   * code of its `<Name>.guide.tsx` instance; `[[Key]]` caps become inline code.
   */
  markdown: z.string(),
  /** H2 sections of `markdown`. */
  sections: z.array(guidelineSectionSchema),
});

export type ComponentGuide = z.infer<typeof componentGuideSchema>;

export const componentMetadataSchema = z.object({
  name: z.string(),
  description: z.string().optional(),
  importPath: z.string(),
  props: z.array(propMetadataSchema),
  variants: z.array(variantMetadataSchema),
  subComponents: z.array(subComponentMetadataSchema),
  examples: z.array(exampleMetadataSchema),
  /** Usage docs from the component folder (`docs/*.md`, `*_DESIGN.md`); optional — older DS versions lack it. */
  docs: z.array(componentDocSchema).optional(),
  /** The component guide (`<Name>.guide.md`); optional — older DS versions and unguided components lack it. */
  guide: componentGuideSchema.optional(),
  /** What its e2e tests check, by their titles; a `*` is any text. */
  guarantees: z.array(z.string()).optional(),
});

export type ComponentMetadata = z.infer<typeof componentMetadataSchema>;

export const tokenMetadataSchema = z.object({
  name: z.string(),
  value: z.string(),
});

export type TokenMetadata = z.infer<typeof tokenMetadataSchema>;

export const tokenCategorySchema = z.object({
  name: z.string(),
  description: z.string().optional(),
  tokens: z.array(tokenMetadataSchema),
});

export type TokenCategory = z.infer<typeof tokenCategorySchema>;

export const iconMetadataSchema = z.object({
  /** Export name from `@wallarm-org/design-system/icons`, e.g. `Trash2`. */
  name: z.string(),
  /** Icon gallery category, e.g. `Edit & Text`. */
  category: z.string().optional(),
});

export type IconMetadata = z.infer<typeof iconMetadataSchema>;

/** One export of `@wallarm-org/design-system/recipes`: the DS look without Ark. @experimental */
export const recipeMetadataSchema = z.object({
  name: z.string(),
  kind: z.enum(['recipe', 'classes', 'util']),
  /** The visual role, from the export's JSDoc. */
  role: z.string(),
  /** Variant key → options (empty for `classes` and `util`). */
  variants: z.record(z.string(), z.array(z.string())),
  defaults: z.record(z.string(), z.string()),
  /** Package-relative file the recipe is defined in. */
  source: z.string(),
  import: z.literal('@wallarm-org/design-system/recipes'),
});

export type RecipeMetadata = z.infer<typeof recipeMetadataSchema>;

/** A component built on behaviors and DS recipes, as a whole: the story and the files it needs. @experimental */
export const compositionMetadataSchema = z.object({
  name: z.string(),
  description: z.string(),
  code: z.string(),
  /** The files beside the story; `path` is relative to it. */
  files: z.array(z.object({ path: z.string(), code: z.string() })),
});

export type CompositionMetadata = z.infer<typeof compositionMetadataSchema>;

export const designSystemMetadataSchema = z.object({
  version: z.string(),
  generatedAt: z.string(),
  components: z.array(componentMetadataSchema),
  tokens: z.array(tokenCategorySchema),
  /** Icons from `@wallarm-org/design-system/icons`; optional — older DS versions lack it. */
  icons: z.array(iconMetadataSchema).optional(),
  /** Optional: metadata from a DS build before `./recipes` existed has none. */
  recipes: z.array(recipeMetadataSchema).optional(),
  compositions: z.array(compositionMetadataSchema).optional(),
});

export type DesignSystemMetadata = z.infer<typeof designSystemMetadataSchema>;

export const guidelineStorySchema = z.object({
  /** Story export name, e.g. `Default`, `NoResults`. */
  name: z.string(),
  /** Paste-ready source: public imports plus the story function. */
  code: z.string(),
  description: z.string().optional(),
});

export type GuidelineStory = z.infer<typeof guidelineStorySchema>;

export const guidelineKindSchema = z.enum(['foundation', 'pattern', 'template']);

export type GuidelineKind = z.infer<typeof guidelineKindSchema>;

export const guidelineSchema = z.object({
  /** `foundations/spacing` | `patterns/entity-table` | `templates/security-dashboard`. */
  slug: z.string(),
  kind: guidelineKindSchema,
  title: z.string(),
  description: z.string(),
  components: z.array(z.string()),
  keywords: z.array(z.string()),
  order: z.number(),
  /** Body without frontmatter; a pattern's or template's ```story refs are resolved to `tsx story=<Name>` code fences. */
  markdown: z.string(),
  sections: z.array(guidelineSectionSchema),
  /**
   * Live stories of a pattern or template (`src/guidelines/<patterns|templates>/<slug>.stories.tsx`,
   * Storybook `Patterns/<title>` | `Templates/<title>`), in file order. Absent in older design-system versions.
   */
  stories: z.array(guidelineStorySchema).optional(),
});

export type Guideline = z.infer<typeof guidelineSchema>;

/** How a table column takes width: one width, a narrow range, or the leftover space up to `max`. */
export const attributeGrowSchema = z.enum(['fixed', 'content', 'grow']);

export type AttributeGrow = z.infer<typeof attributeGrowSchema>;

/** The editor of a value that is edited in place. */
export const attributeEditSchema = z.enum([
  'InlineEditInput',
  'InlineEditNumber',
  'InlineEditTextarea',
  'InlineEditSelect',
  'InlineEditSelect multiple',
  'InlineEditDate',
  'InlineEditDateTime',
  'InlineEditTime',
  'Switch',
]);

export type AttributeEdit = z.infer<typeof attributeEditSchema>;

/** One attribute of the table catalog (`src/guidelines/attributes.json`): one attribute, one look. */
export const attributeSchema = z.object({
  /** Stable kebab-case key, e.g. `status`, `ip`, `recency`. */
  id: z.string(),
  group: z.string(),
  name: z.string(),
  /** Other words a column of this kind goes by: "last seen", "created by". */
  aliases: z.array(z.string()),
  /** The cell as JSX, public API only. */
  cell: z.string(),
  /** Column width in px: `size` is the recommended one. */
  width: z.object({ min: z.number(), size: z.number(), max: z.number() }),
  grow: attributeGrowSchema,
  /** Numbers align right on their own; set only for composed numeric cells. */
  align: z.literal('right').optional(),
  /** What the cell shows when the attribute holds several values. */
  many: z.string().optional(),
  note: z.string().optional(),
  /** The value outside a table (an `Attribute` row, a card) when it differs from the cell. */
  detail: z.string().optional(),
  detailNote: z.string().optional(),
  /** What edits the value in place: an `InlineEdit` editor, or `Switch`. Absent: never edited in place. */
  edit: attributeEditSchema.optional(),
  editNote: z.string().optional(),
  /** Lives in a table only: an order number, a row action. */
  tableOnly: z.boolean().optional(),
});

export type Attribute = z.infer<typeof attributeSchema>;

/** One word of the status vocabulary: one word a state, one color a meaning. */
export const statusWordSchema = z.object({
  label: z.string(),
  /** A `Badge` color. */
  color: z.string(),
  /** The leading mark: the dot, or an icon when a person must act. */
  mark: z.enum(['dot', 'icon']),
  meaning: z.string(),
  /** Words this one is used instead of. */
  replaces: z.array(z.string()),
});

export type StatusWord = z.infer<typeof statusWordSchema>;

export const attributeCatalogSchema = z.object({
  attributes: z.array(attributeSchema),
  statuses: z.array(statusWordSchema),
});

export type AttributeCatalog = z.infer<typeof attributeCatalogSchema>;

export const guidelinesMetadataSchema = z.object({
  version: z.string(),
  /** Contents of `src/guidelines/rules.md` — the agent digest. */
  rules: z.string(),
  guidelines: z.array(guidelineSchema),
  /** The table attribute catalog. Absent in older design-system versions. */
  attributes: z.array(attributeSchema).optional(),
  /** The status vocabulary. Absent in older design-system versions. */
  statuses: z.array(statusWordSchema).optional(),
});

export type GuidelinesMetadata = z.infer<typeof guidelinesMetadataSchema>;

/** A React part of a behaviors primitive: its component, `data-slot`, role and the states it writes. */
export const behaviorPartSchema = z.object({
  slot: z.string(),
  component: z.string(),
  dataSlot: z.string(),
  role: z.string().optional(),
  states: z.array(z.string()),
  vars: z.array(z.string()),
});

const stabilitySchema = z.enum(['stable', 'experimental']);

/** One primitive of `@wallarm-org/behaviors` (`behaviors.json` `primitives[]`). @experimental */
export const primitiveDocSchema = z.object({
  name: z.string(),
  summary: z.string(),
  stability: stabilitySchema,
  example: z.string().optional(),
  options: z.array(z.object({ name: z.string(), kind: z.string().optional(), doc: z.string() })),
  api: z.array(z.object({ name: z.string(), doc: z.string() })),
  reasons: z.array(z.string()),
  parts: z.array(behaviorPartSchema),
  agent: z
    .object({
      actions: z.array(z.string()),
      closed: z.boolean(),
      reveals: z.boolean(),
      secret: z.boolean(),
    })
    .optional(),
  /** What the tests of its React parts check, by their titles; a `*` is any text. */
  guarantees: z.array(z.string()).optional(),
});

export type PrimitiveDoc = z.infer<typeof primitiveDocSchema>;

/** One module of `@wallarm-org/behaviors` and its exports (`behaviors.json` `behaviors[]`). @experimental */
export const behaviorDocSchema = z.object({
  name: z.string(),
  file: z.string(),
  summary: z.string(),
  exports: z.array(
    z.object({
      name: z.string(),
      kind: z.string(),
      signature: z.string(),
      /** An interface's own members, each as it is declared. */
      members: z.array(z.object({ signature: z.string(), doc: z.string() })).optional(),
      doc: z.string(),
      stability: stabilitySchema,
      /** The package entry it is imported from, like `./react`. */
      entry: z.string(),
    }),
  ),
});

export type BehaviorDoc = z.infer<typeof behaviorDocSchema>;

/** `@wallarm-org/behaviors/dist/metadata/behaviors.json`. @experimental */
export const behaviorsMetadataSchema = z.object({
  version: z.string(),
  primitives: z.array(primitiveDocSchema),
  behaviors: z.array(behaviorDocSchema),
  /** Hand-written guides; `text` is the Markdown after the `# ` title. */
  guides: z.array(z.object({ topic: z.string(), title: z.string(), text: z.string() })),
  /** JSON Schemas of `ListData` and `MenuData`. */
  schemas: z.object({
    listData: z.record(z.string(), z.unknown()),
    menuData: z.record(z.string(), z.unknown()),
  }),
});

export type BehaviorsMetadata = z.infer<typeof behaviorsMetadataSchema>;
