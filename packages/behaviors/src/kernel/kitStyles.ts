/**
 * The inline style properties behaviors itself writes on parts: positioners (`behaviors/position`),
 * `VISUALLY_HIDDEN` inputs, toasts, the tour, the image cropper, find-in-page rows. A property
 * matches its own name or any longhand under it (`border` → `border-top-width`), since browsers
 * split shorthands. `check:component`'s conventions rule lets these through.
 */
// ponytail: property-level, so an author's own `position` or `border` inline passes too; tag the kit's elements if that matters.
export const KIT_STYLES: readonly string[] = [
  'position',
  'inset',
  'top',
  'right',
  'bottom',
  'left',
  'width',
  'height',
  'min-width',
  'transform',
  'translate',
  'scale',
  'z-index',
  'isolation',
  'pointer-events',
  'user-select',
  '-webkit-user-select',
  '-webkit-touch-callout',
  'touch-action',
  'will-change',
  'overflow',
  'visibility',
  'opacity',
  'clip',
  'clip-path',
  'display',
  'flex-direction',
  'align-items',
  // A drawer's positioner puts the sheet against its edge.
  'justify-content',
  'aspect-ratio',
  // A scroll area's viewport hides the native scrollbar the drawn one replaces.
  'scrollbar-width',
  'border',
  'margin',
  'padding',
  'white-space',
  'word-wrap',
  'overflow-wrap',
  'text-wrap',
];

/** Whether behaviors may have written this inline style property itself. */
export const isKitStyle = (property: string) =>
  property.startsWith('--') ||
  KIT_STYLES.some(kit => property === kit || property.startsWith(`${kit}-`));
