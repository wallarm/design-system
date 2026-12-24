import { type ImportDeclaration, SyntaxKind } from 'ts-morph';

import { DS_PACKAGE, getAttribute, hasSpread, hasSpreadAfter, readStaticString } from '../lib/jsx';
import type { Migration } from '../lib/types';

const HINT =
  'The design system no longer supplies tw-animate-css; keep an explicit dependency/import if your app uses its utilities, and review overlay className overrides against the new motion recipes';
const LEGACY_MOTION =
  /(?:^|[\s:!])(?:animate-(?:in|out)|(?:fade|zoom)-(?:in|out)(?:-[^\s]+)?|slide-(?:in-from|out-to)-[^\s]+)(?:!|\s|$)/;
const OVERLAYS = [
  'Dialog',
  'DialogContent',
  'Drawer',
  'DrawerContent',
  'DrawerOverlay',
  'Popover',
  'PopoverContent',
  'Tooltip',
  'TooltipContent',
  'OverflowTooltip',
  'HoverCard',
  'HoverCardContent',
  'DropdownMenu',
  'DropdownMenuContent',
  'Select',
  'SelectContent',
  'FilterDropdown',
  'FilterDropdownContent',
  'FilterInput',
  'FilterCascade',
  'Calendar',
  'CalendarContent',
  'NotificationCenter',
  'NotificationCenterContent',
  'Command',
  'CommandContent',
];

export const migration: Migration = {
  id: 'motion-tw-animate-removed',
  title: 'Review removed tw-animate-css peer and overlay motion overrides',
  additionalPackages: ['tw-animate-css'],
  stylesheetImports: { sources: ['tw-animate-css'], message: HINT },
  transform(file, ctx) {
    const tags = new Map<string, ImportDeclaration>();
    for (const decl of file.getImportDeclarations()) {
      const source = decl.getModuleSpecifierValue();
      if (source === 'tw-animate-css') ctx.report(decl, HINT);
      if (source !== DS_PACKAGE && !source.startsWith(`${DS_PACKAGE}/`)) continue;
      if (decl.isTypeOnly()) continue;
      for (const named of decl.getNamedImports()) {
        if (!named.isTypeOnly() && OVERLAYS.includes(named.getName())) {
          tags.set(named.getAliasNode()?.getText() ?? named.getName(), decl);
        }
      }
      const namespace = decl.getNamespaceImport();
      if (namespace) {
        for (const component of OVERLAYS) tags.set(`${namespace.getText()}.${component}`, decl);
      }
    }
    const elements = [
      ...file.getDescendantsOfKind(SyntaxKind.JsxOpeningElement),
      ...file.getDescendantsOfKind(SyntaxKind.JsxSelfClosingElement),
    ];
    for (const el of elements) {
      const decl = tags.get(el.getTagNameNode().getText());
      if (!decl) continue;
      const attr = getAttribute(el, 'className');
      const value = attr && readStaticString(attr);
      const uncertain = attr ? value === undefined || hasSpreadAfter(el, attr) : hasSpread(el);
      if (!uncertain && (value === undefined || !LEGACY_MOTION.test(value))) continue;
      // Reporting the import keeps even the runner from inserting a JSX marker: this audit
      // changes no source. The report names the exact usage line as well as the import line.
      ctx.report(
        decl,
        `${HINT}: ${el.getTagNameNode().getText()} at line ${el.getStartLineNumber()} (${uncertain ? 'dynamic className or spread; inspect manually' : 'legacy enter/exit classes'})`,
      );
    }
  },
};
