import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import { describe, expect, it } from '@rstest/core';
import type { ComponentMetadata, DesignSystemMetadata } from '@wallarm-org/mcp-core';
import { designSystemMetadataSchema } from '@wallarm-org/mcp-core';
import { Project } from 'ts-morph';
import { formatError } from 'zod/v4/core';

import { INTERNAL_COMPONENTS } from '../internal.js';
import { parseComponentDescription } from '../parse-description.js';
import { parseExamples } from '../parse-examples.js';
import { parseComponentProps } from '../parse-props.js';
import { parseTokens } from '../parse-tokens.js';
import { parseVariantsForComponent } from '../parse-variants.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../../..');

describe('metadata generation (integration)', () => {
  const tsconfigPath = path.join(ROOT, 'tsconfig.app.json');
  const project = new Project({ tsConfigFilePath: tsconfigPath });
  const componentsDir = path.join(ROOT, 'src/components');
  const themeDir = path.join(ROOT, 'src/theme');

  const componentDirs = fs
    .readdirSync(componentsDir, { withFileTypes: true })
    .filter(d => d.isDirectory() && !INTERNAL_COMPONENTS.has(d.name))
    .map(d => d.name);

  const components: ComponentMetadata[] = componentDirs.map(name => {
    const dir = path.join(componentsDir, name);
    const { mainProps, subComponents } = parseComponentProps(project, dir, name);
    const variants = parseVariantsForComponent(project, dir, name);
    const examples = parseExamples(project, dir, name);
    const description = parseComponentDescription(project, dir, name);
    return {
      name,
      ...(description && { description }),
      importPath: `@wallarm-org/design-system/${name}`,
      props: mainProps,
      variants,
      subComponents: subComponents.map(sc => ({ name: sc.name, props: sc.props })),
      examples,
    };
  });

  const tokens = parseTokens({ themeDir });

  const metadata: DesignSystemMetadata = {
    version: '0.2.1',
    generatedAt: new Date().toISOString(),
    components,
    tokens,
  };

  it('generates valid metadata that passes Zod schema', () => {
    const result = designSystemMetadataSchema.safeParse(metadata);
    if (!result.success) {
      console.error(formatError(result.error));
    }
    expect(result.success).toBe(true);
  });

  it('contains all component directories', () => {
    expect(components.length).toBe(componentDirs.length);
    expect(components.length).toBeGreaterThanOrEqual(40);
  });

  it('omits internal components, none of which the root barrel exports', () => {
    const barrel = fs.readFileSync(path.join(ROOT, 'src/index.ts'), 'utf-8');
    for (const name of INTERNAL_COMPONENTS) {
      expect(fs.existsSync(path.join(componentsDir, name)), name).toBe(true);
      expect(componentDirs).not.toContain(name);
      expect(barrel, name).not.toContain(`components/${name}'`);
    }
  });

  it('Button component has props and variants', () => {
    const button = components.find(c => c.name === 'Button');
    expect(button).toBeDefined();
    expect(button!.props.length).toBeGreaterThan(0);
    expect(button!.variants.length).toBeGreaterThan(0);
  });

  it('Alert component has sub-components', () => {
    const alert = components.find(c => c.name === 'Alert');
    expect(alert).toBeDefined();
    expect(alert!.subComponents.length).toBeGreaterThan(0);
  });

  it('Button component has examples', () => {
    const button = components.find(c => c.name === 'Button');
    expect(button).toBeDefined();
    expect(button!.examples.length).toBeGreaterThan(0);
    expect(button!.examples[0]?.name).toBe('Basic');
  });

  it('CodeSnippet has a description from the story meta', () => {
    const codeSnippet = components.find(c => c.name === 'CodeSnippet');

    expect(codeSnippet).toBeDefined();
    expect(codeSnippet!.description).toMatch(
      /^A block of code to be read and copied, never edited/,
    );
  });

  it('all components have examples array', () => {
    for (const component of components) {
      expect(Array.isArray(component.examples)).toBe(true);
    }
  });

  it('tokens include all expected categories', () => {
    const names = tokens.map(t => t.name);
    expect(names).toContain('colors-primary');
    expect(names).toContain('spacing');
    expect(names).toContain('typography');
    expect(names).toContain('semantic');
    expect(names).toContain('semantic-dark');
  });
});
