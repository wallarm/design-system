import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { afterAll, beforeAll, describe, expect, it } from '@rstest/core';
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
  get_component: { component: 'Button' },
  get_example: { component: 'Button', example: 'Basic' },
  search_token: { query: 'spacing' },
  get_token_category: { name: 'spacing' },
  search_icon: { query: 'trash' },
  list_guidelines: {},
  get_guideline: { slug: 'foundations/spacing' },
  get_attribute_display: {},
  get_component_guarantees: { component: 'Popover' },
  check_contrast: { foreground: '#000000', background: '#ffffff' },
  get_recipe: {},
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

  // A description says what the tool does and when to pick it over its sibling; argument details
  // live in the schema. Long ones cost every session tokens before the first call.
  it('keeps every description within 250 characters', async () => {
    const { tools } = await client.listTools();
    for (const tool of tools) {
      expect(tool.description?.length ?? 0, tool.name).toBeLessThanOrEqual(250);
    }
  });

  it('names the component argument the same in every tool', async () => {
    const { tools } = await client.listTools();
    for (const name of ['get_component', 'get_example']) {
      const tool = tools.find(t => t.name === name);
      expect(Object.keys(tool?.inputSchema.properties ?? {}), name).toContain('component');
    }
  });

  it('advertises closed input schemas', async () => {
    const { tools } = await client.listTools();
    for (const tool of tools) {
      expect(tool.inputSchema.additionalProperties, tool.name).toBe(false);
    }
  });

  // A typo in an optional argument (`sections` for `section`) used to be dropped silently,
  // so the agent got a different answer than it asked for and never learned why.
  it.each(Object.entries(CASES))('%s rejects an unknown argument', async (name, args) => {
    const result = await client.callTool({ name, arguments: { ...args, sections: 'props' } });
    expect(result.isError).toBe(true);
    expect(textOf(result)).toContain('Unrecognized key');
  });

  it.each([
    ['get_component', { component: 'Nope' }],
    ['get_component', { component: 'Button', section: 'nope' }],
    ['get_example', { component: 'Nope', example: 'Basic' }],
    ['get_example', { component: 'Button', example: 'Nope' }],
    ['get_token_category', { name: 'nope' }],
    ['get_guideline', { slug: 'patterns/nope' }],
    ['get_guideline', { slug: 'foundations/spacing', section: 'nope' }],
  ])('%s flags a miss as an error: %j', async (name, args) => {
    const result = await client.callTool({ name, arguments: args });
    expect(result.isError, textOf(result)).toBe(true);
    expect(textOf(result)).toContain('not found');
  });

  it.each([
    ['search_component', { query: 'zzzz' }],
    ['search_token', { query: 'zzzz' }],
    ['search_icon', { query: 'zzzz' }],
  ])('%s answers an empty search without an error', async (name, args) => {
    const result = await client.callTool({ name, arguments: args });
    expect(result.isError).toBeFalsy();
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
