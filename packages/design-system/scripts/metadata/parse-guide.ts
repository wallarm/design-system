import fs from 'fs';
import path from 'path';
import { Node, Project, type SourceFile } from 'ts-morph';
import type { ComponentGuide } from '@wallarm-org/mcp-core';
import { parseFrontmatter, splitSections } from './parse-guidelines.js';
import { referencedNames, toCopyableCode } from './story-source.js';

// Guide modules are read syntactically, like stories: no type checker needed.
const guideProject = new Project();

const DODONT = /^```dodont\r?\n([\s\S]*?)^```[ \t]*$/gm;
const SIDE = /^(do|dont):\s*(\w+)\s*\|\s*(.+)$/gm;

/** Names a top-level statement declares (`const a = …, b = …`, a function, class, type or enum). */
const declaredNames = (statement: Node): string[] => {
  if (Node.isVariableStatement(statement)) return statement.getDeclarations().map(d => d.getName());
  if (
    Node.isFunctionDeclaration(statement) ||
    Node.isClassDeclaration(statement) ||
    Node.isInterfaceDeclaration(statement) ||
    Node.isTypeAliasDeclaration(statement) ||
    Node.isEnumDeclaration(statement)
  )
    return [statement.getName() ?? ''].filter(Boolean);
  return [];
};

/**
 * Module-level declarations an instance needs (data such as a list collection, a shared helper),
 * followed transitively, in source order and without `export`, so its code pastes and runs as is.
 */
const localDeclarations = (
  module: SourceFile,
  exportName: string,
  code: string,
): string | undefined => {
  const candidates = module
    .getStatements()
    .map(statement => ({ statement, names: declaredNames(statement) }))
    .filter(({ names }) => names.length > 0 && !names.includes(exportName));
  const project = module.getProject();
  const picked = new Set<Node>();
  const used = referencedNames(project, `const __instance = ${code};`);
  for (let grew = true; grew; ) {
    grew = false;
    for (const { statement, names } of candidates)
      if (!picked.has(statement) && names.some(name => used.has(name))) {
        picked.add(statement);
        for (const name of referencedNames(project, statement.getText())) used.add(name);
        grew = true;
      }
  }
  if (picked.size === 0) return undefined;
  return candidates
    .filter(({ statement }) => picked.has(statement))
    .map(({ statement }) => statement.getText().replace(/^export\s+/, ''))
    .join('\n\n');
};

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
