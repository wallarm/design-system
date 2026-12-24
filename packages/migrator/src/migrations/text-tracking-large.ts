import { Node } from 'ts-morph';

import { DS_PACKAGE } from '../lib/jsx';
import type { Migration } from '../lib/types';

const HINT =
  'Large text utilities text-xl through text-7xl now include size-specific tracking: review heading widths and wrapping; use tracking-normal per element or set --tracking-xl through --tracking-7xl to 0 in your app theme to preserve the previous spacing';
const LARGE_TEXT = /\btext-(xl|[2-7]xl)\b/;

export const migration: Migration = {
  id: 'text-tracking-large',
  title: 'Review size-specific tracking on raw large text utilities',
  transform(file, ctx) {
    // ponytail: the runner scans JS/TS files importing the design system only;
    // CSS @apply and classes assembled dynamically across template chunks are not covered.
    const imported = file.getImportDeclarations().find(declaration => {
      const source = declaration.getModuleSpecifierValue();
      return source === DS_PACKAGE || source.startsWith(`${DS_PACKAGE}/`);
    });
    if (!imported) return;
    const found = file
      .getDescendants()
      .some(
        node =>
          (Node.isStringLiteral(node) ||
            Node.isNoSubstitutionTemplateLiteral(node) ||
            Node.isTemplateHead(node) ||
            Node.isTemplateMiddle(node) ||
            Node.isTemplateTail(node)) &&
          LARGE_TEXT.test(node.getLiteralText()),
      );
    if (found) ctx.report(imported, HINT);
  },
};
