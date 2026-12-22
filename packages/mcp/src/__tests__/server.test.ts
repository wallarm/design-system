import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { afterAll, beforeAll, describe, expect, it } from '@rstest/core';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type { DesignSystemMetadata, GuidelinesMetadata } from '@wallarm-org/mcp-core';
import { createServer } from '../server';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const readFixture = <T>(name: string): T =>
  JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', name), 'utf-8'));

/**
 * One valid call per advertised tool. A tool registered without a case here fails the
 * "covers every tool" test, so a new tool cannot ship without an end-to-end call.
 */
const CASES: Record<string, Record<string, unknown>> = {
  search_component: { query: 'button' },
  get_component: { name: 'Button' },
  get_example: { component: 'Button', example: 'Basic' },
  search_token: { query: 'spacing' },
  get_token_category: { name: 'spacing' },
  search_icon: { query: 'trash' },
  list_guidelines: {},
  get_guideline: { slug: 'foundations/spacing' },
  get_attribute_display: {},
};

// callTool's result type also allows the legacy `{ toolResult }` shape, which has no content.
const textOf = (result: Record<string, unknown>) =>
  ((result.content ?? []) as { text?: string }[]).map(part => part.text ?? '').join('\n');

describe('MCP server over the protocol', () => {
  const client = new Client({ name: 'server-test', version: '0.0.0' });

  beforeAll(async () => {
    const server = createServer({
      metadata: readFixture<DesignSystemMetadata>('components.json'),
      guidelines: readFixture<GuidelinesMetadata>('guidelines.json'),
      fallbackRules: '',
      sourceLine: 'Source: test fixtures',
    });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
  });

  afterAll(() => client.close());

  it('covers every advertised tool, and nothing else', async () => {
    const { tools } = await client.listTools();
    expect(tools.map(t => t.name).sort()).toEqual(Object.keys(CASES).sort());
  });

  it('marks every tool read-only and closed-world', async () => {
    const { tools } = await client.listTools();
    for (const tool of tools) {
      expect(tool.annotations, tool.name).toMatchObject({
        readOnlyHint: true,
        openWorldHint: false,
      });
    }
  });

  it.each(Object.entries(CASES))('%s answers a valid call', async (name, args) => {
    const result = await client.callTool({ name, arguments: args });
    expect(result.isError, textOf(result)).toBeFalsy();
    expect(textOf(result).trim()).not.toBe('');
  });

  it('rejects a call without a required argument before running the tool', async () => {
    const result = await client.callTool({ name: 'get_example', arguments: { name: 'Button' } });
    expect(result.isError).toBe(true);
    expect(textOf(result)).toMatch(/validation/i);
  });

  it('serves the instructions and every resource', async () => {
    expect(client.getInstructions()).toContain('search_component');
    const { resources } = await client.listResources();
    for (const { uri } of [...resources, { uri: 'ds://components/Button' }]) {
      const { contents } = await client.readResource({ uri });
      const [first] = contents;
      expect(first && 'text' in first ? first.text : '', uri).not.toBe('');
    }
  });
});
