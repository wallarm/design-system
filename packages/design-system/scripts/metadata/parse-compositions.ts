import path from 'path';

import type { CompositionMetadata } from '@wallarm-org/mcp-core';
import { Project, type SourceFile, SyntaxKind } from 'ts-morph';

import { parseStoryFile } from './parse-examples.js';
import { withPublicImports } from './story-source.js';

/** The file's own declarations with public imports: no Storybook meta, no story type. */
const ownCode = (file: SourceFile, srcDir: string): string => {
  const code = file
    .getStatements()
    .filter(
      s =>
        !s.isKind(SyntaxKind.ImportDeclaration) &&
        !s.isKind(SyntaxKind.ExportAssignment) &&
        s.asKind(SyntaxKind.VariableStatement)?.getDeclarations()[0]?.getName() !== 'meta',
    )
    // Full text, so a comment above a declaration stays.
    .map(s => s.getFullText())
    .join('')
    .replaceAll(': StoryFn<typeof meta>', '')
    .trim();
  return withPublicImports(file, code, srcDir);
};

/** The lab's compositions (`src/lab/Recipes/<Name>`): each story whole, and the files beside it. */
export const parseCompositions = (srcDir: string): CompositionMetadata[] => {
  const dir = path.join(srcDir, 'lab/Recipes');
  const project = new Project();
  const files = project.addSourceFilesAtPaths([`${dir}/*/*.{ts,tsx}`, `!${dir}/*/*.test.tsx`]);
  return files
    .filter(file => file.getBaseName().endsWith('.stories.tsx'))
    .map(story => {
      const name = path.basename(story.getDirectoryPath());
      const example = parseStoryFile(story, {
        componentName: name,
        storyFile: story.getBaseName(),
        srcDir,
      }).find(e => e.name === name);
      return {
        name,
        description: example?.description ?? '',
        code: ownCode(story, srcDir),
        files: files
          .filter(file => file !== story && file.getDirectoryPath() === story.getDirectoryPath())
          .map(file => ({ path: file.getBaseName(), code: ownCode(file, srcDir) })),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
};
