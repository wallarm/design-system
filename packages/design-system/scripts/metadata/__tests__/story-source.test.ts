import { describe, expect, it } from '@rstest/core';
import { Project } from 'ts-morph';

import { parseStoryFile } from '../parse-examples.js';
import { PREAMBLE_LIMIT, preambleLines } from '../story-preamble.js';
import {
  findStoryFiles,
  localDeclarations,
  readStoryTitle,
  toCopyableCode,
} from '../story-source.js';

const SRC = '/src';

const setup = (files: Record<string, string>) => {
  const project = new Project({ useInMemoryFileSystem: true });
  for (const [file, text] of Object.entries(files)) project.createSourceFile(file, text);
  return project;
};

const INDEXES = {
  '/src/components/Button/index.ts': "export { Button } from './Button';",
  '/src/components/Button/Button.ts': 'export const Button = 1;',
  '/src/components/Stack/index.ts': "export { VStack, HStack } from './Stack';",
  '/src/components/Stack/Stack.ts': 'export const VStack = 1; export const HStack = 1;',
  '/src/components/FilterInput/index.ts': "export { FilterInput } from './FilterInput';",
  '/src/components/FilterInput/FilterInput.ts': 'export const FilterInput = 1;',
  '/src/components/FilterInputChip/ConnectorChip.ts': 'export const ConnectorChip = 1;',
  '/src/icons/index.ts': 'export const Plus = 1;',
  '/src/index.ts': 'export const Thing = 1;',
  '/src/utils/cn.ts': 'export const cn = 1;',
};

const convert = (file: string, text: string, name: string, code: string) => {
  const project = setup({ ...INDEXES, [file]: text });
  return toCopyableCode(project.getSourceFileOrThrow(file), name, code, SRC);
};

describe('toCopyableCode', () => {
  it('strips args param and spread', () => {
    const code = "({ ...args }) => (\n  <Button {...args} size='sm'>Go</Button>\n)";
    const out = convert('/src/components/Button/Button.stories.tsx', '', 'Basic', code);
    expect(out).toContain('export const Basic = () => (');
    expect(out).toContain("<Button size='sm'>Go</Button>");
    expect(out).not.toContain('args');
  });

  it('keeps params still referenced', () => {
    const f = '/src/components/Button/Button.stories.tsx';
    const destructured = convert(f, '', 'A', '({ size }) => <Button size={size} />');
    expect(destructured).toContain('export const A = ({ size }) => <Button size={size} />;');
    const named = convert(f, '', 'B', '(args) => <X a={args.a} />');
    expect(named).toContain('export const B = (args) => <X a={args.a} />;');
  });

  it('strips unused function-expression params', () => {
    const out = convert(
      '/src/components/Button/Button.stories.tsx',
      '',
      'A',
      'function (args) { return <Button {...args} /> }',
    );
    expect(out).toContain('export const A = function () { return <Button /> };');
  });

  it('emits only used imports, merged and ordered', () => {
    const file = '/src/components/Button/Button.stories.tsx';
    const text = `import { Button } from './index';
import { useState, useEffect } from 'react';
import { fn } from 'storybook/test';
import type { Meta } from 'storybook-react-rsbuild';`;
    const out = convert(
      file,
      text,
      'Basic',
      '() => { const [a] = useState(fn); return <Button /> }',
    );
    expect(out.split('\n\n')[0]).toBe(
      "import { useState } from 'react';\nimport { Button } from '@wallarm-org/design-system/Button';",
    );
  });

  it('rewrites imports from a stories/ subfolder', () => {
    const text = `import { FilterInput } from '../FilterInput';
import { VStack } from '../../Stack';`;
    const out = convert(
      '/src/components/FilterInput/stories/X.stories.tsx',
      text,
      'A',
      '() => <VStack><FilterInput /></VStack>',
    );
    expect(out).toContain("from '@wallarm-org/design-system/FilterInput'");
    expect(out).toContain("from '@wallarm-org/design-system/Stack'");
  });

  it('keeps non-exported names relative', () => {
    const text = `import { ConnectorChip } from '../../FilterInputChip/ConnectorChip';
import { rows } from './mocks';`;
    const out = convert(
      '/src/components/FilterInput/stories/X.stories.tsx',
      text,
      'A',
      '() => <ConnectorChip rows={rows} />',
    );
    expect(out).toContain("from '../../FilterInputChip/ConnectorChip'");
    expect(out).toContain("from './mocks'");
  });

  it('maps icons, root index and utils', () => {
    const text = `import { Plus } from '../../icons';
import { Thing } from '../../index';
import { cn } from '../../utils/cn';`;
    const out = convert(
      '/src/components/Button/Button.stories.tsx',
      text,
      'A',
      '() => <Plus className={cn(Thing)} />',
    );
    expect(out).toContain("from '@wallarm-org/design-system/icons'");
    expect(out).toContain("from '@wallarm-org/design-system';");
    expect(out).toContain("from '@wallarm-org/design-system/utils/cn'");
  });
});

describe('story-local imports', () => {
  const story = (
    source: string,
    files: Record<string, string>,
    file = '/src/components/Table/Table.stories.tsx',
  ) => {
    const project = setup({ ...INDEXES, ...files, [file]: source });
    return parseStoryFile(project.getSourceFileOrThrow(file), {
      storyFile: file,
      componentName: 'Table',
      srcDir: SRC,
    })[0]!.code;
  };

  it('inlines only the fixture declarations in use, before story locals, with their public imports', () => {
    const code = story(
      `import { rows } from './mocks';
import { Button } from '../Button';
const first = rows[0];
export const Basic = () => <Button>{first}</Button>;`,
      {
        '/src/components/Table/mocks.tsx': `import { fn as spy } from 'storybook/test';
import { Button } from '../Button/Button';
import type { ReactNode } from 'react';
const click = spy().mockName('click');
const item: ReactNode = <Button onClick={click} />;
export const rows = [item];
export const unused = 1;`,
      },
    );
    expect(code).toContain("import { type ReactNode } from 'react';");
    expect(code.match(/import \{ Button \}/g)).toHaveLength(1);
    expect(code).toContain("from '@wallarm-org/design-system/Button';");
    expect(code).toContain('const click = () => {};');
    expect(code).toContain('const item: ReactNode = <Button onClick={click} />;');
    expect(code).toContain('const rows = [item];\n\nconst first = rows[0];');
    expect(code).not.toMatch(/unused|mocks|export const rows|storybook|spy/);
  });

  it('measures the whole preamble and keeps an oversized fixture as a marked import', () => {
    const source = `import { rows } from './mocks';
const first = rows[0];
export const Basic = () => first;`;
    const render = (length: number) =>
      story(source, {
        '/src/components/Table/mocks.ts': `export const rows = [\n${'1,\n'.repeat(length)}];`,
      });
    expect(preambleLines(render(PREAMBLE_LIMIT - 3), 'Basic')).toBe(PREAMBLE_LIMIT);
    const over = render(PREAMBLE_LIMIT - 2);
    expect(over).toContain(
      "import { rows } from './mocks'; // Story-local import. Supply your own data or implementation.",
    );
    expect(over).not.toContain('const rows');
    expect(preambleLines(over, 'Basic')).toBe(1);
  });

  it('never inlines private implementation, even alongside a public component', () => {
    const code = story(
      `import { Button, secret } from '../Button/Button';
export const Basic = () => <Button>{secret}</Button>;`,
      { '/src/components/Button/Button.ts': 'export const Button = 1; export const secret = 2;' },
    );
    expect(code).toContain("import { Button } from '@wallarm-org/design-system/Button';");
    expect(code).toContain("import { secret } from '../Button/Button'; // Story-local import.");
    expect(code).not.toContain('const secret');
  });

  it('keeps a fixture marked if inlining it would expose a private dependency', () => {
    const code = story(
      `import { rows } from './fixtures';
export const Basic = () => rows;`,
      {
        '/src/components/Table/fixtures.ts':
          "import { hidden } from './lib'; export const rows = [hidden];",
      },
    );
    expect(code).toContain("from './fixtures'; // Story-local import.");
    expect(code).not.toContain('hidden');
  });

  it('preserves import aliases and separates a fixture type from a same-named story type', () => {
    const code = story(
      `import { rows as data } from './fixtures';
type TabId = keyof typeof data;
export const Basic = (id: TabId) => data[id];`,
      {
        '/src/components/Table/fixtures.ts': `type TabId = 'request';
export const rows: Record<TabId, string> = { request: 'A' };`,
      },
    );
    expect(code).toContain("type FixtureTabId = 'request';");
    expect(code).toContain('const data: Record<FixtureTabId, string>');
    expect(code).toContain('type TabId = keyof typeof data;');
    expect(code).not.toContain("from './fixtures'");
  });

  it('maps shared helpers only when the root exports the same declaration', () => {
    const code = story(
      `import { helper, privateValue } from '../../lib/helpers';
export const Basic = () => helper(privateValue);`,
      {
        '/src/index.ts': "export { helper } from './lib/helpers'; export const privateValue = 1;",
        '/src/lib/helpers.ts': 'export const helper = String; export const privateValue = 2;',
      },
    );
    expect(code).toContain("import { helper } from '@wallarm-org/design-system';");
    expect(code).toContain(
      "import { privateValue } from '../../lib/helpers'; // Story-local import.",
    );
  });

  it('uses the public hooks barrel and inlines data for pattern stories too', () => {
    const code = story(
      `import { useScrollSpy } from '../../hooks';
import { ids } from './sampleData';
export const Basic = () => useScrollSpy({ ids });`,
      {
        '/src/hooks/index.ts': 'export const useScrollSpy = () => null;',
        '/src/guidelines/patterns/sampleData.ts': 'export const ids = [1];',
      },
      '/src/guidelines/patterns/list.stories.tsx',
    );
    expect(code).toContain("from '@wallarm-org/design-system/hooks';");
    expect(code).toContain('const ids = [1];');
  });

  it('keeps nested fixture references and the imported meta component when rebuilding args', () => {
    const code = story(
      `import { Button } from '../Button';
import { rows } from './mocks';
export default { component: Button };
export const Basic = { args: { values: [{ x: 1, y: rows }] } };`,
      { '/src/components/Table/mocks.ts': 'export const rows = [1];' },
    );
    expect(code).toContain("import { Button } from '@wallarm-org/design-system/Button';");
    expect(code).toContain('const rows = [1];');
    expect(code).toContain('<Button values={[{ x: 1, y: rows }]} />');
  });
});

describe('readStoryTitle', () => {
  it('reads meta title', () => {
    const project = setup({
      '/a.stories.tsx': `const meta = { title: 'Inputs/FilterInput/Composition' } satisfies Meta<unknown>;
export default meta;`,
    });
    expect(readStoryTitle(project.getSourceFileOrThrow('/a.stories.tsx'))).toBe(
      'Inputs/FilterInput/Composition',
    );
  });
});

describe('findStoryFiles', () => {
  it('puts the main file first', () => {
    const project = setup({
      '/c/FilterInput/FilterInput.stories.tsx': '',
      '/c/FilterInput/stories/B.stories.tsx': '',
      '/c/FilterInput/stories/A.stories.tsx': '',
      '/c/FilterInput/stories/mocks.ts': '',
    });
    expect(findStoryFiles(project, '/c/FilterInput')).toEqual([
      '/c/FilterInput/FilterInput.stories.tsx',
      '/c/FilterInput/stories/A.stories.tsx',
      '/c/FilterInput/stories/B.stories.tsx',
    ]);
  });
});

describe('toCopyableCode annotation labels', () => {
  const FILE = '/src/components/Stack/Stack.stories.tsx';
  const HEADER =
    "import { VStack, HStack } from '../../index';\nimport { Button } from '../Button';\nimport { Text } from '../Text';";

  it('strips annotation labels', () => {
    const code =
      "() => (\n  <VStack>\n    <span className='sb-annotation'>Brand</span>\n    <HStack><Button>A</Button></HStack>\n  </VStack>\n)";
    const out = convert(FILE, HEADER, 'Basic', code);
    expect(out).not.toContain('sb-annotation');
    expect(out).not.toContain('Brand');
    expect(out).toContain('<HStack>');
    expect(out).not.toMatch(/\n\s*\n\s*<HStack>/);
  });

  it('strips alt annotations and keeps other classes', () => {
    const code =
      '() => (\n  <VStack>\n    <span className="text-sm sb-annotation-alt">x</span>\n    <span className=\'sb-annotations\'>y</span>\n    <Button>A</Button>\n  </VStack>\n)';
    const out = convert(FILE, HEADER, 'Basic', code);
    expect(out).not.toContain('>x<');
    expect(out).toContain("<span className='sb-annotations'>y</span>");
  });

  it('drops imports only used by annotations', () => {
    const code =
      "() => (\n  <VStack>\n    <span className='sb-annotation'><Text>t</Text></span>\n    <Button>A</Button>\n  </VStack>\n)";
    const out = convert(FILE, HEADER, 'Basic', code);
    expect(out).not.toContain('Text');
    expect(out).toContain('Button');
  });

  it('leaves non-children annotations', () => {
    const code = "() => <span className='sb-annotation'>only</span>";
    const out = convert(FILE, HEADER, 'Basic', code);
    expect(out).toContain("<span className='sb-annotation'>only</span>");
  });
});

describe('story preamble', () => {
  const FILE = '/src/components/Table/Table.stories.tsx';
  const story = (module: string, name: string) => {
    const project = setup({ ...INDEXES, [FILE]: module });
    const sourceFile = project.getSourceFileOrThrow(FILE);
    const code = sourceFile.getVariableDeclarationOrThrow(name).getInitializerOrThrow().getText();
    return toCopyableCode(sourceFile, name, code, SRC, localDeclarations(sourceFile, name, code));
  };

  it('takes the data the story reads, transitively', () => {
    const out = story(
      `const base = [1, 2];
const rows = base.map(n => n * 2);
const unused = 3;
export const Basic = () => <Button rows={rows} />;`,
      'Basic',
    );
    expect(out).toContain('const base = [1, 2];');
    expect(out).toContain('const rows = base.map');
    expect(out).not.toContain('unused');
  });

  it('ignores property keys, JSX attributes and locals that only share a name', () => {
    const out = story(
      `const meta = { title: 'Table' };
const onRemove = () => {};
const now = 1;
export const Basic = () => {
  const now = 2;
  const columns = [{ meta: { description: 'x' } }];
  return <Button columns={columns} onRemove={() => now} />;
};`,
      'Basic',
    );
    expect(out).not.toContain("title: 'Table'");
    expect(out).not.toContain('const onRemove');
    expect(out).not.toContain('const now = 1');
  });

  it('turns Storybook spies into what they stand for', () => {
    const out = story(
      `import { fn } from 'storybook/test';
const onClick = fn().mockName('onClick');
const save = fn((id: string) => id).mockName('save');
export const Basic = () => <Button onClick={onClick} onSave={save} />;`,
      'Basic',
    );
    expect(out).toContain('const onClick = () => {};');
    expect(out).toContain('const save = (id: string) => id;');
    expect(out).not.toMatch(/\bfn\(|storybook\/test/);
  });
});
