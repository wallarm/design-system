import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
// Fallback digest for design-system versions that predate guidelines.json.
import bundledRules from '../../design-system/src/guidelines/rules.md?raw';
import { createServer } from './server';

async function main() {
  // All non-protocol output goes to stderr (critical for stdio transport)
  // biome-ignore lint/suspicious/noConsole: stderr is the server's log channel; stdout is the protocol
  const log = (...args: unknown[]) => console.error('[wallarm-ds-mcp]', ...args);
  const server = await createServer({ bundledRules, log });
  const transport = new StdioServerTransport();
  await server.connect(transport);
  log('MCP server started on stdio');
}

main().catch(err => {
  // biome-ignore lint/suspicious/noConsole: stderr is the server's log channel; stdout is the protocol
  console.error('[wallarm-ds-mcp] Fatal error:', err.message);
  process.exit(1);
});
