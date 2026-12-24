import type { VariantMetadata } from '@wallarm-org/mcp-core';
import {
  type CallExpression,
  Node,
  type ObjectLiteralExpression,
  type Project,
  type SourceFile,
  SyntaxKind,
} from 'ts-morph';

/**
 * Parse CVA variants from component files using ts-morph AST.
 *
 * Supports two cva() call patterns:
 * 1. cva('base-classes', { variants: ... })  — string as first arg
 * 2. cva(['base', 'classes'], { variants: ... })  — array as first arg
 *
 * A variant set to a constant map (`color: colorMap`) or built from a constant object
 * (Badge's `Object.values(BadgeColorEnum).reduce()`) reads its options from that object;
 * any other dynamic variant is noted with no options.
 */

function findCvaCallsInFile(sourceFile: SourceFile): CallExpression[] {
  const calls: CallExpression[] = [];
  sourceFile.forEachDescendant(node => {
    if (node.isKind(SyntaxKind.CallExpression)) {
      const expr = node.getExpression();
      if (expr.getText() === 'cva') {
        calls.push(node);
      }
    }
  });
  return calls;
}

/** The object literal a constant is set to, followed through an import. */
function objectOf(node: Node): ObjectLiteralExpression | undefined {
  if (!node.isKind(SyntaxKind.Identifier)) return undefined;
  for (const def of node.getDefinitionNodes()) {
    if (!def.isKind(SyntaxKind.VariableDeclaration)) continue;
    let init = def.getInitializer();
    if (init?.isKind(SyntaxKind.AsExpression)) init = init.getExpression();
    if (init?.isKind(SyntaxKind.ObjectLiteralExpression)) return init;
  }
  return undefined;
}

const unquote = (text: string) => text.replace(/^['"]|['"]$/g, '');

function dynamicOptions(init: Node): string[] {
  const map = objectOf(init);
  if (map) {
    return map
      .getProperties()
      .flatMap(p => (Node.isPropertyAssignment(p) ? [unquote(p.getName())] : []));
  }
  // `Object.values(X)` / `Object.keys(X)`, possibly chained (`.reduce(…)`).
  const call = init
    .getDescendantsOfKind(SyntaxKind.CallExpression)
    .concat(init.isKind(SyntaxKind.CallExpression) ? [init] : [])
    .find(c => /^Object\.(values|keys)$/.test(c.getExpression().getText()));
  const source = call?.getArguments()[0];
  const obj = source && objectOf(source);
  if (!call || !obj) return [];
  const values = call.getExpression().getText() === 'Object.values';
  return obj.getProperties().flatMap(p => {
    if (!Node.isPropertyAssignment(p)) return [];
    if (!values) return [unquote(p.getName())];
    const value = p.getInitializer();
    return value && Node.isStringLiteral(value) ? [value.getLiteralValue()] : [];
  });
}

export function extractVariantsFromConfig(configObj: ObjectLiteralExpression): VariantMetadata[] {
  const results: VariantMetadata[] = [];
  const variantsProp = configObj.getProperty('variants');
  if (!variantsProp || !variantsProp.isKind(SyntaxKind.PropertyAssignment)) return results;

  const variantsInit = variantsProp.getInitializer();
  if (!variantsInit || !variantsInit.isKind(SyntaxKind.ObjectLiteralExpression)) return results;

  for (const prop of variantsInit.getProperties()) {
    if (!prop.isKind(SyntaxKind.PropertyAssignment)) continue;

    const variantName = prop.getName();
    const init = prop.getInitializer();

    if (init && init.isKind(SyntaxKind.ObjectLiteralExpression)) {
      // Static object: { small: '...', medium: '...', large: '...' }
      const options = init
        .getProperties()
        .filter(p => p.isKind(SyntaxKind.PropertyAssignment))
        .map(p => {
          const name = p.isKind(SyntaxKind.PropertyAssignment) ? p.getName() : '';
          // Remove quotes from property names like 'text-color'
          return name.replace(/^['"]|['"]$/g, '');
        })
        .filter(Boolean);
      results.push({ name: variantName, options });
    } else {
      // A map named by a constant (`color: colorMap`) or built from one
      // (`Object.values(ColorEnum).reduce(…)`); anything else keeps empty options.
      results.push({ name: variantName, options: init ? dynamicOptions(init) : [] });
    }
  }

  return results;
}

export function extractDefaultVariants(configObj: ObjectLiteralExpression): Record<string, string> {
  const defaults: Record<string, string> = {};
  const defaultsProp = configObj.getProperty('defaultVariants');
  if (!defaultsProp || !defaultsProp.isKind(SyntaxKind.PropertyAssignment)) return defaults;

  const init = defaultsProp.getInitializer();
  if (!init || !init.isKind(SyntaxKind.ObjectLiteralExpression)) return defaults;

  for (const prop of init.getProperties()) {
    if (!prop.isKind(SyntaxKind.PropertyAssignment)) continue;
    const value = prop
      .getInitializer()
      ?.getText()
      .replace(/^['"]|['"]$/g, '');
    if (value) {
      defaults[prop.getName()] = value;
    }
  }

  return defaults;
}

export function parseVariantsFromFile(sourceFile: SourceFile): VariantMetadata[] {
  const cvaCalls = findCvaCallsInFile(sourceFile);
  const allVariants: VariantMetadata[] = [];

  for (const call of cvaCalls) {
    const args = call.getArguments();
    // Config object is the last argument that is an object literal
    const configArg = args.find(a => a.isKind(SyntaxKind.ObjectLiteralExpression));
    if (!configArg || !configArg.isKind(SyntaxKind.ObjectLiteralExpression)) continue;

    const variants = extractVariantsFromConfig(configArg);
    const defaults = extractDefaultVariants(configArg);

    for (const v of variants) {
      if (defaults[v.name]) {
        v.defaultValue = defaults[v.name];
      }
    }

    allVariants.push(...variants);
  }

  return allVariants;
}

export function parseVariantsForComponent(
  project: Project,
  componentDir: string,
  componentName: string,
): VariantMetadata[] {
  const allVariants: VariantMetadata[] = [];
  const seenNames = new Set<string>();

  // Look for variants in classes.ts first (e.g., ButtonBase/classes.ts, Badge/classes.ts)
  const classesFile = project.getSourceFile(`${componentDir}/classes.ts`);
  if (classesFile) {
    for (const v of parseVariantsFromFile(classesFile)) {
      if (!seenNames.has(v.name)) {
        allVariants.push(v);
        seenNames.add(v.name);
      }
    }
  }

  // Then look in the main component file
  const mainFile = project.getSourceFile(`${componentDir}/${componentName}.tsx`);
  if (mainFile) {
    for (const v of parseVariantsFromFile(mainFile)) {
      if (!seenNames.has(v.name)) {
        allVariants.push(v);
        seenNames.add(v.name);
      }
    }
  }

  return allVariants;
}
