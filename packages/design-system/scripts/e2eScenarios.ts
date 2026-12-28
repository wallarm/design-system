import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { ts } from 'ts-morph';

import { dsFolder } from './dsFolder';

const COMPONENTS = path.resolve(import.meta.dirname, '../src/components');

const isCallOf = (node: ts.Node, callee: string, title?: string): node is ts.CallExpression =>
  ts.isCallExpression(node) &&
  node.expression.getText() === callee &&
  (title === undefined ||
    (node.arguments[0] !== undefined &&
      ts.isStringLiteralLike(node.arguments[0]) &&
      node.arguments[0].text === title));

function titlesIn(file: ts.SourceFile): string[] {
  const functions = new Map<string, ts.Node>();
  const collect = (node: ts.Node) => {
    if ((ts.isFunctionDeclaration(node) || ts.isVariableDeclaration(node)) && node.name) {
      functions.set(node.name.getText(), node);
    }
    ts.forEachChild(node, collect);
  };
  collect(file);

  const takesScreenshot = (root: ts.Node): boolean => {
    const seen = new Set<ts.Node>();
    const visit = (node: ts.Node): boolean => {
      if (ts.isIdentifier(node) && node.text === 'toHaveScreenshot') return true;
      if (ts.isCallExpression(node)) {
        const called = functions.get(node.expression.getText());
        if (called && !seen.has(called)) {
          seen.add(called);
          if (visit(called)) return true;
        }
      }
      return ts.forEachChild(node, visit) ?? false;
    };
    return visit(root);
  };

  const titles: string[] = [];
  const visit = (node: ts.Node) => {
    if (isCallOf(node, 'test.describe', 'Visual')) return;
    if (isCallOf(node, 'test')) {
      const [title] = node.arguments;
      if (title && !takesScreenshot(node)) {
        if (ts.isTemplateExpression(title)) {
          titles.push(
            [title.head.text, ...title.templateSpans.map(span => span.literal.text)].join('*'),
          );
        } else if (ts.isStringLiteralLike(title)) {
          titles.push(title.text);
        }
      }
      return;
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return titles;
}

/**
 * The titles of a DS folder's e2e tests that check behavior, not a screenshot. A `${…}` in a title
 * reads `*`.
 */
export function e2eScenarios(folder: string): string[] {
  const dir = path.join(COMPONENTS, folder);
  return readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .filter(name => name.endsWith('.e2e.ts'))
    .sort()
    .flatMap(name =>
      titlesIn(
        ts.createSourceFile(
          name,
          readFileSync(path.join(dir, name), 'utf8'),
          ts.ScriptTarget.Latest,
          true,
        ),
      ),
    );
}

/** The e2e scenarios of the DS component a lab twin answers to. */
export function dsScenarios(twin: string): string[] {
  const folder = dsFolder(twin);
  return folder ? e2eScenarios(folder) : [];
}
