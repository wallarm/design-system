import { McpServer, ResourceTemplate } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { DesignSystemMetadata, GuidelinesMetadata } from '@wallarm-org/mcp-core';
import { z } from 'zod';

import { getComponentListContent } from './resources/components';
import { getTokensContent } from './resources/tokens';
import { getAttributeDisplayText } from './tools/attributes';
import { paginate } from './tools/format';
import { findSubComponentOwner, getComponent, getComponentText } from './tools/get-component';
import { getExampleText } from './tools/get-example';
import { formatTokenCategory, getTokenCategory } from './tools/get-token-category';
import {
  buildInstructions,
  formatGuidelineList,
  getGuidelineText,
  listGuidelines,
} from './tools/guidelines';
import { formatSearchResults, searchComponents } from './tools/search-component';
import { formatIconResults } from './tools/search-icon';
import { searchTokens } from './tools/search-token';

export interface ServerOptions {
  metadata: DesignSystemMetadata;
  guidelines?: GuidelinesMetadata;
  /** Rules digest for the instructions when there are no guidelines (the bundled rules.md). */
  fallbackRules: string;
  /** One line naming where the metadata came from (describeSource). */
  sourceLine: string;
  /** Appended to guideline answers when they come from the bundled snapshot. */
  guidelinesSource?: string;
}

/** The server with every tool and resource registered, not yet connected to a transport. */
export function createServer({
  metadata,
  guidelines,
  fallbackRules,
  sourceLine,
  guidelinesSource = '',
}: ServerOptions): McpServer {
  const noGuidelines = `Guidelines are not available: @wallarm-org/design-system v${metadata.version} ships no guidelines.json. Upgrade the design system to get foundations and patterns.`;

  const server = new McpServer(
    { name: 'wallarm-design-system', version: metadata.version },
    {
      instructions: `${buildInstructions(guidelines?.rules ?? fallbackRules, sourceLine)}${guidelinesSource}`,
    },
  );

  // ── Tools ──

  // Every tool only reads bundled metadata: clients may call them without asking.
  const READ_ONLY = { readOnlyHint: true, openWorldHint: false } as const;

  // A lookup that found nothing says so with isError, so the agent tells a miss from an answer.
  // Searches that match nothing are answers, not errors.
  const MISS = /^(Component|Example|Guideline|Section|Category) "[^"]*" not found/;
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
        'Use when you want working code for one usage of a component — copy the pattern instead of guessing composition. Example names come from the `get_component` overview; close names are matched, and a miss lists every example.',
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
      const component =
        getComponent(metadata, name) ?? findSubComponentOwner(metadata, name)?.component;
      if (!component) return notFound(name);
      return reply(getExampleText(component, example, page));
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

  return server;
}
