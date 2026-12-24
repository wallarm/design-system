// What a person sees while dragging an item: a copy of it that follows the
// pointer, held where it was grabbed, then flies to where it landed, or back
// on a cancel. The source stays in the page as the placeholder.

/**
 * How `createDragPreview` looks and lands.
 * @experimental
 */
type DragPreviewOptions = {
  /**
   * Classes for the box the copy floats in: a surface, a shadow, a radius, a `scale`. It sits
   * inside the moving element, so its own transforms and animations leave the pointer offset alone.
   * A `translate` moves the copy off the pointer, like below it, so the drop mark under the
   * pointer stays in view; the copy lands without it, and without the `scale`.
   */
  className?: string;
  /** Where the preview mounts. Defaults to the source's `body`. */
  container?: HTMLElement;
  /** How long the drop flies, in milliseconds. @defaultValue 200 */
  duration?: number;
};

/**
 * Whether the person asked for less motion, so animations jump to their end.
 * @experimental
 */
function reducedMotion(view: Window | null = typeof window === 'undefined' ? null : window) {
  return Boolean(view?.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

const EASE = 'cubic-bezier(0.2, 0, 0, 1)';

/**
 * A floating copy of a dragged item that flies to where it lands, like dnd-kit's `DragOverlay`.
 * Ours: UI SDK's `bindDragPreview` (which `createReorder`'s `preview` uses) only follows the
 * pointer; this one also skins the copy, shows the grabbing cursor and animates the drop. Call `start` when the drag
 * starts (before the source turns into its placeholder), `move` with each pointer position, and
 * `drop` when it ends: the copy flies to the target's box, the item where it landed, or back to
 * the source on a cancel, and is removed. The copy is `aria-hidden` and inert, loses its ids and
 * test ids, fills its box at the source's size even when the source is placed absolutely, keeps the grab offset, and the page shows the grabbing cursor:
 *
 * ```ts
 * const preview = createDragPreview({ className: 'rounded-8 shadow-lg' })
 * // onStart: preview.start(item, down.clientX, down.clientY)
 * // onMove: preview.move(x, y)
 * // onEnd: preview.drop(() => itemEl(key)).then(() => store.set({ dragging: null }))
 * ```
 * @experimental
 */
function createDragPreview(options: DragPreviewOptions = {}) {
  let box: HTMLElement | null = null;
  let source: HTMLElement | null = null;
  let origin = { left: 0, top: 0, x: 0, y: 0 };
  let cursor: { el: HTMLElement; value: string; sheet: CSSStyleSheet | null } | null = null;

  const restoreCursor = () => {
    if (!cursor) return;
    cursor.el.style.cursor = cursor.value;
    const doc = cursor.el.ownerDocument;
    if (cursor.sheet) {
      doc.adoptedStyleSheets = doc.adoptedStyleSheets.filter(s => s !== cursor?.sheet);
    }
    cursor = null;
  };

  // Elements with their own cursor (a handle's grab, a button's pointer) would show it under the
  // pointer: a constructed sheet (which a CSP allows, unlike a <style>) shows grabbing over all.
  const grabbing = (doc: Document) => {
    const Sheet = doc.defaultView?.CSSStyleSheet;
    if (!Sheet || !('adoptedStyleSheets' in doc)) return null;
    try {
      const sheet = new Sheet();
      sheet.replaceSync('* { cursor: grabbing !important; }');
      doc.adoptedStyleSheets = [...doc.adoptedStyleSheets, sheet];
      return sheet;
    } catch {
      return null;
    }
  };

  const stop = () => {
    box?.remove();
    box = null;
    source = null;
    restoreCursor();
  };

  return {
    /** The element that moves while a drag runs; its child takes `className` and holds the copy. */
    get element() {
      return box;
    },
    /** Floats a copy of `source` where it is, grabbed at `x`, `y` (viewport pixels). */
    start(from: HTMLElement, x: number, y: number) {
      stop();
      const doc = from.ownerDocument;
      const rect = from.getBoundingClientRect();
      // A deep clone, typed: the document is the element's own.
      const copy = doc.importNode(from, true);
      // No duplicate ids or test ids, and no `name`: a checked radio copy would uncheck its source.
      for (const el of [copy, ...copy.querySelectorAll('[id],[data-testid],[name]')]) {
        el.removeAttribute('id');
        el.removeAttribute('data-testid');
        el.removeAttribute('name');
      }
      // A source placed absolutely, like a calendar's event, would sit offset in its box.
      Object.assign(copy.style, {
        position: 'relative',
        top: 'auto',
        right: 'auto',
        bottom: 'auto',
        left: 'auto',
        width: '100%',
        height: '100%',
        margin: '0',
      });
      box = doc.createElement('div');
      box.setAttribute('data-drag-preview', '');
      box.setAttribute('aria-hidden', 'true');
      box.inert = true;
      box.dir = getComputedStyle(from).direction;
      // The skin takes the classes: a `scale` on the moving box would scale its translation too.
      const skin = doc.createElement('div');
      if (options.className) skin.className = options.className;
      Object.assign(skin.style, { width: '100%', height: '100%', boxSizing: 'border-box' });
      Object.assign(box.style, {
        position: 'fixed',
        left: `${rect.left}px`,
        top: `${rect.top}px`,
        width: `${rect.width}px`,
        height: `${rect.height}px`,
        margin: '0',
        zIndex: '2147483647',
        pointerEvents: 'none',
        boxSizing: 'border-box',
        willChange: 'transform',
      });
      skin.append(copy);
      box.append(skin);
      (options.container ?? doc.body).append(box);
      source = from;
      origin = { left: rect.left, top: rect.top, x, y };
      cursor = {
        el: doc.documentElement,
        value: doc.documentElement.style.cursor,
        sheet: grabbing(doc),
      };
      doc.documentElement.style.cursor = 'grabbing';
    },
    /** The pointer moved to `x`, `y`: the copy follows, keeping the grab offset. */
    move(x: number, y: number) {
      if (box) box.style.transform = `translate3d(${x - origin.x}px, ${y - origin.y}px, 0)`;
    },
    /**
     * Ends the drag: after the page renders the drop, the copy flies to `target()`'s box (the
     * source when it returns nothing, like on a cancel) and is removed. Resolves once it's gone;
     * with reduced motion, at once.
     */
    async drop(target?: () => Element | null | undefined) {
      const el = box;
      if (!el) return;
      restoreCursor();
      const view = el.ownerDocument.defaultView;
      // The item lands in the next render: read its box after it.
      await new Promise(resolve => (view ?? window).requestAnimationFrame(resolve));
      if (box !== el) return;
      const to = target?.() ?? (source?.isConnected ? source : null);
      if (!to || typeof el.animate !== 'function' || reducedMotion(view)) return stop();
      const rect = to.getBoundingClientRect();
      const end = `translate3d(${rect.left - origin.left}px, ${rect.top - origin.top}px, 0)`;
      const timing = { duration: options.duration ?? 200, easing: EASE, fill: 'forwards' } as const;
      const flight = el.animate(
        [{ transform: el.style.transform || 'none' }, { transform: end }],
        timing,
      );
      // An offset off the pointer or a scale on the skin settles as the copy lands.
      el.firstElementChild?.animate({ translate: 'none', scale: 'none' }, timing);
      await flight.finished.catch(() => undefined);
      if (box === el) stop();
    },
    /** Removes the copy now, like when the component goes away. */
    stop,
  };
}

/**
 * What `createDragPreview` returns.
 * @experimental
 */
type FlyingDragPreview = ReturnType<typeof createDragPreview>;

export { createDragPreview, type DragPreviewOptions, type FlyingDragPreview, reducedMotion };
