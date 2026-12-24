// @rstest-environment node

import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, join, relative } from 'node:path';

// Gate: the primitive stories show the parts alone. No classes, recipes, design system or author
// data attributes: the look is the docs theme's (`.storybook/theme`), which styles parts by
// `data-slot` and state. And each story file shows every part of its primitive.
import { beforeAll, describe, expect, it } from '@rstest/core';

import { prop } from '../src/kernel/narrow';
import { type BehaviorsMetadata, buildMetadata } from '../src/tests/docs/model';
import { importsOf } from '../src/tests/imports';

const ROOT = join(__dirname, '..');

/** Babel's parser: the package ships no types, so what it gives is read as unknown. */
const babel: unknown = createRequire(__filename)('@babel/core');
const parseBabel = prop(babel, 'parseSync');
if (typeof parseBabel !== 'function') throw new Error('@babel/core has no parseSync');
const parseSync = (code: string, options: object): unknown => parseBabel(code, options);

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? files(path) : [path];
  });

/** The test harness, not story code. */
const HARNESS = ['stories.test.ts', 'agentView.test.tsx', 'renderStory.tsx'];

const sources = files(__dirname).filter(
  file => /\.(tsx?|mdx)$/.test(file) && !HARNESS.includes(basename(file)),
);
const storyFiles = sources.filter(file => file.endsWith('.stories.tsx'));
const storybook = files(join(ROOT, '.storybook'));

/** Where a hook hands back a value to apply: item offsets (the stories and the page's usage), node positions. */
const STYLE_ALLOWED = [
  'Virtualizer.stories.tsx',
  'Virtualizer.mdx',
  'Canvas.stories.tsx',
  'Combobox.stories.tsx',
];

const ALLOWED_IMPORTS = [
  /^react$/,
  /^@wallarm-org\/behaviors(\/react|\/agent)?$/,
  /^storybook-react-rsbuild$/,
  // The pages: Storybook's doc blocks, ours, and the page's own stories.
  /^@storybook\/addon-docs\/blocks$/,
  /^\.\.\/\.storybook\/blocks$/,
  /^\.\/[A-Z]\w*\.stories$/,
  // The Pagination and Tabs link demos.
  /^@tanstack\/react-router$/,
  /^\.\/(icons|renderStory)$/,
  /^\.\/fixtures\//,
];

/**
 * A class by any name, in JSX, an object (a props object to spread, its key quoted, computed or
 * built: `['class' + 'Name']`) or a helper.
 */
const CLASS = /\bclassName\b|\bclass\s*[=:]|\bcn\(|\[\s*['"`]class|['"]class['"]\s*[+:]/;
// The repository's URL names `design-system` too: the package is what can't come in.
const RECIPE = /[Rr]ecipe|@wallarm-org\/design-system|packages\/design-system/;
/**
 * A stylesheet, an inline style or a style key in a props object (quoted or computed too). A key
 * whose value is a string literal is no inline style, which React takes only as an object: it's an
 * option like `Intl.NumberFormat`'s `style: 'currency'`.
 */
const STYLE = /<style\b|\bstyle\s*(?:=|:(?!\s*['"`]))|['"]style['"]\s*[\]:]/;
/**
 * An author data attribute in JSX, with a value or without (` data-x`, which a backticked
 * `data-x` in prose isn't), or a key in a props object, quoted or computed (`['data-x']`).
 */
const DATA_ATTR =
  /(?<=\s)data-(?!testid\b)[a-z][a-z-]*\b(?!-)|\[\s*['"`]data-(?!testid\b)|['"]data-(?!testid\b)[a-z-]+['"]\s*:/;

/** `file:line: text` of every line that matches. */
const hits = (list: string[], pattern: RegExp) =>
  list.flatMap(file =>
    readFileSync(file, 'utf8')
      .split('\n')
      .flatMap((line, i) =>
        pattern.test(line) ? [`${relative(ROOT, file)}:${i + 1}: ${line.trim()}`] : [],
      ),
  );

/**
 * Parts a story can't show on its own, by primitive, each with why: a part another part renders;
 * add one here only when no story can show what the part does.
 */
const PART_EXEMPTIONS: Record<string, Record<string, string>> = {
  calendar: { CalendarWeek: '`CalendarWeeks` renders one a week' },
  chart: {
    ChartSeries: '`ChartLine`, `ChartArea` and `ChartRects` render one a row',
    ChartPoint: '`ChartRects` renders one a value',
  },
  dateInput: {
    DateInputSegment: '`DateInputSegments` renders one a segment',
    DateInputLiteral: '`DateInputSegments` renders one between segments',
  },
  dateRangeInput: {
    DateRangeInputSegment: '`DateRangeInputField` renders one a segment',
    DateRangeInputLiteral: '`DateRangeInputField` renders one between segments',
  },
};

/**
 * Pages with no primitive of the package, so no parts to show, each with why. Not a way out of the
 * part check: a page here has no `<Name>Root` at all.
 */
const NO_PRIMITIVE: Record<string, string> = {
  StickToBottom: 'the `useStickToBottom` hook, no parts',
  Virtualizer: 'the `useVirtualizer` hook, no parts',
  Preview: 'a picker the page builds on the `createPreview` behavior',
};

/** A bare wrapper a story may keep, as `File: Parent > tag > Child, Child`, each with why. */
type WrapperKey = `${string}: ${string} > ${'div' | 'span'} > ${string}`;
const WRAPPER_EXEMPTIONS: Partial<Record<WrapperKey, string>> = {
  'Calendar: CalendarRoot > div > CalendarToday, CalendarClear':
    'the footer row under the months: no reference has a footer part',
  'Dialog: DialogContent > div > DialogClose, DialogClose':
    'the action row at the end of the panel: no reference has a footer part',
  'Popover: PopoverContent > div > PopoverClose, PopoverClose':
    'the action row at the end of the panel: no reference has a footer part',
  'Drawer: DrawerContent > div > DrawerClose, DrawerClose':
    'the action row at the end of the sheet: no reference has a footer part',
  'Select: SelectContent > div > SelectCancelTrigger, SelectApplyTrigger':
    'the sticky footer of the apply pair: no reference has an apply part',
};

/**
 * A component a story file may declare, as `File.stories.tsx#Name`, each with why. A story's source
 * is the usage example agents get (the MCP, the Code panel), so every story writes its composition
 * inline. Kept only: a router's route `component`.
 */
type StoryComponentKey = `${string}.stories.tsx#${string}`;
const STORY_COMPONENTS: Partial<Record<StoryComponentKey, string>> = {
  'Pagination.stories.tsx#Results':
    'the router route `component` (`createRootRoute({ component })`)',
  'Tabs.stories.tsx#RuleSections':
    'the router route `component` (`createRootRoute({ component })`)',
};

/**
 * `const X = (…) =>`, `const X: FC = …`, `function X(`, `memo(` / `forwardRef(`, but not
 * `const X: StoryFn = …` and not an alias (`const Icon = ICONS[kind]`). As the design-system gate
 * (`scripts/metadata/__tests__/story-components.test.ts`).
 */
const DECLARATION =
  /^[ \t]*(?:(?:const|let|var)\s+([A-Z]\w*)\s*(:[^=]+)?=\s*(?:async\s*)?(?:\(|[A-Za-z_]\w*\s*=>|function\b|(?:React\.)?(?:memo|forwardRef)\s*\()|function\s+([A-Z]\w*)\b)/gm;
const STORY_TYPE = /^:\s*(?:StoryFn|StoryObj|Story)\b/;

/** Every component a story file declares, as `File.stories.tsx#Name`; SCREAMING_CASE is data. */
export const localComponents = (file: string, source: string): string[] =>
  [...codeOf(source).matchAll(DECLARATION)]
    .filter(m => !(m[2] && STORY_TYPE.test(m[2].trim())))
    .map(m => m[1] ?? m[3] ?? '')
    .filter(name => /[a-z]/.test(name))
    .map(name => `${basename(file)}#${name}`);

// The parsed AST is read as unknown: each field is checked where it is read.
const parse = (source: string, filename = 'story.tsx'): unknown =>
  parseSync(source, {
    filename,
    babelrc: false,
    configFile: false,
    parserOpts: { plugins: ['jsx', 'typescript'] },
  });

/** A node list, or none when the field holds no array. */
const listOf = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

/** A string field, `undefined` when it holds anything else. */
const textOf = (value: unknown): string | undefined =>
  typeof value === 'string' ? value : undefined;

const JSX_NODE = /^JSX(?:Element|Fragment)$/;

/** Whether the node holds JSX anywhere inside. */
const hasJsx = (node: unknown): boolean => {
  if (!node || typeof node !== 'object') return false;
  if (Array.isArray(node)) return node.some(hasJsx);
  if (JSX_NODE.test(String(prop(node, 'type')))) return true;
  return Object.entries(node).some(
    ([key, value]) => key !== 'loc' && key !== 'start' && key !== 'end' && hasJsx(value),
  );
};

const STORY_TYPES = /^(?:StoryFn|StoryObj|Story|Decorator|Meta)$/;

/**
 * Every module-level JSX that `localComponents` does not name, as `File.stories.tsx#name`: a
 * helper that returns JSX (`const renderCell = (i) => <OtpInputInput … />`, `function renderRow()`)
 * or a JSX constant (`const EMPTY = <span>—</span>`). Exports and story templates are not helpers;
 * a render callback belongs in the story body, inline. As the design-system gate.
 */
export const jsxHelpers = (file: string, source: string): string[] =>
  listOf(prop(prop(parse(source, file), 'program'), 'body'))
    .flatMap((statement): string[] => {
      if (prop(statement, 'type') === 'FunctionDeclaration') {
        const name = textOf(prop(prop(statement, 'id'), 'name'));
        return name && hasJsx(statement) ? [name] : [];
      }
      if (prop(statement, 'type') !== 'VariableDeclaration') return [];
      return listOf(prop(statement, 'declarations')).flatMap((declaration): string[] => {
        const id = prop(declaration, 'id');
        const name = prop(id, 'type') === 'Identifier' ? textOf(prop(id, 'name')) : undefined;
        const annotation = prop(prop(id, 'typeAnnotation'), 'typeAnnotation');
        const type = textOf(prop(prop(annotation, 'typeName'), 'name'));
        const value = prop(declaration, 'init');
        if (!name || !value || (type && STORY_TYPES.test(type))) return [];
        const valueType = String(prop(value, 'type'));
        const isFunction = /^(?:Arrow)?FunctionExpression$/.test(valueType);
        return (isFunction && hasJsx(value)) || JSX_NODE.test(valueType) ? [name] : [];
      });
    })
    // PascalCase names are components, reported by `localComponents`.
    .filter(name => !(/^[A-Z]/.test(name) && /[a-z]/.test(name)))
    .map(name => `${basename(file)}#${name}`);

/** A JSX element's tag name, `undefined` for anything else. */
const tagOf = (node: unknown) => {
  const name = prop(prop(node, 'openingElement'), 'name');
  return prop(node, 'type') === 'JSXElement' && prop(name, 'type') === 'JSXIdentifier'
    ? textOf(prop(name, 'name'))
    : undefined;
};

/**
 * Every bare `div` or `span` (no attribute but `key`, `role` or `aria-*`) right inside a part whose
 * children are all parts: the wrapper a part (like a Control) or the theme should replace.
 */
const bareWrappers = (file: string, parts: Set<string>) => {
  const ast = parse(readFileSync(file, 'utf8'), file);
  const name = basename(file, '.stories.tsx');
  const found: string[] = [];
  const visit = (node: unknown): void => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) return node.forEach(visit);
    const parent = tagOf(node);
    if (parent && parts.has(parent)) {
      for (const child of listOf(prop(node, 'children'))) {
        const tag = tagOf(child);
        if (tag !== 'div' && tag !== 'span') continue;
        const bare = listOf(prop(prop(child, 'openingElement'), 'attributes')).every(attr =>
          /^(key|role|aria-[a-z]+)$/.test(textOf(prop(prop(attr, 'name'), 'name')) ?? '{...}'),
        );
        const inner = listOf(prop(child, 'children')).filter(
          c => !(prop(c, 'type') === 'JSXText' && !textOf(prop(c, 'value'))?.trim()),
        );
        const tags = inner.map(tagOf);
        if (bare && tags.length && tags.every(t => t && parts.has(t))) {
          found.push(`${name}: ${parent} > ${tag} > ${tags.join(', ')}`);
        }
      }
    }
    for (const [key, value] of Object.entries(node)) {
      if (key !== 'loc' && key !== 'start' && key !== 'end') visit(value);
    }
  };
  visit(ast);
  return found;
};

/**
 * The chart stories, where markup is parts only: the marks, axes, legend and tooltip are parts, so
 * an intrinsic element (`svg`, `path`, `div`…) means a part is missing.
 */
const PARTS_ONLY = /^Chart\.stories\.tsx$/;

/** A Babel node's JSX tag name, read field by field: `undefined` for anything else. */
const jsxTagOf = (node: object): string | undefined => {
  if (!('type' in node) || node.type !== 'JSXElement' || !('openingElement' in node)) return;
  const opening = node.openingElement;
  if (!opening || typeof opening !== 'object' || !('name' in opening)) return;
  const name = opening.name;
  if (!name || typeof name !== 'object' || !('type' in name) || name.type !== 'JSXIdentifier') {
    return;
  }
  return 'name' in name && typeof name.name === 'string' ? name.name : undefined;
};

/** Every intrinsic element (a lowercase JSX tag) a story file writes, as `File: tag`. */
export const intrinsicElements = (file: string, source: string): string[] => {
  const found: string[] = [];
  const visit = (node: unknown): void => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) return node.forEach(visit);
    const tag = jsxTagOf(node);
    if (tag && /^[a-z]/.test(tag)) found.push(`${basename(file)}: ${tag}`);
    for (const [key, value] of Object.entries(node)) {
      if (key !== 'loc' && key !== 'start' && key !== 'end') visit(value);
    }
  };
  visit(parse(source, file));
  return found;
};

/** The code alone: comments and Markdown code fences (in a docs string) don't show a part. */
const codeOf = (text: string) =>
  text
    .replace(/```[\s\S]*?```/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(?<![:'"`\\])\/\/.*$/gm, '');

let meta: BehaviorsMetadata;
beforeAll(async () => {
  meta = await buildMetadata(ROOT);
}, 120_000);

describe('primitive stories', () => {
  it('finds the stories and pages', () => {
    expect(storyFiles.length).toBeGreaterThan(1);
    expect(sources.filter(file => file.endsWith('.mdx')).length).toBeGreaterThan(1);
  });

  it('use no class', () => {
    expect(hits(sources, CLASS)).toEqual([]);
  });

  it('use no recipe or design system', () => {
    expect(hits(sources, RECIPE)).toEqual([]);
  });

  it('set `style` only where a hook hands back the value', () => {
    const styled = sources.filter(file => !STYLE_ALLOWED.includes(basename(file)));
    expect(hits(styled, STYLE)).toEqual([]);
  });

  it('write no data attribute but data-testid', () => {
    expect(hits(sources, DATA_ATTR)).toEqual([]);
  });

  it('import only react, behaviors, the doc blocks, the router demo and their own helpers', () => {
    const outside = sources.flatMap(file =>
      importsOf(file)
        .filter(({ spec }) => !ALLOWED_IMPORTS.some(allowed => allowed.test(spec)))
        .map(({ spec }) => `${relative(ROOT, file)}: ${spec}`),
    );
    expect(outside).toEqual([]);
  });

  it('the Storybook config imports no design system', () => {
    expect(hits(storybook, /@wallarm-org\/design-system/)).toEqual([]);
  });

  it("show every part of the story file's primitive", () => {
    const missing = storyFiles.flatMap(file => {
      const name = basename(file, '.stories.tsx');
      const primitive = meta.primitives.find(p =>
        p.parts.some(part => part.component === `${name}Root`),
      );
      if (name in NO_PRIMITIVE) return primitive ? [`${name}: has a primitive now`] : [];
      if (!primitive) return [`${name}: no primitive has a ${name}Root`];
      const code = codeOf(readFileSync(file, 'utf8'));
      const exempt = PART_EXEMPTIONS[primitive.name] ?? {};
      return primitive.parts
        .map(part => part.component)
        .filter(c => c && !(c in exempt) && !new RegExp(`<${c}\\b`).test(code))
        .map(c => `${name}: ${c}`);
    });
    expect(missing).toEqual([]);
  });

  it('wrap no parts in a bare box a part or the theme can replace', () => {
    const parts = new Set(meta.primitives.flatMap(p => p.parts.map(part => part.component)));
    const wrappers = storyFiles.flatMap(file => bareWrappers(file, parts));
    expect(wrappers.filter(w => !(w in WRAPPER_EXEMPTIONS))).toEqual([]);
    expect(Object.keys(WRAPPER_EXEMPTIONS).filter(key => !wrappers.includes(key))).toEqual([]);
  });

  it('declare no component: each story writes its composition inline', () => {
    const found = storyFiles.flatMap(file => localComponents(file, readFileSync(file, 'utf8')));
    expect(found.filter(key => !(key in STORY_COMPONENTS))).toEqual([]);
    expect(Object.keys(STORY_COMPONENTS).filter(key => !found.includes(key))).toEqual([]);
  });

  it('declare no JSX helper: each story writes its markup inline', () => {
    const found = storyFiles.flatMap(file => jsxHelpers(file, readFileSync(file, 'utf8')));
    expect(found).toEqual([]);
  });

  it('chart stories write parts only: no intrinsic element', () => {
    const found = storyFiles
      .filter(file => PARTS_ONLY.test(basename(file)))
      .flatMap(file => intrinsicElements(file, readFileSync(file, 'utf8')));
    expect(found).toEqual([]);
  });

  it('finds an intrinsic element in a story file', () => {
    const source =
      'export const A = () => <ChartRoot><svg><path /></svg><Chart.Plot /></ChartRoot>;';
    expect(intrinsicElements('Chart.stories.tsx', source)).toEqual([
      'Chart.stories.tsx: svg',
      'Chart.stories.tsx: path',
    ]);
  });

  it('finds a JSX helper declared in a story file', () => {
    const source = [
      'const renderCell = (index: number) => <Cell key={index} />;',
      'function renderRow() { return <div />; }',
      'const EMPTY = <span>—</span>;',
      'const renderGroup = (cells: number[]) => (<div>{cells.map(c => <i key={c} />)}</div>);',
      'const Foo = () => <div />;',
      'const format = (value: number) => `${value} GB`;',
      'const ITEMS = [{ icon: () => <Icon /> }];',
      'const withFrame: Decorator = Story => <div><Story /></div>;',
      'export const Basic: StoryFn = () => <div />;',
    ].join('\n');
    expect(jsxHelpers('X.stories.tsx', source)).toEqual([
      'X.stories.tsx#renderCell',
      'X.stories.tsx#renderRow',
      'X.stories.tsx#EMPTY',
      'X.stories.tsx#renderGroup',
    ]);
  });

  it('finds a component declared in a story file', () => {
    const source = [
      'const Foo = () => <div />;',
      'const Bar: FC<Props> = ({ a }) => a;',
      'function Baz() {}',
      'const Qux = memo(() => null);',
      'export const Basic: StoryFn = () => <div />;',
      'const Icon = ICONS[kind];',
      'const LABELS = (x: string) => x;',
    ].join('\n');
    expect(localComponents('X.stories.tsx', source)).toEqual([
      'X.stories.tsx#Foo',
      'X.stories.tsx#Bar',
      'X.stories.tsx#Baz',
      'X.stories.tsx#Qux',
    ]);
  });
});
