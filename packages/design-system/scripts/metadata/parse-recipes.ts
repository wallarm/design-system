import path from 'path';

import type { RecipeMetadata } from '@wallarm-org/mcp-core';
import type { ObjectLiteralExpression } from 'ts-morph';
import { Project, SyntaxKind } from 'ts-morph';

import { extractDefaultVariants, extractVariantsFromConfig } from './parse-variants.js';

/**
 * Reads `src/recipes/index.ts`: each `export const name = …` is one recipe. Its role is the first
 * line of its JSDoc; a recipe aliased from a component's `classes.ts` takes its variants and
 * defaults from that file's `cva()` config, a `…PartRecipe` from the recipe it composes, and a local
 * `cva()` from its own config. The `VariantProps` type re-export is not listed.
 */
export function parseRecipes(indexFile: string): RecipeMetadata[] {
  const project = new Project({ skipAddingFilesFromTsConfig: true });
  const index = project.addSourceFileAtPath(indexFile);
  // `src/recipes/index.ts` → the package root, so sources read `src/components/X/classes.ts`.
  const root = path.resolve(path.dirname(indexFile), '../..');
  const rel = (file: string) => path.relative(root, file).split(path.sep).join('/');

  // Local import binding → the module file it comes from and the name it has there.
  const origins = new Map<string, { file: string; imported: string }>();
  for (const decl of index.getImportDeclarations()) {
    const spec = decl.getModuleSpecifierValue();
    if (!spec.startsWith('.')) continue;
    for (const named of decl.getNamedImports()) {
      const local = named.getAliasNode()?.getText() ?? named.getName();
      const file = `${path.resolve(path.dirname(indexFile), spec)}.ts`;
      origins.set(local, { file, imported: named.getName() });
    }
  }

  return index.getVariableStatements().flatMap(statement => {
    if (!statement.isExported()) return [];
    const role = (statement.getJsDocs()[0]?.getDescription() ?? '')
      .replace(/@experimental/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    return statement.getDeclarations().map(decl => {
      const name = decl.getName();
      const kind = name.endsWith('Recipe')
        ? 'recipe'
        : name.endsWith('Classes')
          ? 'classes'
          : 'util';
      const init = decl.getInitializer();
      // `x` or `x()`: a classes string may be a recipe called with no variants. A `…PartRecipe`
      // arrow composes an imported or local recipe: the first one it calls gives the variants.
      const callee = init?.isKind(SyntaxKind.ArrowFunction)
        ? init
            .getDescendantsOfKind(SyntaxKind.CallExpression)
            .map(c => c.getExpression())
            .find(e => origins.has(e.getText()) || index.getVariableDeclaration(e.getText()))
        : init?.isKind(SyntaxKind.CallExpression)
          ? init.getExpression()
          : init;
      const symbol = callee?.isKind(SyntaxKind.Identifier) ? callee.getText() : undefined;
      const origin = symbol ? origins.get(symbol) : undefined;
      const variants: Record<string, string[]> = {};
      let defaults: Record<string, string> = {};
      // A local `cva(…)` (`toggleButtonRecipe`) carries its config itself, and a part recipe of it
      // reads that `cva(…)`.
      const local =
        symbol === 'cva'
          ? init?.asKind(SyntaxKind.CallExpression)
          : symbol && !origin
            ? index.getVariableDeclaration(symbol)?.getInitializerIfKind(SyntaxKind.CallExpression)
            : undefined;
      if (kind === 'recipe' && (local || (symbol && origin))) {
        const call =
          local ??
          (origin &&
            project
              .addSourceFileAtPath(origin.file)
              .getVariableDeclaration(origin.imported)
              ?.getInitializerIfKind(SyntaxKind.CallExpression));
        const config = call
          ?.getArguments()
          .find((a): a is ObjectLiteralExpression => a.isKind(SyntaxKind.ObjectLiteralExpression));
        if (config) {
          for (const v of extractVariantsFromConfig(config)) variants[v.name] = v.options;
          defaults = extractDefaultVariants(config);
        }
      }
      return {
        name,
        kind,
        role,
        variants,
        defaults,
        source: rel(origin?.file ?? indexFile),
        import: '@wallarm-org/design-system/recipes',
      } satisfies RecipeMetadata;
    });
  });
}
