import { McpServer, ResourceTemplate } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
// Fallback digest for design-system versions that predate guidelines.json.
import bundledRules from '../../design-system/src/guidelines/rules.md?raw';
import { describeSource, loadBundledGuidelines, loadGuidelines, loadMetadata } from './metadata';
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

async function main() {
  // All non-protocol output goes to stderr (critical for stdio transport)
  // biome-ignore lint/suspicious/noConsole: stderr is the server's log channel; stdout is the protocol
  const log = (...args: unknown[]) => console.error('[wallarm-ds-mcp]', ...args);

  log('Loading metadata...');
  const { metadata, metadataPath, source } = await loadMetadata();
  const sourceLine = describeSource(source, metadata.version);
  // An installed design system without guidelines.json falls back to the bundled snapshot,
  // so the instructions' "read the pattern with get_guideline" stays answerable.
  let guidelines = loadGuidelines(metadataPath);
  let guidelinesSource = '';
  if (!guidelines && source.kind === 'installed') {
    guidelines = loadBundledGuidelines();
    if (guidelines)
      guidelinesSource = `\n\n_Guidelines: bundled snapshot v${guidelines.version} — your installed @wallarm-org/design-system v${metadata.version} ships no guidelines.json._`;
  }
  log(sourceLine, `(${metadataPath})`);
  log(
    `Loaded v${metadata.version}: ${metadata.components.length} components, ${metadata.tokens.length} token categories, ${guidelines ? `${guidelines.guidelines.length} guidelines` : 'no guidelines.json (bundled rules)'}`,
  );
  const noGuidelines = `Guidelines are not available: @wallarm-org/design-system v${metadata.version} ships no guidelines.json. Upgrade the design system to get foundations and patterns.`;

  const server = new McpServer(
    { name: 'wallarm-design-system', version: metadata.version },
    {
      instructions: `${buildInstructions(guidelines?.rules ?? bundledRules, sourceLine)}${guidelinesSource}`,
    },
  );

  // ── Tools ──

  // Every tool only reads bundled metadata: clients may call them without asking.
  const READ_ONLY = { readOnlyHint: true, openWorldHint: false } as const;

  const notFound = (name: string) => {
    const suggestion = searchComponents(metadata, name).slice(0, 3);
    const hint =
      suggestion.length > 0 ? `\n\nDid you mean: ${suggestion.map(s => s.name).join(', ')}?` : '';
    return { content: [{ type: 'text' as const, text: `Component "${name}" not found.${hint}` }] };
  };

  server.registerTool(
    'search_component',
    {
      description:
        'Call it before writing a component or a pattern yourself. Use when you need a UI element and do not know which DS component provides it (e.g. "modal", "date picker", "empty state", "sidebar") or want an example of a pattern ("table with row selection", "controlled dialog"). Word-based search over names, descriptions, prop names, variants and common aliases; returns up to 10 components, weak matches dropped, then up to 5 matching examples to open with `get_example`.',
      inputSchema: {
        query: z
          .string()
          .describe(
            'What you need — a component name, a UI concept ("toast", "dropdown"), a pattern ("infinite scroll") or a prop name',
          ),
      },
      annotations: READ_ONLY,
    },
    async ({ query }) => ({
      content: [{ type: 'text', text: formatSearchResults(metadata, query) }],
    }),
  );

  server.registerTool(
    'get_component',
    {
      description:
        "Use when you know the component and need its API before writing code. Without `section` returns an overview: description, best practices (when to use it and what instead), import, props, variants, sub-component names, example names, usage docs and related guidelines. Pass `section` for full detail: 'props', 'subcomponents', 'examples', 'guide' (the component guide: about, anatomy, content, accessibility, related; Do / Don't pairs with code) or one of its sections as 'guide/<id>', 'docs/<Name>' or a sub-component name (e.g. 'TableColumnMenu'). Long sections are paginated — pass `page`.",
      inputSchema: {
        name: z
          .string()
          .describe('Component name (case-insensitive), e.g. "Button", "Alert", "Select"'),
        section: z
          .string()
          .optional()
          .describe(
            "Omit for the overview; or 'props', 'subcomponents', 'examples', 'guide', 'guide/<id>' (e.g. 'guide/accessibility'), 'docs/<Name>', or a sub-component name",
          ),
        page: z.number().int().min(1).optional().describe('Page of a paginated response, from 1'),
      },
      annotations: READ_ONLY,
    },
    async ({ name, section, page }) => {
      const text = getComponentText(metadata, name, {
        section,
        page,
        guidelines,
        source: sourceLine,
      });
      if (text === undefined) return notFound(name);
      return { content: [{ type: 'text', text }] };
    },
  );

  server.registerTool(
    'get_example',
    {
      description:
        'Use when you want working code for one usage of a component — copy the pattern instead of guessing composition. Example names come from the `get_component` overview; close names are matched, and a miss lists every example.',
      inputSchema: {
        component: z.string().describe('Component name, e.g. "Table", "LineChart"'),
        example: z
          .string()
          .describe(
            'Example name from get_component, e.g. "WithPagination" or "InlineCodeSnippet/Default"',
          ),
        page: z.number().int().min(1).optional().describe('Page of a paginated response, from 1'),
      },
      annotations: READ_ONLY,
    },
    async ({ component: name, example, page }) => {
      const component =
        getComponent(metadata, name) ?? findSubComponentOwner(metadata, name)?.component;
      if (!component) return notFound(name);
      return { content: [{ type: 'text', text: getExampleText(component, example, page) }] };
    },
  );

  server.registerTool(
    'search_token',
    {
      description:
        'Use when styling needs a colour, spacing, radius, shadow or type value — find the token and the Tailwind class to write (e.g. "text-primary", "surface", "spacing-8", "#ff6633", "bg-bg-surface-2"). Returns up to 20 tokens with value and utility classes.',
      inputSchema: {
        query: z
          .string()
          .describe(
            'Search query — token name (e.g. "spacing-8"), value (e.g. "#ff6633"), or category (e.g. "colors-primary")',
          ),
      },
      annotations: READ_ONLY,
    },
    async ({ query }) => {
      const results = searchTokens(metadata, query);
      if (results.length === 0) {
        return { content: [{ type: 'text', text: `No tokens found for "${query}"` }] };
      }
      const text = results
        .slice(0, 20)
        .map(r => {
          const utilities =
            r.utilities.length > 0 ? ` → ${r.utilities.map(u => `\`${u}\``).join(' ')}` : '';
          return `- \`${r.name}\`: \`${r.value}\`${utilities}  _(${r.category})_`;
        })
        .join('\n');
      return { content: [{ type: 'text', text }] };
    },
  );

  server.registerTool(
    'get_token_category',
    {
      description:
        'Use when you need the whole scale of one token category (e.g. all spacing steps, all semantic colours) with values and Tailwind classes. Large categories are paginated — pass `page`.',
      inputSchema: {
        name: z
          .string()
          .describe('Category name (case-insensitive), e.g. "spacing", "colors-primary", "shadow"'),
        page: z.number().int().min(1).optional().describe('Page of a paginated response, from 1'),
      },
      annotations: READ_ONLY,
    },
    async ({ name, page = 1 }) => {
      const category = getTokenCategory(metadata, name);
      if (!category) {
        const categories = metadata.tokens.map(c => c.name);
        return {
          content: [
            {
              type: 'text',
              text: `Category "${name}" not found.\n\nAvailable categories: ${categories.join(', ')}`,
            },
          ],
        };
      }
      const text = paginate(
        formatTokenCategory(category),
        page,
        next => `\`{ name: '${category.name}', page: ${next} }\``,
      );
      return { content: [{ type: 'text', text }] };
    },
  );

  server.registerTool(
    'search_icon',
    {
      description:
        'Use when a button, menu item or status needs an icon — find the DS icon instead of inlining an SVG or adding an icon library. Search by what the glyph draws ("trash", "arrow up right", "shield"), by the action ("delete", "close", "edit") or by category ("security"); returns up to 20 icons with the import.',
      inputSchema: {
        query: z
          .string()
          .describe('What the icon shows or does, e.g. "delete", "chevron down", "user"'),
      },
      annotations: READ_ONLY,
    },
    async ({ query }) => ({
      content: [{ type: 'text', text: formatIconResults(metadata, query) }],
    }),
  );

  server.registerTool(
    'list_guidelines',
    {
      description:
        'Use when starting a screen or flow, or unsure about spacing, colour or typography rules — lists foundations, patterns and templates (complete example screens) with slug, title, description and components.',
      inputSchema: {
        kind: z
          .enum(['foundation', 'pattern', 'template'])
          .optional()
          .describe('Only list one kind; omit for all'),
      },
      annotations: READ_ONLY,
    },
    async ({ kind }) => ({
      content: [
        {
          type: 'text',
          text: guidelines
            ? `${formatGuidelineList(listGuidelines(guidelines, kind))}${guidelinesSource}`
            : noGuidelines,
        },
      ],
    }),
  );

  server.registerTool(
    'get_guideline',
    {
      description:
        "Use when composing a screen (read the matching pattern first) or applying a foundation — returns the guideline as markdown. Pass `section` to get one section only; `section: 'stories'` returns a pattern's or template's full live-story code (paginated — pass `page`).",
      inputSchema: {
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
      },
      annotations: READ_ONLY,
    },
    async ({ slug, section, page }) => ({
      content: [
        {
          type: 'text',
          text: guidelines
            ? `${getGuidelineText(guidelines, slug, section, page)}${guidelinesSource}`
            : noGuidelines,
        },
      ],
    }),
  );

  server.registerTool(
    'get_attribute_display',
    {
      description:
        'Use before writing a table column, a cell or an Attribute row — returns the one cell the design system uses for that attribute (status, IP, last seen, roles, ID, count, …) as JSX, with its column width, how it grows, what it shows for several values and for none, how it looks outside a table (an Attribute row, a card) and which editor edits it in place. Pass the column name; omit it to list the catalog. For `status` it also returns the status vocabulary.',
      inputSchema: {
        attribute: z
          .string()
          .optional()
          .describe('The column or attribute name, e.g. "status", "last seen", "created by", "IP"'),
      },
      annotations: READ_ONLY,
    },
    async ({ attribute }) => ({
      content: [
        {
          type: 'text',
          text: guidelines
            ? `${getAttributeDisplayText(guidelines, attribute)}${guidelinesSource}`
            : noGuidelines,
        },
      ],
    }),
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

  // ── Start ──

  const transport = new StdioServerTransport();
  await server.connect(transport);
  log('MCP server started on stdio');
}

main().catch(err => {
  // biome-ignore lint/suspicious/noConsole: stderr is the server's log channel; stdout is the protocol
  console.error('[wallarm-ds-mcp] Fatal error:', err.message);
  process.exit(1);
});
