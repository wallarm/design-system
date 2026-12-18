// @rstest-environment node

// Gate: the primitive stories show the parts alone. No classes, recipes, design system or author
// data attributes: the look is the docs theme's (`.storybook/theme`), which styles parts by
// `data-slot` and state. And each story file shows every part of its primitive.
import { beforeAll, describe, expect, it } from '@rstest/core';
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, join, relative } from 'node:path';
import { type BehaviorsMetadata, buildMetadata } from '../src/tests/docs/model';
import { importsOf } from '../src/tests/imports';

const ROOT = join(__dirname, '..');

/** Babel's parser, typed here: the package ships no types. */
const { parseSync } = createRequire(__filename)('@babel/core') as {
  parseSync: (code: string, options: object) => unknown;
};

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
 * Parts a story can't show on its own, by primitive, each with why. Empty: every part has a story;
 * add one here only when no story can show what the part does.
 */
const PART_EXEMPTIONS: Record<string, Record<string, string>> = {};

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
 * inline. Kept only: a child that calls a hook working only inside the documented Root or provider,
 * and a router's route `component`.
 */
type StoryComponentKey = `${string}.stories.tsx#${string}`;
const ROOT_HOOK = 'its hook only works inside the Root the story renders';
const STORY_COMPONENTS: Partial<Record<StoryComponentKey, string>> = {
  'Calendar.stories.tsx#Month': `\`useCalendarState\`: ${ROOT_HOOK} (\`CalendarRoot\`)`,
  'Calendar.stories.tsx#Actions': `\`useCalendarState\`: ${ROOT_HOOK} (\`CalendarRoot\`)`,
  'DateInput.stories.tsx#DateSegments': `\`useDateInputState\`: ${ROOT_HOOK} (\`DateInputRoot\`)`,
  'DateInput.stories.tsx#TimeSegments': `\`useTimeInputState\`: ${ROOT_HOOK} (\`TimeInputRoot\`)`,
  'DateRangeInput.stories.tsx#RangeParts': `\`useDateRangeInputState\`: ${ROOT_HOOK} (\`DateRangeInputRoot\`)`,
  'Field.stories.tsx#BrowserMessage': `\`useFieldState\`: ${ROOT_HOOK} (\`FieldRoot\`)`,
  'Field.stories.tsx#TokenControl': `\`useFieldState\`: ${ROOT_HOOK} (\`FieldRoot\`); the custom control the story documents`,
  'Input.stories.tsx#GroupStatus': `\`useInputGroupState\`: ${ROOT_HOOK} (\`InputGroup\`)`,
  'PasswordInput.stories.tsx#CapsLockHint': `\`usePasswordInputState\`: ${ROOT_HOOK} (\`PasswordInputRoot\`)`,
  'Rating.stories.tsx#Score': `\`useRatingStar\`: ${ROOT_HOOK} (the star \`RatingRoot\` renders)`,
  'Select.stories.tsx#RegionPanels': `\`useSelectLevels\`: ${ROOT_HOOK} (\`SelectRoot\`)`,
  'Select.stories.tsx#SiteLevels': `\`useSelectLevels\`: ${ROOT_HOOK} (\`SelectRoot\`), inside \`SelectList\``,
  'Select.stories.tsx#SiteRetry': `\`useSelectLevels\`: ${ROOT_HOOK} (\`SelectRoot\`), beside \`SelectList\``,
  'Select.stories.tsx#PeriodLevels': `\`useSelectLevels\`: ${ROOT_HOOK} (\`SelectRoot\`), inside \`SelectList\``,
  'Select.stories.tsx#PeriodRange': `\`useSelectState\`: ${ROOT_HOOK} (\`SelectRoot\`), beside \`SelectList\``,
  'TimeList.stories.tsx#TimeField': `\`useTimeInputState\`: ${ROOT_HOOK} (\`TimeInputRoot\`)`,
  'TimeList.stories.tsx#DateTimeField': `\`useDateInputState\`: ${ROOT_HOOK} (\`DateInputRoot\`)`,
  'TimeList.stories.tsx#Times': `\`useTimeListState\`: ${ROOT_HOOK} (\`TimeListRoot\`)`,
  'Tree.stories.tsx#FlatRows': `\`useTreeState\`: ${ROOT_HOOK} (\`TreeRoot\`, which owns the expanded state)`,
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

/** A JSX node, as Babel parses it: only the fields the wrapper check reads. */
interface JsxNode {
  type: string;
  value?: string;
  openingElement?: {
    name: { type: string; name?: string };
    attributes: { type: string; name?: { name: string } }[];
  };
  children?: JsxNode[];
}

/** A JSX element's tag name, `undefined` for anything else. */
const tagOf = (node: JsxNode) =>
  node.type === 'JSXElement' && node.openingElement?.name.type === 'JSXIdentifier'
    ? node.openingElement.name.name
    : undefined;

/**
 * Every bare `div` or `span` (no attribute but `key`, `role` or `aria-*`) right inside a part whose
 * children are all parts: the wrapper a part (like a Control) or the theme should replace.
 */
const bareWrappers = (file: string, parts: Set<string>) => {
  const ast = parseSync(readFileSync(file, 'utf8'), {
    filename: file,
    babelrc: false,
    configFile: false,
    parserOpts: { plugins: ['jsx', 'typescript'] },
  });
  const name = basename(file, '.stories.tsx');
  const found: string[] = [];
  const visit = (node: unknown): void => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) return node.forEach(visit);
    const jsx = node as JsxNode;
    const parent = tagOf(jsx);
    if (parent && parts.has(parent)) {
      for (const child of jsx.children ?? []) {
        const tag = tagOf(child);
        if (tag !== 'div' && tag !== 'span') continue;
        const bare = child.openingElement?.attributes.every(attr =>
          /^(key|role|aria-[a-z]+)$/.test(attr.name?.name ?? '{...}'),
        );
        const inner = (child.children ?? []).filter(
          c => !(c.type === 'JSXText' && !c.value?.trim()),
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
