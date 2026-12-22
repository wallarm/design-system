import { describe, expect, it } from '@rstest/core';
import { Project } from 'ts-morph';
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
