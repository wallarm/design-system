import { Node, SyntaxKind } from 'ts-morph';

import { findComponentElements, getAttribute, hasSpread } from '../lib/jsx';
import type { Migration } from '../lib/types';

const HINT = 'Clickable Badge behavior changed';
const CLICK =
  'now role="button", a tab stop, Enter/Space click it, and the click is no longer stopped: check parents with their own click handler, nested interactive elements and role-based tests';
const CHILD =
  'the child component gets role="button" and tabIndex: if it renders a link or button, move the handler to it or review';

export const migration: Migration = {
  id: 'badge-clickable-role',
  title: 'Badge: a clickable Badge is a button and no longer stops click propagation',
  transform(file, ctx) {
    for (const el of findComponentElements(file, 'Badge')) {
      const onClick = getAttribute(el, 'onClick');
      if (!onClick && !hasSpread(el)) continue;
      const tag = el.getTagNameNode();
      const name = Node.isPropertyAccessExpression(tag) ? tag.getExpression() : tag;
      const declaration = name
        .getSymbol()
        ?.getDeclarations()
        .find(node => Node.isImportSpecifier(node) || Node.isNamespaceImport(node));
      const imported = declaration?.getFirstAncestorByKind(SyntaxKind.ImportDeclaration);
      // A local binding shadowing the import is not a design-system Badge.
      if (!imported) continue;

      let detail = onClick ? CLICK : 'onClick may come from spread props, review manually';
      const asChild = getAttribute(el, 'asChild');
      const initializer = asChild?.getInitializer();
      const childDisabled =
        initializer &&
        Node.isJsxExpression(initializer) &&
        initializer.getExpression()?.getKind() === SyntaxKind.FalseKeyword;
      if (onClick && asChild && !childDisabled) {
        const parent = el.getParent();
        const children = Node.isJsxElement(parent) ? parent.getJsxChildren() : [];
        const child = children.find(node => !Node.isJsxText(node) || node.getText().trim() !== '');
        const opening = child && Node.isJsxElement(child) ? child.getOpeningElement() : child;
        const native =
          (opening && Node.isJsxSelfClosingElement(opening)) ||
          (opening && Node.isJsxOpeningElement(opening));
        const childTag = native ? opening.getTagNameNode().getText() : undefined;
        const interactive =
          childTag === 'button' ||
          childTag === 'input' ||
          (childTag === 'a' && native && getAttribute(opening, 'href'));
        if (!interactive) detail = `${detail}; ${CHILD}`;
      }
      // Attach to the import so the runner leaves the source byte-for-byte unchanged.
      ctx.report(
        imported,
        `${HINT}: ${tag.getText()} at line ${el.getStartLineNumber()}: ${detail}`,
      );
    }
  },
};
