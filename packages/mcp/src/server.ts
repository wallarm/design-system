import { McpServer, ResourceTemplate } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { DesignSystemMetadata, GuidelinesMetadata } from '@wallarm-org/mcp-core';
import { z } from 'zod';

import { behaviorsIndex, describeBehaviorsSource, type LoadedBehaviors } from './behaviors';
import { getComponentListContent } from './resources/components';
import { getTokensContent } from './resources/tokens';
import { getAttributeDisplayText } from './tools/attributes';
import { getBehaviorsGuideText } from './tools/behaviors-guide';
import { checkComponentText } from './tools/check-component';
import { contrastText } from './tools/check-contrast';
import { paginate } from './tools/format';
import { getBehaviorText } from './tools/get-behavior';
import { findSubComponentOwner, getComponent, getComponentText } from './tools/get-component';
import { getExampleText } from './tools/get-example';
import { getGuaranteesText } from './tools/get-guarantees';
import { getPrimitiveText, PRIMITIVE_SECTIONS } from './tools/get-primitive';
import { getRecipeText } from './tools/get-recipe';
import { formatTokenCategory, getTokenCategory } from './tools/get-token-category';
import {
  buildInstructions,
  formatGuidelineList,
  getGuidelineText,
  listGuidelines,
} from './tools/guidelines';
import { formatSearchResults, searchComponents } from './tools/search-component';
import { formatIconResults } from './tools/search-icon';
import { searchPrimitives } from './tools/search-primitive';
import { searchTokens } from './tools/search-token';

const COMPOSITIONS_HINT =
  " `component: 'compositions'`: whole components built on @wallarm-org/behaviors and DS recipes.";

export interface ServerOptions {
  metadata: DesignSystemMetadata;
  guidelines?: GuidelinesMetadata;
  /** Rules digest for the instructions when there are no guidelines (the bundled rules.md). */
  fallbackRules: string;
  /** One line naming where the metadata came from (describeSource). */
  sourceLine: string;
  /** Appended to guideline answers when they come from the bundled snapshot. */
  guidelinesSource?: string;
  /** @wallarm-org/behaviors metadata; without it the behaviors tools are not registered. */
  behaviors?: LoadedBehaviors | null;
}

/** The server with every tool and resource registered, not yet connected to a transport. */
export function createServer({
  metadata,
  guidelines,
  fallbackRules,
  sourceLine,
  guidelinesSource = '',
  behaviors,
}: ServerOptions): McpServer {
  const behaviorsSource = behaviors
    ? describeBehaviorsSource(behaviors.source, behaviors.metadata.version)
    : '';
  const noGuidelines = `Guidelines are not available: @wallarm-org/design-system v${metadata.version} ships no guidelines.json. Upgrade the design system to get foundations and patterns.`;

  const server = new McpServer(
    { name: 'wallarm-design-system', version: metadata.version },
    {
      instructions: `${buildInstructions(guidelines?.rules ?? fallbackRules, sourceLine, Boolean(behaviors))}${guidelinesSource}`,
    },
  );

  // ── Tools ──

  // Every tool only reads bundled metadata: clients may call them without asking.
  const READ_ONLY = { readOnlyHint: true, openWorldHint: false } as const;

  // A lookup that found nothing says so with isError, so the agent tells a miss from an answer.
  // Searches that match nothing are answers, not errors.
  const MISS =
    /^(Component|Example|Guideline|Section|Category|Primitive|Behavior|Recipe|Topic|Token) "[^"]*" not found/;
  const reply = (text: string) => ({
    content: [{ type: 'text' as const, text }],
    ...(MISS.test(text) && { isError: true }),
  });

  const notFound = (name: string) => {
    const suggestion = searchComponents(metadata, name).slice(0, 3);
    const hint =
      suggestion.length > 0 ? `\n\nDid you mean: ${suggestion.map(s => s.name).join(', ')}?` : '';
    return reply(`Component "${name}" not found.${hint}`);
  };

  server.registerTool(
    'search_component',
    {
      description:
        'Find the DS component for a UI need ("modal", "date picker", "empty state") or an example of a pattern ("table with row selection"). Call it before building a component yourself. Returns up to 10 components and 5 examples.',
      inputSchema: z.strictObject({
        query: z
          .string()
          .describe(
            'What you need — a component name, a UI concept ("toast", "dropdown"), a pattern ("infinite scroll") or a prop name',
          ),
      }),
      annotations: READ_ONLY,
    },
    async ({ query }) => reply(formatSearchResults(metadata, query)),
  );

  server.registerTool(
    'get_component',
    {
      description:
        "Get a component's API before writing code. Without `section`: an overview with import, props, variants, best practices and example names. Pass `section` for full props, sub-components, examples or the guide.",
      inputSchema: z.strictObject({
        component: z
          .string()
          .describe(
            'Component or sub-component name (case-insensitive), e.g. "Button", "Select", "PageHeader"',
          ),
        section: z
          .string()
          .optional()
          .describe(
            "Omit for the overview; or 'props', 'subcomponents', 'examples', 'guide', 'guide/<id>' (e.g. 'guide/accessibility'), 'docs/<Name>', or a sub-component name",
          ),
        page: z.number().int().min(1).optional().describe('Page of a paginated response, from 1'),
      }),
      annotations: READ_ONLY,
    },
    async ({ component: name, section, page }) => {
      const text = getComponentText(metadata, name, {
        section,
        page,
        guidelines,
        source: sourceLine,
      });
      if (text === undefined) return notFound(name);
      return reply(text);
    },
  );

  server.registerTool(
    'get_example',
    {
      description:
        `Working code for one usage of a component: copy it instead of guessing composition. Example names come from the \`get_component\` overview; a miss lists them.${behaviors ? COMPOSITIONS_HINT : ''}`,
      inputSchema: z.strictObject({
        component: z.string().describe('Component name, e.g. "Table", "LineChart"'),
        example: z
          .string()
          .describe(
            'Example name from get_component, e.g. "WithPagination" or "InlineCodeSnippet/Default"',
          ),
        page: z.number().int().min(1).optional().describe('Page of a paginated response, from 1'),
      }),
      annotations: READ_ONLY,
    },
    async ({ component: name, example, page }) => {
      // Compositions import behaviors, so they are offered only with it (R366).
      if (behaviors && name.toLowerCase() === 'compositions') {
        const compositions = { name: 'compositions', examples: metadata.compositions ?? [] };
        return reply(getExampleText(compositions, example, page));
      }
      const component =
        getComponent(metadata, name) ?? findSubComponentOwner(metadata, name)?.component;
      if (!component) return notFound(name);
      return reply(getExampleText(component, example, page));
    },
  );

  server.registerTool(
    'get_component_guarantees',
    {
      description:
        'Use before adding your own handling of focus, keys or dismissal, or when unsure what a component does by itself: lists what its tests check, by their titles.',
      inputSchema: z.strictObject({
        component: z
          .string()
          .describe(
            behaviors
              ? 'Component or behaviors primitive, e.g. "Popover", "tokenInput"'
              : 'Component name, e.g. "Popover"',
          ),
        page: z.number().int().min(1).optional().describe('Page of a paginated response, from 1'),
      }),
      annotations: READ_ONLY,
    },
    async ({ component: name, page }) => {
      const text = getGuaranteesText(metadata, behaviors?.metadata, name, page);
      return text ? reply(text) : notFound(name);
    },
  );

  server.registerTool(
    'search_token',
    {
      description:
        'Find the design token and Tailwind class for a colour, spacing, radius, shadow or type value: by name, by words in any order ("text primary") or by value ("#ff6633"). Returns up to 20 tokens.',
      inputSchema: z.strictObject({
        query: z
          .string()
          .describe(
            'Search query — token name (e.g. "spacing-8"), value (e.g. "#ff6633"), or category (e.g. "colors-primary")',
          ),
      }),
      annotations: READ_ONLY,
    },
    async ({ query }) => {
      const results = searchTokens(metadata, query);
      if (results.length === 0) {
        return reply(`No tokens found for "${query}"`);
      }
      const text = results
        .slice(0, 20)
        .map(r => {
          const utilities =
            r.utilities.length > 0 ? ` → ${r.utilities.map(u => `\`${u}\``).join(' ')}` : '';
          return `- \`${r.name}\`: \`${r.value}\`${utilities}  _(${r.category})_`;
        })
        .join('\n');
      return reply(text);
    },
  );

  server.registerTool(
    'get_token_category',
    {
      description:
        'Use when you need the whole scale of one token category (e.g. all spacing steps, all semantic colours) with values and Tailwind classes. Large categories are paginated — pass `page`.',
      inputSchema: z.strictObject({
        name: z
          .string()
          .describe('Category name (case-insensitive), e.g. "spacing", "colors-primary", "shadow"'),
        page: z.number().int().min(1).optional().describe('Page of a paginated response, from 1'),
      }),
      annotations: READ_ONLY,
    },
    async ({ name, page = 1 }) => {
      const category = getTokenCategory(metadata, name);
      if (!category) {
        const categories = metadata.tokens.map(c => c.name);
        return reply(
          `Category "${name}" not found.\n\nAvailable categories: ${categories.join(', ')}`,
        );
      }
      const text = paginate(
        formatTokenCategory(category),
        page,
        next => `\`{ name: '${category.name}', page: ${next} }\``,
      );
      return reply(text);
    },
  );

  server.registerTool(
    'search_icon',
    {
      description:
        'Find a DS icon by what it draws ("trash", "arrow up right"), by the action ("delete", "close") or by category, instead of inlining an SVG or adding an icon library. Returns up to 20 icons with the import.',
      inputSchema: z.strictObject({
        query: z
          .string()
          .describe('What the icon shows or does, e.g. "delete", "chevron down", "user"'),
      }),
      annotations: READ_ONLY,
    },
    async ({ query }) => reply(formatIconResults(metadata, query)),
  );

  server.registerTool(
    'check_contrast',
    {
      description:
        'Use when you pair a text or icon color with a background yourself: returns the WCAG contrast ratio and whether it passes AA for text (4.5; icons and text from 24px need 3). Check both themes.',
      inputSchema: z.strictObject({
        foreground: z
          .string()
          .describe('Token, Tailwind class or hex, e.g. "text-text-warning", "#bb4d00"'),
        background: z
          .string()
          .describe(
            'The same, e.g. "bg-bg-surface-2"; a half-transparent one is put on the default surface first',
          ),
        theme: z.enum(['light', 'dark']).optional().describe('Defaults to light'),
      }),
      annotations: READ_ONLY,
    },
    async ({ foreground, background, theme }) =>
      reply(contrastText(metadata, foreground, background, theme)),
  );

  server.registerTool(
    'list_guidelines',
    {
      description:
        'Use when starting a screen or flow, or unsure about spacing, colour or typography rules — lists foundations, patterns and templates (complete example screens) with slug, title, description and components.',
      inputSchema: z.strictObject({
        kind: z
          .enum(['foundation', 'pattern', 'template'])
          .optional()
          .describe('Only list one kind; omit for all'),
      }),
      annotations: READ_ONLY,
    },
    async ({ kind }) =>
      reply(
        guidelines
          ? `${formatGuidelineList(listGuidelines(guidelines, kind))}${guidelinesSource}`
          : noGuidelines,
      ),
  );

  server.registerTool(
    'get_guideline',
    {
      description:
        "Read a guideline as markdown: the matching pattern before composing a screen, or a foundation. Pass `section` for one section; `section: 'stories'` returns a pattern's or template's full story code.",
      inputSchema: z.strictObject({
        slug: z
          .string()
          .describe(
            'Guideline slug from list_guidelines, e.g. "patterns/entity-table", "templates/security-dashboard" or "foundations/spacing"',
          ),
        section: z
          .string()
          .optional()
          .describe('Section id or heading, e.g. "rules", "examples", "states", "stories"'),
        page: z.number().int().min(1).optional().describe('Page of a paginated response, from 1'),
      }),
      annotations: READ_ONLY,
    },
    async ({ slug, section, page }) =>
      reply(
        guidelines
          ? `${getGuidelineText(guidelines, slug, section, page)}${guidelinesSource}`
          : noGuidelines,
      ),
  );

  server.registerTool(
    'get_recipe',
    {
      description:
        'Use when styling a component built on behaviors so it looks like the DS: a recipe from `@wallarm-org/design-system/recipes` (the class strings DS components use) with import, variants and defaults. Omit `name` for the list.',
      inputSchema: z.strictObject({
        name: z
          .string()
          .optional()
          .describe('Recipe name, e.g. "menuItemRecipe", "surfaceClasses"'),
      }),
      annotations: READ_ONLY,
    },
    async ({ name }) => reply(`${getRecipeText(metadata.recipes, name)}\n\n${sourceLine}`),
  );

  if (behaviors) {
    // ── Behaviors (components the DS lacks) ──

    const behaviorsReply = (text: string) => reply(`${text}\n\n${behaviorsSource}`);

    server.registerTool(
      'search_primitive',
      {
        description:
          'Use when the DS has no component for what you need (a rating, a transfer list): finds the @wallarm-org/behaviors primitive to build it on, or the behaviors (drag, roving focus, virtual lists) to build from.',
        inputSchema: z.strictObject({
          query: z.string().describe('What you need, e.g. "tab list", "combobox", "date input"'),
        }),
        annotations: READ_ONLY,
      },
      async ({ query }) => {
        const results = searchPrimitives(behaviors.metadata, query).slice(0, 10);
        return behaviorsReply(
          results.length === 0
            ? `No primitives found for "${query}". Read \`ds://behaviors\` for the list.`
            : results
                .map(r => `- **${r.name}**${r.kind ? ' (get_behavior)' : ''} — ${r.summary}`)
                .join('\n'),
        );
      },
    );

    server.registerTool(
      'get_primitive',
      {
        description:
          "Use before building on a behaviors primitive: its imports, React parts, options, API, reasons and agent actions; `section` picks one. `name: 'list-data' | 'menu-data'` with `section: 'schema'` gives that JSON Schema.",
        inputSchema: z.strictObject({
          name: z
            .string()
            .describe('Primitive name, e.g. "listbox", "tabs", or "list-data" / "menu-data"'),
          section: z.enum(PRIMITIVE_SECTIONS).optional().describe('Omit for the overview'),
          page: z.number().int().min(1).optional().describe('Page of a paginated response, from 1'),
        }),
        annotations: READ_ONLY,
      },
      async ({ name, section, page }) =>
        behaviorsReply(getPrimitiveText(behaviors.metadata, name, section, page)),
    );

    server.registerTool(
      'get_behavior',
      {
        description:
          'Use before calling a behavior (`createRovingFocus`, `useVirtualizer`, `shortcuts`): its exports with their signatures and the entry they are imported from.',
        inputSchema: z.strictObject({
          name: z
            .string()
            .describe('Behavior name from search_primitive, e.g. "layers", or one of its exports'),
          page: z.number().int().min(1).optional().describe('Page of a paginated response, from 1'),
        }),
        annotations: READ_ONLY,
      },
      async ({ name, page }) => behaviorsReply(getBehaviorText(behaviors.metadata, name, page)),
    );

    server.registerTool(
      'get_behaviors_guide',
      {
        description:
          'Use when building a component the DS lacks: the wallarm-ui skill (`skill`, `skill/<reference>`) and the behaviors guides (define-a-primitive, build-a-component, testing, agents, …). Omit `topic` for the list.',
        inputSchema: z.strictObject({
          topic: z
            .string()
            .optional()
            .describe('Start with "skill"; e.g. "skill/create-component", "build-a-component"'),
          page: z.number().int().min(1).optional().describe('Page of a paginated response, from 1'),
        }),
        annotations: READ_ONLY,
      },
      async ({ topic, page }) =>
        behaviorsReply(
          getBehaviorsGuideText(behaviors.metadata.guides, behaviors.skill, topic, page),
        ),
    );

    server.registerTool(
      'check_component',
      {
        description:
          'Use once a component built on behaviors is written: its checklist (names, test ids, analytics, ARIA, right to left, compound parts), a `checkComponent` test and the command to run in your repo. It runs nothing.',
        inputSchema: z.strictObject({
          path: z
            .string()
            .describe('The component file or folder, e.g. "src/components/Rating/Rating.tsx"'),
          repo: z
            .enum(['consumer', 'design-system'])
            .describe("'design-system' inside the Wallarm design-system repo, else 'consumer'"),
        }),
        annotations: READ_ONLY,
      },
      async ({ path, repo }) => reply(checkComponentText(path, repo)),
    );
  }

  server.registerTool(
    'get_attribute_display',
    {
      description:
        'Get the standard cell for a table column or Attribute row (status, IP, last seen, roles, ID, …) as JSX, with its width, its look for several values, for none and outside a table, and its editor. Omit `attribute` for the catalog.',
      inputSchema: z.strictObject({
        attribute: z
          .string()
          .optional()
          .describe(
            'The column or attribute name, e.g. "status" (adds the status vocabulary), "last seen", "IP"',
          ),
      }),
      annotations: READ_ONLY,
    },
    async ({ attribute }) =>
      reply(
        guidelines
          ? `${getAttributeDisplayText(guidelines, attribute)}${guidelinesSource}`
          : noGuidelines,
      ),
  );

  // ── Resources ──

  server.registerResource(
    'component-list',
    'ds://components',
    {
      description: 'List of all Wallarm Design System components with import paths',
      mimeType: 'text/markdown',
    },
    async () => ({
      contents: [
        {
          uri: 'ds://components',
          text: getComponentListContent(metadata),
          mimeType: 'text/markdown',
        },
      ],
    }),
  );

  server.registerResource(
    'design-tokens',
    'ds://tokens',
    {
      description: 'All design tokens organized by category (colors, spacing, typography, etc.)',
      mimeType: 'text/markdown',
    },
    async () => ({
      contents: [
        { uri: 'ds://tokens', text: getTokensContent(metadata), mimeType: 'text/markdown' },
      ],
    }),
  );

  server.registerResource(
    'component-details',
    new ResourceTemplate('ds://components/{name}', { list: undefined }),
    { description: 'Detailed metadata for a specific component', mimeType: 'text/markdown' },
    async (uri, variables) => {
      const name = variables.name as string;
      const text = getComponentText(metadata, name, { guidelines, source: sourceLine });
      if (text === undefined) {
        return {
          contents: [
            { uri: uri.href, text: `Component "${name}" not found`, mimeType: 'text/plain' },
          ],
        };
      }
      return { contents: [{ uri: uri.href, text, mimeType: 'text/markdown' }] };
    },
  );

  if (behaviors) {
    server.registerResource(
      'behaviors-index',
      'ds://behaviors',
      {
        description:
          'Index of @wallarm-org/behaviors: primitives with summaries, guide topics and the two data schemas',
        mimeType: 'text/markdown',
      },
      async () => ({
        contents: [
          {
            uri: 'ds://behaviors',
            text: `${behaviorsIndex(behaviors)}\n\n${behaviorsSource}`,
            mimeType: 'text/markdown',
          },
        ],
      }),
    );
  }

  return server;
}
