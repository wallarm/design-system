import { type ImportDeclaration, SyntaxKind } from 'ts-morph';

import { DS_PACKAGE, getAttribute, hasSpread } from '../lib/jsx';
import type { Migration } from '../lib/types';

const SELECTOR =
  /\[data-(?:scope\s*=\s*['"]?scroll-area|part\s*=\s*['"]?(?:viewport|scrollbar|thumb|corner))\b/;
const TEST_ID = /--(?:scrollbar(?:--thumb)?|corner)\b|--container--(?!viewport\b)/;
const OVERLAY_TEST_ID =
  /--(?:body|list)--(?:viewport|content|scrollbar|corner)\b|--content--(?:viewport|content|scrollbar|corner|option(?:-text|-indicator)?|group(?:-label)?)\b/;
const INTERNAL_GEOMETRY = /data-(?:overflow-[xy]|at-(?:top|bottom|left|right))\b|--scroll-area-/;
const HINT =
  'Internal ScrollArea wrappers were removed: Table keeps --container--viewport; Table and Select descendants now inherit the root test id. Drawer/Dialog and NotificationCenter scroll on --body; Select on --content; FilterDropdown on --list; DropdownMenu adds --list. Inner content, thumb and corner IDs are removed; Table scrollbars are now --scrollbar. CalendarPresets and TimeDropdown no longer have inherited ScrollArea viewport/content IDs. Review wrapper depth and geometry selectors; standalone ScrollArea remains supported';

// Standalone ScrollArea remains supported. Generic selector matches need manual review.
export const migration: Migration = {
  id: 'scroll-area-internals-removed',
  title: 'Review native scroll viewports and removed internal ScrollArea selectors',
  transform(file, ctx) {
    const contentTags = new Map<string, ImportDeclaration>();
    const notificationTags = new Map<string, ImportDeclaration>();
    for (const decl of file.getImportDeclarations()) {
      const source = decl.getModuleSpecifierValue();
      if (source !== DS_PACKAGE && !source.startsWith(`${DS_PACKAGE}/`)) continue;
      if (decl.isTypeOnly()) continue;
      for (const named of decl.getNamedImports()) {
        if (!named.isTypeOnly() && named.getName() === 'CodeSnippetContent') {
          contentTags.set(named.getAliasNode()?.getText() ?? named.getName(), decl);
        }
        if (!named.isTypeOnly() && named.getName() === 'NotificationCenterBody') {
          notificationTags.set(named.getAliasNode()?.getText() ?? named.getName(), decl);
        }
      }
      const namespace = decl.getNamespaceImport();
      if (namespace) contentTags.set(`${namespace.getText()}.CodeSnippetContent`, decl);
      if (namespace) notificationTags.set(`${namespace.getText()}.NotificationCenterBody`, decl);
    }
    for (const el of [
      ...file.getDescendantsOfKind(SyntaxKind.JsxOpeningElement),
      ...file.getDescendantsOfKind(SyntaxKind.JsxSelfClosingElement),
    ]) {
      const decl = contentTags.get(el.getTagNameNode().getText());
      if (decl && (getAttribute(el, 'nativeScroll') || hasSpread(el))) {
        ctx.report(
          decl,
          `CodeSnippetContent at line ${el.getStartLineNumber()}: nativeScroll is a deprecated no-op; scrolling is always native and vertical wheel events can chain to the page`,
        );
      }
      const notification = notificationTags.get(el.getTagNameNode().getText());
      if (
        notification &&
        (getAttribute(el, 'ids') || getAttribute(el, 'asChild') || hasSpread(el))
      ) {
        ctx.report(
          notification,
          `NotificationCenterBody at line ${el.getStartLineNumber()}: now a native div; review ids, asChild and other ScrollArea-specific props, including spreads. Its ref targets the padded native scroller`,
        );
      }
    }
    const strings = [
      ...file.getDescendantsOfKind(SyntaxKind.StringLiteral),
      ...file.getDescendantsOfKind(SyntaxKind.NoSubstitutionTemplateLiteral),
      ...file.getDescendantsOfKind(SyntaxKind.TemplateHead),
      ...file.getDescendantsOfKind(SyntaxKind.TemplateMiddle),
      ...file.getDescendantsOfKind(SyntaxKind.TemplateTail),
    ];
    const lines = new Set<number>();
    for (const literal of strings) {
      if (
        !SELECTOR.test(literal.getText()) &&
        !TEST_ID.test(literal.getText()) &&
        !OVERLAY_TEST_ID.test(literal.getText()) &&
        !INTERNAL_GEOMETRY.test(literal.getText())
      ) {
        continue;
      }
      const line = literal.getStartLineNumber();
      if (lines.has(line)) continue;
      lines.add(line);
      // Report on the source file, so the runner never inserts a JSX comment.
      ctx.report(file, `${HINT} (selector at line ${line})`);
    }
  },
};
