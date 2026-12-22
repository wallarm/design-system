import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';

// Fallback digest for design-system versions that predate guidelines.json.
import bundledRules from '../../design-system/src/guidelines/rules.md?raw';
import { describeSource, loadBundledGuidelines, loadGuidelines, loadMetadata } from './metadata';
import { createServer } from './server';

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
    if (guidelines) {
      guidelinesSource = `\n\n_Guidelines: bundled snapshot v${guidelines.version} — your installed @wallarm-org/design-system v${metadata.version} ships no guidelines.json._`;
    }
  }
  log(sourceLine, `(${metadataPath})`);
  log(
    `Loaded v${metadata.version}: ${metadata.components.length} components, ${metadata.tokens.length} token categories, ${guidelines ? `${guidelines.guidelines.length} guidelines` : 'no guidelines.json (bundled rules)'}`,
  );
  const server = createServer({
    metadata,
    guidelines,
    fallbackRules: bundledRules,
    sourceLine,
    guidelinesSource,
  });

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
