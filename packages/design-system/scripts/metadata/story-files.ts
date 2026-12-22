// No relative imports: `packages/claude-design` loads this file with Node's own TypeScript
// support (`createRequire`), which does not map `./x.js` to `./x.ts`.
import path from 'path';

import { type Node, type Project, type SourceFile, SyntaxKind } from 'ts-morph';

/** Every `*.stories.tsx` under `componentDir`: `{Name}.stories.tsx` first, rest sorted. */
export const findStoryFiles = (project: Project, componentDir: string): string[] => {
  const fs = project.getFileSystem();
  const found = new Set<string>();

  const walk = (dir: string) => {
    if (!fs.directoryExistsSync(dir)) return;
    for (const entry of fs.readDirSync(dir)) {
      const full = path.join(dir, path.basename(entry.name));
      if (entry.isDirectory) walk(full);
      else if (entry.isFile && full.endsWith('.stories.tsx')) found.add(full);
    }
  };
  walk(componentDir);
  // Source files created in memory but never saved are invisible to the file system.
  for (const sf of project.getSourceFiles(`${componentDir}/**/*.stories.tsx`)) {
    found.add(sf.getFilePath());
  }
  const all = [...found];

  const main = path.join(componentDir, `${path.basename(componentDir)}.stories.tsx`);
  return [...all.filter(f => f === main), ...all.filter(f => f !== main).sort()];
};

const unwrap = (node: Node): Node => {
  let n = node;
  while (
    n.isKind(SyntaxKind.SatisfiesExpression) ||
    n.isKind(SyntaxKind.AsExpression) ||
    n.isKind(SyntaxKind.ParenthesizedExpression)
  ) {
    n = n.getExpression();
  }
  return n;
};

/** The object literal of the default-exported `meta`, following one identifier hop. */
export const readMeta = (sourceFile: SourceFile) => {
  const assignment = sourceFile.getExportAssignment(a => !a.isExportEquals());
  if (!assignment) return undefined;

  let target = unwrap(assignment.getExpression());
  if (target.isKind(SyntaxKind.Identifier)) {
    const init = sourceFile.getVariableDeclaration(target.getText())?.getInitializer();
    if (!init) return undefined;
    target = unwrap(init);
  }
  return target.asKind(SyntaxKind.ObjectLiteralExpression);
};

/** The `title` of the default-exported `meta` object. */
export const readStoryTitle = (sourceFile: SourceFile): string | undefined => {
  const title = readMeta(sourceFile)?.getProperty('title');
  if (!title?.isKind(SyntaxKind.PropertyAssignment)) return undefined;
  const value = title.getInitializer();
  return value?.isKind(SyntaxKind.StringLiteral) ||
    value?.isKind(SyntaxKind.NoSubstitutionTemplateLiteral)
    ? value.getLiteralText()
    : undefined;
};
