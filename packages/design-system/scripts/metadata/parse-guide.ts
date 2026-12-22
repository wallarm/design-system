import fs from 'fs';
import path from 'path';

import type { ComponentGuide } from '@wallarm-org/mcp-core';
import { Project } from 'ts-morph';

import { parseFrontmatter, splitSections } from './parse-guidelines.js';
import { localDeclarations, toCopyableCode } from './story-source.js';

// Guide modules are read syntactically, like stories: no type checker needed.
const guideProject = new Project();

const DODONT = /^```dodont\r?\n([\s\S]*?)^```[ \t]*$/gm;
const SIDE = /^(do|dont):\s*(\w+)\s*\|\s*(.+)$/gm;

/** `<Name>.guide.md` under the component folder: beside the component or beside its stories. */
const findGuide = (componentDir: string, name: string): string | undefined => {
  const file = `${name}.guide.md`;
  for (const dir of [componentDir, path.join(componentDir, 'stories')]) {
    const candidate = path.join(dir, file);
    if (fs.existsSync(candidate)) return candidate;
  }
  return undefined;
};

/**
 * The component guide (`<Name>.guide.md`, Do / Don't instances in `<Name>.guide.tsx`) as agent-ready
 * markdown: each ```dodont pair becomes a Do and a Don't paragraph with the instance's paste-ready code,
 * and a `[[Enter]]` key cap becomes `Enter` in code.
 */
export const parseComponentGuide = (
  componentDir: string,
  name: string,
): ComponentGuide | undefined => {
  const mdPath = findGuide(componentDir, name);
  if (!mdPath) return undefined;

  const source = fs.readFileSync(mdPath, 'utf-8');
  const front = parseFrontmatter(source);
  const examples = front?.data.examples;

  const tsxPath = mdPath.replace(/\.md$/, '.tsx');
  const module =
    guideProject.getSourceFile(tsxPath) ?? guideProject.addSourceFileAtPathIfExists(tsxPath);
  const srcDir = path.resolve(componentDir, '../..');
  const instance = (exportName: string): string | undefined => {
    const init = module?.getVariableDeclaration(exportName)?.getInitializer();
    if (!init || !module) return undefined;
    const code = init.getText();
    const preamble = localDeclarations(module, exportName, code);
    return toCopyableCode(module, exportName, code, srcDir, preamble);
  };

  const markdown = (front?.body ?? source)
    // Key caps and site links in the authored text only, before the instances' code is inlined.
    .replace(/\[\[([^\]\n]+)\]\]/g, '`$1`')
    // A docs-site link (`[Icons](/foundations/icons)`) leads nowhere for an agent: keep its text.
    .replace(/\[([^\]\n]+)\]\(\/[^)\s]*\)/g, '$1')
    .replace(DODONT, (block, body: string) => {
      const sides = [...body.matchAll(SIDE)];
      if (sides.length === 0) return block;
      return sides
        .map(([, kind, exportName = '', caption = '']) => {
          const code = instance(exportName);
          const label = kind === 'do' ? '**Do:**' : "**Don't:**";
          return [`${label} ${caption.trim()}`, ...(code ? ['', '```tsx', code, '```'] : [])].join(
            '\n',
          );
        })
        .join('\n\n');
    })
    .trim();

  return {
    ...(Array.isArray(examples) && examples.length > 0 && { examples: examples.map(String) }),
    markdown,
    sections: splitSections(markdown).sections,
  };
};
