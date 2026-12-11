// R324: `"sideEffects": ["*.css"]` lets a bundler drop a module nothing imports from. That is
// safe only while loading a module does nothing a reader of another module could see.
import { describe, expect, it } from '@rstest/core';
import { Node, Project, type Statement, SyntaxKind } from 'ts-morph';
import { resolve } from 'node:path';

const SRC = resolve(__dirname, '..');

const DECLARATIONS = new Set([
  SyntaxKind.ImportDeclaration,
  SyntaxKind.ImportEqualsDeclaration,
  SyntaxKind.ExportDeclaration,
  SyntaxKind.ExportAssignment,
  SyntaxKind.FunctionDeclaration,
  SyntaxKind.ClassDeclaration,
  SyntaxKind.InterfaceDeclaration,
  SyntaxKind.TypeAliasDeclaration,
  SyntaxKind.EnumDeclaration,
  SyntaxKind.ModuleDeclaration,
  SyntaxKind.VariableStatement,
  SyntaxKind.EmptyStatement,
]);

const unwrap = (node: Node): Node =>
  Node.isParenthesizedExpression(node) || Node.isAsExpression(node)
    ? unwrap(node.getExpression())
    : node;

/** `globalThis.x ??= …` or `globalThis[Symbol.for(…)] ??= …`, through parens and casts. */
function isRealmInstall(statement: Statement): boolean {
  if (!Node.isExpressionStatement(statement)) return false;
  const expr = unwrap(statement.getExpression());
  if (!Node.isBinaryExpression(expr)) return false;
  if (expr.getOperatorToken().getKind() !== SyntaxKind.QuestionQuestionEqualsToken) return false;
  const left = unwrap(expr.getLeft());
  if (!Node.isPropertyAccessExpression(left) && !Node.isElementAccessExpression(left)) {
    return false;
  }
  return unwrap(left.getExpression()).getText() === 'globalThis';
}

/** `Part.displayName = '…'`: a write to the module's own component. */
function isDisplayName(statement: Statement): boolean {
  if (!Node.isExpressionStatement(statement)) return false;
  const expr = statement.getExpression();
  if (!Node.isBinaryExpression(expr)) return false;
  if (expr.getOperatorToken().getKind() !== SyntaxKind.EqualsToken) return false;
  const left = expr.getLeft();
  return (
    Node.isPropertyAccessExpression(left) &&
    left.getName() === 'displayName' &&
    Node.isIdentifier(left.getExpression()) &&
    Node.isStringLiteral(expr.getRight())
  );
}

/** `if (DEV) { <realm installs> }`. */
function isGuardedInstall(statement: Statement): boolean {
  if (!Node.isIfStatement(statement) || statement.getElseStatement()) return false;
  const then = statement.getThenStatement();
  const body = Node.isBlock(then) ? then.getStatements() : [then as Statement];
  return body.every(isRealmInstall);
}

function moduleLevelProblems(): string[] {
  const project = new Project({ skipAddingFilesFromTsConfig: true });
  project.addSourceFilesAtPaths([
    `${SRC}/**/*.{ts,tsx}`,
    `!${SRC}/**/*.test.*`,
    `!${SRC}/**/*.d.ts`,
    `!${SRC}/tests/**`,
    `!${SRC}/contract/**`,
  ]);
  const problems: string[] = [];
  for (const file of project.getSourceFiles()) {
    for (const statement of file.getStatements()) {
      if (DECLARATIONS.has(statement.getKind())) continue;
      if (isRealmInstall(statement) || isGuardedInstall(statement) || isDisplayName(statement)) {
        continue;
      }
      const rel = file.getFilePath().slice(SRC.length + 1);
      problems.push(`${rel}:${statement.getStartLineNumber()}`);
    }
  }
  return problems;
}

describe('sideEffects (R324)', () => {
  it('every module-level statement is a declaration, an import or export, or a realm install', () => {
    expect(moduleLevelProblems()).toEqual([]);
  });
});
