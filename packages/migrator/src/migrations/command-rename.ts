import { type ExportSpecifier, Node, SyntaxKind } from 'ts-morph';

import { DS_PACKAGE } from '../lib/jsx';
import type { Migration } from '../lib/types';

const OLD_SUBPATH = `${DS_PACKAGE}/SearchModal`;
const NEW_SUBPATH = `${DS_PACKAGE}/Command`;

const RENAMES: Record<string, string> = {
  SearchModal: 'Command',
  SearchModalProps: 'CommandProps',
  SearchModalBody: 'CommandBody',
  SearchModalBodyProps: 'CommandBodyProps',
  SearchModalContent: 'CommandContent',
  SearchModalContentProps: 'CommandContentProps',
  SearchModalEmpty: 'CommandEmpty',
  SearchModalEmptyProps: 'CommandEmptyProps',
  SearchModalFooter: 'CommandFooter',
  SearchModalFooterProps: 'CommandFooterProps',
  SearchModalGroup: 'CommandGroup',
  SearchModalGroupProps: 'CommandGroupProps',
  SearchModalGroupLabel: 'CommandGroupLabel',
  SearchModalGroupLabelProps: 'CommandGroupLabelProps',
  SearchModalInput: 'CommandInput',
  SearchModalInputProps: 'CommandInputProps',
  SearchModalItem: 'CommandItem',
  SearchModalItemProps: 'CommandItemProps',
  SearchModalTrigger: 'CommandTrigger',
  SearchModalTriggerProps: 'CommandTriggerProps',
  useSearchModalContext: 'useCommandContext',
};

const renamed = (name: string) => (Object.hasOwn(RENAMES, name) ? RENAMES[name] : undefined);

const HINT = 'SearchModal was renamed to Command';
const OLD_SLOT = 'search-modal';

/** Identifiers that already name something in this file (a `Command` icon import, say). */
function takenNames(file: Node): Set<string> {
  return new Set(file.getDescendantsOfKind(SyntaxKind.Identifier).map(id => id.getText()));
}

const isDsSpecifier = (spec: string | undefined) =>
  spec === DS_PACKAGE || spec === OLD_SUBPATH || spec === NEW_SUBPATH;

/** `export { X }` / `export { X } from '…'` → `export { New as X }`: the file's public name stays. */
function renameExportSpecifier(spec: ExportSpecifier, newName: string, oldName: string): void {
  spec.getNameNode().replaceWithText(newName);
  if (!spec.getAliasNode()) spec.setAlias(oldName);
}

export const migration: Migration = {
  id: 'command-rename',
  title: 'SearchModal → Command (all SearchModal* exports)',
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
        ctx.report(lit, `${HINT}: import from '${NEW_SUBPATH}' and use the Command* names`);
      } else if (value.includes(OLD_SLOT)) {
        ctx.report(
          lit,
          `${HINT}: data-slot 'search-modal*' is now 'command*', update this selector`,
        );
      }
    }
  },
};
