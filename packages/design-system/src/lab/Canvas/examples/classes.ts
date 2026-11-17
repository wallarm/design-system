// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// Shared looks of the UI SDK canvas examples, mapped to DS tokens.
/** A board, map or dots surface: 320 × 224, a dot grid, grab cursor (UI SDK's behaviors.css, in DS tokens). */
export const surfaceClass =
  'relative box-border h-224 w-320 max-w-full touch-none overflow-hidden rounded-10 bg-bg-surface-1 bg-[radial-gradient(var(--color-border-primary-light)_1px,transparent_1px)] bg-size-[16px_16px] shadow-sm cursor-grab active:cursor-grabbing focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus-primary';
export const noteClass =
  'absolute box-border w-128 rounded-8 bg-bg-surface-1 p-8 text-sm text-text-primary shadow-sm';
export const buttonClass =
  'inline-flex h-28 min-w-28 items-center justify-center gap-4 rounded-8 border border-border-primary bg-bg-surface-1 px-8 text-sm text-text-primary hover:bg-bg-surface-2 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus-primary';
/** The move examples' board: 272 × 176, sized so every bound the demo sets stays on screen. */
export const moveBoardClass =
  'relative box-border h-176 w-272 shrink-0 rounded-10 bg-bg-surface-1 shadow-sm';
/** A movable sticker or note: placed in canvas units, grab cursor, lifted while dragged. */
export const moveItemClass =
  'absolute box-border touch-none select-none cursor-grab rounded-8 bg-bg-surface-1 text-text-primary shadow-xs ring-1 ring-inset ring-border-strong-primary focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus-primary data-dragging:z-1 data-dragging:cursor-grabbing data-dragging:shadow-md';
/** The resize examples' stage: 272 × 176, the bounds the demos set, with a dot grid. */
export const resizeStageClass =
  'relative box-border h-176 w-272 shrink-0 rounded-10 bg-bg-surface-1 bg-[radial-gradient(var(--color-border-primary-light)_1px,transparent_1px)] bg-size-[16px_16px] shadow-sm';
/** A 10 px resize handle on its box's edge or corner, by `data-resize-handle`, with a 6 px larger hit area. */
export const resizeHandleClass =
  'absolute box-border size-10 rounded-2 border border-border-strong-primary bg-bg-surface-1 p-0 outline-none before:absolute before:-inset-6 before:content-[""] hover:bg-bg-strong-primary focus-visible:bg-bg-strong-primary focus-visible:ring-3 focus-visible:ring-focus-primary [&[data-resize-handle*=n]]:-top-5 [&[data-resize-handle*=s]]:-bottom-5 [&[data-resize-handle*=w]]:-left-5 [&[data-resize-handle*=e]]:-right-5 [&:is([data-resize-handle=n],[data-resize-handle=s])]:left-1/2 [&:is([data-resize-handle=n],[data-resize-handle=s])]:-translate-x-1/2 [&:is([data-resize-handle=e],[data-resize-handle=w])]:top-1/2 [&:is([data-resize-handle=e],[data-resize-handle=w])]:-translate-y-1/2';
/** A lasso surface (UI SDK's shapes and photos): 320 wide, no scroll or text selection while drawing. */
export const lassoSurfaceClass =
  'relative box-border w-320 max-w-full touch-none select-none rounded-10 bg-bg-surface-1 shadow-sm';
/** A shape or photo the lasso selects: outlined, darker while the rectangle touches it, filled when selected. */
export const lassoItemClass =
  'pointer-events-none box-border rounded-8 ring-1 ring-inset ring-border-primary data-lassoed:ring-border-strong-primary data-selected:bg-bg-light-brand data-selected:ring-border-strong-primary';
/** The lasso rectangle; `bindStyle` places it and hides it while none is drawn. */
export const lassoClass =
  'box-border rounded-3 border border-border-strong-primary bg-bg-light-primary/60';
/** The connect examples' edge layer: an SVG over the surface, 1.5 px strokes, not hit-tested. Give it `fill='none'`: the DS base fills an SVG without a `fill` attribute, outside any layer. */
export const connectEdgesClass =
  'pointer-events-none absolute inset-0 size-full overflow-visible stroke-text-primary stroke-[1.5]';
/** The loose edge being drawn, dashed. */
export const connectDraftClass = '[stroke-dasharray:4_3]';
/** A port or jack: a ring, tinted while it can take the connection, filled as its source or target. */
export const connectPortClass =
  'box-border cursor-crosshair rounded-full border border-border-strong-primary bg-bg-surface-1 data-[connect=candidate]:bg-bg-light-brand data-[connect=source]:bg-bg-strong-primary data-[connect=target]:bg-bg-strong-primary';
/** A connect node or source: outlined, raised, medium weight. */
export const connectNodeClass =
  'box-border rounded-8 bg-bg-surface-1 font-medium text-text-primary shadow-xs ring-1 ring-inset ring-border-strong-primary focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus-primary';
