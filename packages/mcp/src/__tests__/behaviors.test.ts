import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { describe, expect, it } from '@rstest/core';
import {
  type BehaviorsMetadata,
  behaviorsMetadataSchema,
  type DesignSystemMetadata,
  type RecipeMetadata,
} from '@wallarm-org/mcp-core';

import { behaviorsIndex, loadBehaviors } from '../behaviors';
import { createServer } from '../server';
import { getBehaviorsGuideText } from '../tools/behaviors-guide';
import { checkComponentText } from '../tools/check-component';
import { getBehaviorText } from '../tools/get-behavior';
import { getGuaranteesText } from '../tools/get-guarantees';
import { getPrimitiveText } from '../tools/get-primitive';
import { getRecipeText } from '../tools/get-recipe';
import { BEHAVIORS_ROUTING } from '../tools/guidelines';
import { searchPrimitives } from '../tools/search-primitive';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BEHAVIORS_FIXTURE = path.join(__dirname, 'fixtures/behaviors.json');
const COMPONENTS_FIXTURE = path.join(__dirname, 'fixtures/components.json');
const metadata: BehaviorsMetadata = behaviorsMetadataSchema.parse(
  JSON.parse(fs.readFileSync(BEHAVIORS_FIXTURE, 'utf-8')),
);
const ds: DesignSystemMetadata = JSON.parse(fs.readFileSync(COMPONENTS_FIXTURE, 'utf-8'));
const noInstalled = async () => undefined;
// callTool's result type also allows the legacy `{ toolResult }` shape, which has no content.
const textOf = (result: Record<string, unknown>): string => {
  const content: unknown = result.content;
  const first: unknown = Array.isArray(content) ? content[0] : undefined;
  return typeof first === 'object' &&
    first !== null &&
    'text' in first &&
    typeof first.text === 'string'
    ? first.text
    : '';
};
const skill = [
  { topic: 'skill', title: 'Build Wallarm UI', text: 'Read references/testing.md.' },
  { topic: 'skill/testing', title: 'Testing', text: 'Call `checkComponent` from a test.' },
];

describe('search_primitive', () => {
  it('search_primitive finds tabs from "tab list"', () => {
    expect(searchPrimitives(metadata, 'tab list')[0]?.name).toBe('tabs');
  });

  it('lists the two data schemas by name', () => {
    expect(searchPrimitives(metadata, 'menu data')[0]?.name).toBe('menu-data');
    expect(searchPrimitives(metadata, 'list data').map(r => r.name)).toContain('list-data');
  });

  it('finds behaviors, by name and by what they export', () => {
    expect(searchPrimitives(metadata, 'layers')[0]).toMatchObject({
      name: 'layers',
      kind: 'behavior',
    });
    expect(searchPrimitives(metadata, 'layer preset').map(r => r.name)).toContain('layers');
  });

  it('finds nothing for an unrelated query', () => {
    expect(searchPrimitives(metadata, 'zzzz')).toEqual([]);
  });
});

describe('get_primitive', () => {
  it('get_primitive listbox parts lists option states', () => {
    const text = getPrimitiveText(metadata, 'listbox', 'parts');
    expect(text).toContain('`ListboxItem`: `data-slot="listbox-item"`; role `option`');
    expect(text).toMatch(/ListboxItem`.*states `data-disabled`, `data-state`/);
    expect(text).not.toContain('## Options');
  });

  it('the overview has the summary, imports and every section', () => {
    const text = getPrimitiveText(metadata, 'Listbox');
    expect(text).toContain("import { listbox } from '@wallarm-org/behaviors';");
    expect(text).toContain("from '@wallarm-org/behaviors/react';");
    for (const heading of ['## Parts', '## Options', '## API', '## Agent']) {
      expect(text).toContain(heading);
    }
  });

  it('agent and options sections', () => {
    expect(getPrimitiveText(metadata, 'listbox', 'agent')).toContain('`setValue`');
    expect(getPrimitiveText(metadata, 'listbox', 'options')).toContain('`deselectable`');
  });

  it('get_primitive menu-data schema returns MENU_DATA_SCHEMA with its $id', () => {
    const text = getPrimitiveText(metadata, 'menu-data', 'schema');
    const json = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
    expect(json).toEqual(metadata.schemas.menuData);
    expect(json.$id).toBe('https://wallarm.github.io/design-system/schemas/menu-data.json');
    expect(getPrimitiveText(metadata, 'list-data')).toContain('list-data.json');
  });

  it('an unknown name suggests close ones', () => {
    expect(getPrimitiveText(metadata, 'tablist')).toMatch(/not found[\s\S]*tabs/);
  });

  it('a primitive has no schema section', () => {
    expect(getPrimitiveText(metadata, 'tabs', 'schema')).toContain('list-data');
  });
});

describe('get_behavior', () => {
  it("lists a behavior's exports with their signatures", () => {
    const text = getBehaviorText(metadata, 'layers');
    expect(text).toContain("type LayerPreset = 'popover' | 'tooltip' | 'dialog'");
    expect(text).toContain("from '@wallarm-org/behaviors'");
    expect(text).toContain('`readonly preset: LayerPreset`');
  });

  it('finds the behavior of an export', () => {
    expect(getBehaviorText(metadata, 'activeLayers')).toBe(getBehaviorText(metadata, 'Layers'));
  });

  it('an unknown name suggests close ones', () => {
    expect(getBehaviorText(metadata, 'layer stack')).toMatch(/not found[\s\S]*layers/);
  });

  it('get_primitive points at a behavior of that name', () => {
    expect(getPrimitiveText(metadata, 'layers')).toContain('`layers` (get_behavior)');
  });
});

describe('get_component_guarantees', () => {
  it("lists a primitive's, and both when a component shares its name", () => {
    const text = getGuaranteesText(ds, metadata, 'tokenInput');
    expect(text).toContain('- Enter calls onSubmit with the value');
    const [first] = metadata.primitives;
    if (!first) throw new Error('the fixture has no primitives');
    const primitives = [
      ...metadata.primitives,
      { ...first, name: 'popover', guarantees: ['focus returns'] },
    ];
    const both = getGuaranteesText(ds, { ...metadata, primitives }, 'popover');
    expect(both).toContain('Should close popover via Escape key');
    expect(both).toContain('- focus returns');
  });
});

describe('get_behaviors_guide', () => {
  it('no topic lists guides and the skill pages', () => {
    const text = getBehaviorsGuideText(metadata.guides, skill);
    expect(text).toContain('`build-a-component`');
    expect(text).toContain('`skill`');
    expect(text).toContain('`skill/testing`');
  });

  it('returns a guide and a skill reference', () => {
    expect(getBehaviorsGuideText(metadata.guides, skill, 'testing')).toContain('# Testing');
    expect(getBehaviorsGuideText(metadata.guides, skill, 'skill/testing')).toContain(
      'checkComponent',
    );
  });

  it('an unknown topic lists the topics', () => {
    expect(getBehaviorsGuideText(metadata.guides, skill, 'nope')).toMatch(
      /not found[\s\S]*build-a-component/,
    );
  });
});

describe('get_recipe', () => {
  it('get_recipe menuItemRecipe lists its variants', () => {
    const text = getRecipeText(ds.recipes, 'menuItemRecipe');
    expect(text).toContain("import { menuItemRecipe } from '@wallarm-org/design-system/recipes';");
    expect(text).toContain('`variant`: `default`, `brand`, `destructive`');
    expect(text).toContain('`inset`');
  });

  it('the sample call turns no boolean variant on that has no default', () => {
    const recipes: RecipeMetadata[] = [
      {
        name: 'buttonBaseRecipe',
        kind: 'recipe',
        import: '@wallarm-org/design-system/recipes',
        role: 'Button',
        source: 'ButtonBase',
        variants: {
          size: ['small', 'medium'],
          loading: ['true'],
          fullWidth: ['true', 'false'],
          color: [],
        },
        defaults: {},
      },
    ];
    expect(getRecipeText(recipes, 'buttonBaseRecipe')).toContain(
      "buttonBaseRecipe({ size: 'small', fullWidth: 'false' })",
    );
  });

  it('no name lists recipes by role', () => {
    const text = getRecipeText(ds.recipes);
    expect(text).toContain('**menuPanelClasses** (classes) — Panel of a dropdown menu');
    expect(text).toContain('**cn**');
  });

  it('a design system without recipes says so', () => {
    expect(getRecipeText(undefined, 'menuItemRecipe')).toContain('no recipes');
  });
});

describe('check_component', () => {
  it('check_component names the command for each repo and spawns nothing', () => {
    const ds = checkComponentText(
      'packages/design-system/src/lab/AgentBuilt/Rating/Rating.tsx',
      'design-system',
    );
    expect(ds).toContain(
      'pnpm check:component packages/design-system/src/lab/AgentBuilt/Rating/Rating.tsx',
    );
    const consumer = checkComponentText('src/components/Rating/Rating.tsx', 'consumer');
    expect(consumer).toContain('npx rstest run src/components/Rating/Rating.test.tsx');
    for (const text of [ds, consumer]) {
      expect(text).toContain("import { Rating, RatingItem } from './index';");
      expect(text).toContain("name: 'Rating'");
      expect(text).toContain('checkComponent(');
      expect(text).toContain('RatingItem: (extra, part)');
      expect(text).toContain('data-testid');
    }
  });

  it('a directory or an index file names the folder', () => {
    expect(checkComponentText('src/Star-Rating/', 'consumer')).toContain(
      'npx rstest run src/Star-Rating/StarRating.test.tsx',
    );
    expect(checkComponentText('src/StarRating/index.ts', 'consumer')).toContain(
      "name: 'StarRating'",
    );
  });
});

describe('loadBehaviors', () => {
  it('finds behaviors in node_modules and reads the skill next to the package', async () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'mcp-beh-'));
    const pkg = path.join(cwd, 'node_modules/@wallarm-org/behaviors');
    fs.mkdirSync(path.join(pkg, 'dist/metadata'), { recursive: true });
    fs.copyFileSync(BEHAVIORS_FIXTURE, path.join(pkg, 'dist/metadata/behaviors.json'));
    fs.cpSync(path.join(__dirname, 'fixtures/skills'), path.join(pkg, 'skills'), {
      recursive: true,
    });
    const loaded = await loadBehaviors(['node'], {
      cwd,
      bundledPath: '/nonexistent',
      resolveInstalled: noInstalled,
    });
    expect(loaded?.source.kind).toBe('installed');
    expect(loaded?.skill.map(s => s.topic)).toEqual(['skill', 'skill/testing']);
    expect(loaded?.skill[0]?.text).not.toContain('Ported from');
    expect(loaded?.skill[0]?.text).not.toContain('name: wallarm-ui');
    fs.rmSync(cwd, { recursive: true });
  });

  it('takes --behaviors-path and returns null when nothing is found', async () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'mcp-none-'));
    const opts = { cwd, bundledPath: '/nonexistent', resolveInstalled: noInstalled };
    expect(await loadBehaviors(['node'], opts)).toBeNull();
    const loaded = await loadBehaviors(['node', '--behaviors-path', BEHAVIORS_FIXTURE], opts);
    expect(loaded?.source).toEqual({ kind: 'installed', path: BEHAVIORS_FIXTURE });
    fs.rmSync(cwd, { recursive: true });
  });

  it('skips an invalid file with a warning', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mcp-bad-'));
    const bad = path.join(dir, 'behaviors.json');
    fs.writeFileSync(bad, '{"version": 1}');
    const warnings: string[] = [];
    const loaded = await loadBehaviors(['node', '--behaviors-path', bad], {
      cwd: dir,
      bundledPath: BEHAVIORS_FIXTURE,
      resolveInstalled: noInstalled,
      warn: m => warnings.push(m),
    });
    expect(loaded?.source.kind).toBe('bundled');
    expect(warnings.join()).toContain(bad);
    fs.rmSync(dir, { recursive: true });
  });

  it('the index names primitives, guide topics and both schemas', () => {
    const text = behaviorsIndex({ metadata, skill });
    expect(text).toContain('`listbox`');
    expect(text).toContain('`build-a-component`');
    expect(text).toContain('`list-data`');
    expect(text).toContain('`menu-data`');
    expect(text).toContain('`layers`');
  });

  it('the instructions sentence names every behaviors tool', () => {
    expect(BEHAVIORS_ROUTING).toBe(
      'For a component the DS lacks, build it with @wallarm-org/behaviors and DS recipes: read get_behaviors_guide (the wallarm-ui skill), get_primitive and get_recipe, and verify with check_component.',
    );
  });
});

describe('server', () => {
  it("primitive tools answer from the bundled snapshot when behaviors isn't installed", async () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'mcp-ds-only-'));

    const loaded = await loadBehaviors(['node'], {
      cwd,
      bundledPath: BEHAVIORS_FIXTURE,
      resolveInstalled: noInstalled,
    });
    expect(loaded?.source.kind).toBe('bundled');

    const server = createServer({
      metadata: ds,
      fallbackRules: '# Rules',
      sourceLine: 'Source: test fixtures',
      behaviors: loaded,
    });
    const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
    const client = new Client({ name: 'test', version: '0' });
    await Promise.all([server.connect(serverSide), client.connect(clientSide)]);

    const tools = (await client.listTools()).tools.map(t => t.name);
    expect(tools).toEqual(
      expect.arrayContaining([
        'search_component',
        'search_primitive',
        'get_primitive',
        'get_behavior',
        'get_behaviors_guide',
        'get_component_guarantees',
        'get_recipe',
        'check_component',
        'check_contrast',
      ]),
    );
    expect(client.getInstructions()).toContain(BEHAVIORS_ROUTING);

    const result = await client.callTool({ name: 'get_primitive', arguments: { name: 'listbox' } });
    const text = textOf(result);
    expect(text.trimEnd()).toMatch(
      /Source: bundled @wallarm-org\/behaviors snapshot v0\.0\.0[^\n]*$/,
    );
    expect(text.trimEnd().split('\n').at(-1)).toMatch(/^Source: bundled/);

    const search = await client.callTool({
      name: 'search_component',
      arguments: { query: 'Button' },
    });
    expect(textOf(search)).toContain('Button');

    const ask = async (name: string, args: Record<string, string>) =>
      textOf(await client.callTool({ name, arguments: args }));
    const example = await ask('get_example', { component: 'compositions', example: 'RuleTable' });
    expect(example).toContain("from './ruleTable.primitive';");
    expect(example).toContain('### ruleTable.primitive.ts\n\n```ts\nimport { definePrimitive }');
    expect(await ask('get_example', { component: 'Compositions', example: 'x' })).toContain(
      '`AttackLog`, `RuleTable`',
    );
    expect(await ask('get_component_guarantees', { component: 'tokenInput' })).toContain(
      'Enter calls',
    );
    expect(await ask('search_primitive', { query: 'layers' })).toContain(
      '**layers** (get_behavior)',
    );

    const resource = await client.readResource({ uri: 'ds://behaviors' });
    const [contents] = resource.contents;
    expect(contents && 'text' in contents ? contents.text : '').toContain('`listbox`');

    await client.close();
    fs.rmSync(cwd, { recursive: true });
  });

  // Behaviors is private until its first release: a server that finds none offers none of it.
  it('without behaviors.json the server neither routes to behaviors nor registers its tools', async () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'mcp-no-behaviors-'));
    const behaviors = await loadBehaviors(['node'], {
      cwd,
      bundledPath: '/nonexistent',
      resolveInstalled: noInstalled,
    });
    expect(behaviors).toBeNull();
    const server = createServer({
      metadata: ds,
      fallbackRules: '# Rules',
      sourceLine: 'Source: test fixtures',
      behaviors,
    });
    const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
    const client = new Client({ name: 'test', version: '0' });
    await Promise.all([server.connect(serverSide), client.connect(clientSide)]);

    const tools = (await client.listTools()).tools.map(t => t.name);
    expect(tools).toContain('get_recipe');
    expect(tools).toContain('check_contrast');
    expect(tools).toContain('get_component_guarantees');
    for (const tool of [
      'search_primitive',
      'get_primitive',
      'get_behavior',
      'get_behaviors_guide',
      'check_component',
    ]) {
      expect(tools).not.toContain(tool);
    }
    expect(client.getInstructions()).not.toContain('@wallarm-org/behaviors');
    const example = await client.callTool({
      name: 'get_example',
      arguments: { component: 'compositions', example: 'AttackLog' },
    });
    expect(textOf(example)).toContain('Component "compositions" not found.');
    const resources = (await client.listResources()).resources.map(r => r.uri);
    expect(resources).not.toContain('ds://behaviors');

    await client.close();
    fs.rmSync(cwd, { recursive: true });
  });
});

describe('build', () => {
  // A released MCP must not carry behaviors (and its Apache-2.0 text) while behaviors is unpublished.
  it('bundles the behaviors snapshot only once @wallarm-org/behaviors is publishable', async () => {
    const behaviorsPkg = JSON.parse(
      fs.readFileSync(path.join(__dirname, '../../../behaviors/package.json'), 'utf-8'),
    );
    // Imported by path: the config is outside this package's `rootDir`.
    const { default: config }: { default: { output?: { copy?: { from: string }[] } } } =
      await import(path.join(__dirname, '../../rslib.config.ts'));
    const sources = (config.output?.copy ?? []).map(entry => entry.from);
    expect(sources.some(from => from.includes('../behaviors/'))).toBe(!behaviorsPkg.private);
  });
});
