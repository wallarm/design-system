import { type ExportSpecifier, Node, SyntaxKind } from 'ts-morph';

import { DS_PACKAGE } from '../lib/jsx';
import type { Migration } from '../lib/types';

const OLD_SUBPATH = `${DS_PACKAGE}/BulkBar`;
const NEW_SUBPATH = `${DS_PACKAGE}/ActionBar`;

const RENAMES: Record<string, string> = {
  BulkBarSummary: 'ActionBarSelection',
  BulkBarSummaryCount: 'ActionBarCount',
  BulkBarSummarySelectAll: 'ActionBarSelectAll',
  BulkBarSummaryClear: 'ActionBarClear',
  BulkBarSummarySeparator: 'ActionBarSeparator',
  SelectionBulkBar: 'SelectionActionBar',
  SelectionBulkBarPlacement: 'SelectionActionBarPlacement',
  BulkBarSummaryProps: 'ActionBarSelectionProps',
  BulkBarSummaryCountProps: 'ActionBarCountProps',
  BulkBarSummarySelectAllProps: 'ActionBarSelectAllProps',
  BulkBarSummaryClearProps: 'ActionBarClearProps',
  SelectionBulkBarProps: 'SelectionActionBarProps',
};

const renamed = (name: string) => (Object.hasOwn(RENAMES, name) ? RENAMES[name] : undefined);

const HINT = 'BulkBar was renamed to ActionBar';
const OLD_SLOT = 'bulk-bar';

/** Identifiers that already name something in this file (a `Command` icon import, say). */
function takenNames(file: Node): Set<string> {
  return new Set(file.getDescendantsOfKind(SyntaxKind.Identifier).map(id => id.getText()));
}

const isDsSpecifier = (spec: string | undefined) =>
  spec === DS_PACKAGE ||
  spec === OLD_SUBPATH ||
  spec === NEW_SUBPATH ||
  spec === `${DS_PACKAGE}/Table` ||
  spec === `${DS_PACKAGE}/Selection` ||
  spec === `${DS_PACKAGE}/MessageActions`;

/** `export { X }` / `export { X } from '…'` → `export { New as X }`: the file's public name stays. */
function renameExportSpecifier(spec: ExportSpecifier, newName: string, oldName: string): void {
  spec.getNameNode().replaceWithText(newName);
  if (!spec.getAliasNode()) spec.setAlias(oldName);
}

export const migration: Migration = {
  id: 'action-bar-rename',
  title: 'BulkBar → ActionBar, toolbar keyboard navigation and selectors',
  transform(file, ctx) {
    const taken = takenNames(file);

    // Re-exports straight from the design system.
    for (const decl of file.getExportDeclarations()) {
      const spec = decl.getModuleSpecifierValue();
      if (!isDsSpecifier(spec)) continue;
      if (spec === OLD_SUBPATH) decl.setModuleSpecifier(NEW_SUBPATH);
      for (const named of decl.getNamedExports()) {
        const newName = renamed(named.getName());
        if (newName) renameExportSpecifier(named, newName, named.getName());
      }
    }

    for (const decl of file.getImportDeclarations()) {
      const spec = decl.getModuleSpecifierValue();
      if (!isDsSpecifier(spec)) continue;
      if (
        decl.getNamespaceImport() ||
        decl
          .getNamedImports()
          .some(named =>
            /^(Table|TableActionBar|SelectionBulkBar|SelectionActionBar|MessageActions)$/.test(
              named.getName(),
            ),
          )
      ) {
        ctx.report(
          decl,
          'Action bars now have one Tab stop with arrow-key navigation; MessageActions has role toolbar; update table--bulk-bar-summary--clear to table--action-bar--selection--clear and selection--bulk-bar to selection--action-bar',
        );
      }
      if (spec === OLD_SUBPATH) decl.setModuleSpecifier(NEW_SUBPATH);

      for (const named of decl.getNamedImports()) {
        const oldName = named.getName();
        const newName = renamed(oldName);
        const nameNode = named.getNameNode();
        if (!newName || !Node.isIdentifier(nameNode)) continue;
        // Aliased, or the new name already means something here: keep the local name.
        if (named.getAliasNode() || taken.has(newName)) {
          nameNode.replaceWithText(newName);
          if (!named.getAliasNode()) named.setAlias(oldName);
          continue;
        }
        const refs = nameNode
          .findReferencesAsNodes()
          .filter(ref => ref.getSourceFile() === file && ref !== nameNode);
        for (const ref of refs) {
          const parent = ref.getParent();
          if (Node.isExportSpecifier(parent)) {
            if (parent.getNameNode() === ref) renameExportSpecifier(parent, newName, oldName);
          } else if (Node.isShorthandPropertyAssignment(parent)) {
            parent.replaceWithText(`${oldName}: ${newName}`);
          } else {
            ref.replaceWithText(newName);
          }
        }
        nameNode.replaceWithText(newName);
      }

      const ns = decl.getNamespaceImport();
      if (!ns) continue;
      for (const ref of ns.findReferencesAsNodes()) {
        if (ref.getSourceFile() !== file) continue;
        const parent = ref.getParent();
        const member = Node.isPropertyAccessExpression(parent)
          ? parent.getExpression() === ref && parent.getNameNode()
          : Node.isQualifiedName(parent) && parent.getLeft() === ref && parent.getRight();
        const next = member && renamed(member.getText());
        if (member && next) member.replaceWithText(next);
      }
    }

    // What can't be rewritten safely: old data-slot selectors and the old subpath in
    // dynamic `import()` / `vi.mock()` strings (member names there depend on runtime use).
    for (const lit of [
      ...file.getDescendantsOfKind(SyntaxKind.StringLiteral),
      ...file.getDescendantsOfKind(SyntaxKind.NoSubstitutionTemplateLiteral),
    ]) {
      const value = lit.getLiteralValue();
      if (value === OLD_SUBPATH) {
        ctx.report(lit, `${HINT}: import from '${NEW_SUBPATH}' and use the ActionBar* names`);
      } else if (value.includes(OLD_SLOT)) {
        ctx.report(
          lit,
          `${HINT}: data-slot 'bulk-bar-summary*' is now 'action-bar-*'; selection-bulk-bar is selection-action-bar; test IDs nest under --action-bar--selection`,
        );
      }
    }
  },
};
