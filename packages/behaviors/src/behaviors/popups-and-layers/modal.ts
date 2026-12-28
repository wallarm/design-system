// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// `foundation/popups/modal.ts`, with `setStyle`, `writeStyle` and `afterPaint` from
// `foundation/platform/style.ts` and `isIOS` from `foundation/platform/env.ts`.
// The page-wide side effects of modal layers: the scroll lock and making the
// rest of the page inert. Several modals, and other libraries, can hold them
// at once, so each holder is tracked and only what was changed is put back,
// one style property at a time.
import { isRecord, shared as realmRecord } from '../../kernel/narrow';
import { persistentLayers } from './layers';

interface Shared {
  holders: WeakMap<Document, Set<object>>;
  thaw: WeakMap<Document, () => void>;
  inert: WeakMap<Element, number>;
  watches?: WeakMap<Element, () => boolean>;
}

// Its maps, which every copy's record has; what they hold is every copy's own.
const isShared = (value: unknown): value is Shared =>
  isRecord(value) &&
  value.holders instanceof WeakMap &&
  value.thaw instanceof WeakMap &&
  value.inert instanceof WeakMap;

// The record is the protocol between package copies: change its shape only with a new key.
const shared = realmRecord('wds.modal@1', isShared, (): Shared => ({
  holders: new WeakMap(),
  thaw: new WeakMap(),
  inert: new WeakMap(),
}));
// A copy of this module from before the watch shares counts without it.
const watches = (shared.watches ??= new WeakMap());

function on<K extends keyof DocumentEventMap>(
  doc: Document,
  type: K,
  listener: (event: DocumentEventMap[K]) => void,
  options: AddEventListenerOptions,
) {
  doc.addEventListener(type, listener, options);
  return () => doc.removeEventListener(type, listener, options);
}

function isIOS() {
  return (
    typeof navigator !== 'undefined' &&
    (/iP(hone|ad|od)/.test(navigator.platform) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1))
  );
}

// Sets one style property, and puts back what was there on release, unless
// something else changed it since. A shorthand like `overflow` is put back
// longhand by longhand: the page's own `overflow-y` reads as no `overflow` at
// all, and removing the shorthand would take it along.
function setStyle(el: HTMLElement, name: string, value: string) {
  const { style } = el;
  const before = new Map(
    Array.from(style, longhand => [
      longhand,
      { value: style.getPropertyValue(longhand), priority: style.getPropertyPriority(longhand) },
    ]),
  );
  style.setProperty(name, value);
  const ours = Array.from(style, longhand => ({
    longhand,
    value: style.getPropertyValue(longhand),
  })).filter(({ longhand, value: now }) => before.get(longhand)?.value !== now);
  return () => {
    for (const { longhand, value: now } of ours) {
      if (style.getPropertyValue(longhand) !== now) continue;
      const previous = before.get(longhand);
      if (previous) style.setProperty(longhand, previous.value, previous.priority);
      else style.removeProperty(longhand);
    }
  };
}

// The page's `<meta property="csp-nonce">`: its nonce, "" without one, or null
// with no tag yet, which a provider mounted late can still write, so null isn't kept (71786c7d).
const nonces = new WeakMap<Document, string>();

function pageNonce(doc: Document) {
  const known = nonces.get(doc);
  if (known !== undefined) return known;
  let meta: HTMLMetaElement | null | undefined;
  for (
    let at: Document | undefined = doc;
    at && !meta;
    at = at.defaultView?.frameElement?.ownerDocument
  ) {
    meta = at.head?.querySelector<HTMLMetaElement>('meta[property="csp-nonce"]');
  }
  if (!meta) return null;
  const nonce = meta.nonce || meta.getAttribute('nonce') || '';
  nonces.set(doc, nonce);
  return nonce;
}

// Each document's constructed sheets by name, shared by every copy of the package.
const adopted = () =>
  realmRecord(
    'wds.styles@1',
    (value): value is WeakMap<Document, Map<string, CSSStyleSheet>> => value instanceof WeakMap,
    () => new WeakMap<Document, Map<string, CSSStyleSheet>>(),
  );

/**
 * Writes `css` as the document's style named `id`. A Content Security Policy without
 * 'unsafe-inline' blocks a `<style>` without its nonce, so it takes the page's
 * `<meta property="csp-nonce">`; a tag with no nonce gets a constructed sheet instead.
 */
export function writeStyle(doc: Document, id: string, css: string): void {
  if (!doc.head) return;
  const view = doc.defaultView;
  const nonce = pageNonce(doc);
  if (nonce === '' && view && 'adoptedStyleSheets' in doc) {
    // A `<style>` written before the tag appeared gives way to the sheet.
    doc.getElementById(id)?.remove();
    let sheets = adopted().get(doc);
    if (!sheets) adopted().set(doc, (sheets = new Map()));
    let sheet = sheets.get(id);
    if (!sheet) {
      sheet = new view.CSSStyleSheet();
      sheet.replaceSync(css);
      sheets.set(id, sheet);
    }
    if (!doc.adoptedStyleSheets.includes(sheet)) {
      doc.adoptedStyleSheets = [...doc.adoptedStyleSheets, sheet];
    }
    return;
  }
  const existing = doc.getElementById(id);
  const written = existing instanceof (view ?? globalThis).HTMLElement ? existing.nonce : undefined;
  // A style written before the tag gave its nonce stays blocked, so one with the nonce replaces it.
  if (existing && (!nonce || written === nonce)) return;
  const style = doc.createElement('style');
  style.id = id;
  if (nonce) style.nonce = nonce;
  style.textContent = css;
  if (existing) {
    existing.replaceWith(style);
    return;
  }
  // First in the head, so its cascade layer is declared before the page's and loses to them.
  doc.head.prepend(style);
}

/**
 * Runs work that restyles the whole page once the current frame has painted,
 * so what the interaction shows comes first. Returns a cancel.
 * @experimental
 */
export function afterPaint(work: () => void): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const frame = requestAnimationFrame(() => {
    timer = setTimeout(work);
  });
  return () => {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
  };
}

/**
 * Stops the page from scrolling while a modal is open. The first lock on a
 * document freezes its scroller and the last release unfreezes it. On iOS,
 * `modal` also gets touch scrolling of its own contained, so a drag never
 * scrolls the page behind it. Returns a release that is safe to call twice.
 * @experimental
 */
export function lockScroll(doc: Document = document, modal?: HTMLElement): () => void {
  const token = {};
  let tokens = shared.holders.get(doc);
  if (!tokens) shared.holders.set(doc, (tokens = new Set()));
  if (!tokens.size) shared.thaw.set(doc, freezeScroller(doc));
  tokens.add(token);
  const unguard = modal && isIOS() ? guardTouch(modal) : undefined;
  return () => {
    if (!tokens.delete(token)) return;
    unguard?.();
    if (tokens.size) return;
    shared.thaw.get(doc)?.();
    shared.thaw.delete(doc);
  };
}

// The styles that lock a scroller. A classic scrollbar takes up room, so its
// gutter stays and the page doesn't shift. Overlay scrollbars take none, so
// nothing is reserved and a short page doesn't gain a gutter.
/** @experimental */
export function scrollLockStyles({
  scrollbar,
  gutter,
  padding,
}: {
  scrollbar: number;
  gutter: boolean;
  padding: number;
}): Record<string, string> {
  const styles: Record<string, string> = {
    overflow: 'hidden',
    // Smooth scrolling would animate when the lock lifts.
    'scroll-behavior': 'auto',
  };
  if (scrollbar > 0) {
    if (gutter) styles['scrollbar-gutter'] = 'stable';
    else styles['padding-right'] = `${padding + scrollbar}px`;
  }
  return styles;
}

function freezeScroller(doc: Document) {
  const { scroller, viewport, gutter, padding } = early.get(doc) ?? measureScroller(doc);
  const styles = scrollLockStyles({
    scrollbar: gutter,
    // Some test setups define `CSS` with only `escape`, so `supports` is checked too.
    gutter:
      typeof CSS !== 'undefined' &&
      typeof CSS.supports === 'function' &&
      CSS.supports('scrollbar-gutter', 'stable'),
    padding,
  });
  // The viewport takes its gutter from the root, even from a body that gives it its overflow.
  const restores = Object.entries(styles).map(([name, value]) =>
    setStyle(viewport && name === 'scrollbar-gutter' ? doc.documentElement : scroller, name, value),
  );
  // A styling hook: a fixed header can pad itself by `var(--scrollbar-width, 0px)`.
  // Without a gutter it stays unset, since changing it restyles the whole page.
  if (gutter > 0) {
    restores.push(setStyle(doc.documentElement, '--scrollbar-width', `${gutter}px`));
  }
  return () => {
    for (const restore of restores) restore();
  };
}

const early = new WeakMap<Document, ReturnType<typeof measureScroller>>();

/**
 * Measures the document's scroller for a scroll lock later in the same task.
 * A dialog calls it as it starts to open, before the framework renders it,
 * while layout is still clean, so the read is free.
 * @experimental
 */
export function measureScrollerEarly(doc: Document): void {
  if (early.has(doc)) return;
  early.set(doc, measureScroller(doc));
  setTimeout(() => early.delete(doc));
}

function measureScroller(doc: Document) {
  const view = doc.defaultView ?? window;
  const root = doc.documentElement;
  const scroller = documentScroller(doc, view);
  const viewport = scroller === root || view.getComputedStyle(root).overflowY === 'visible';
  const computed = view.getComputedStyle(scroller);
  return {
    scroller,
    viewport,
    gutter: viewport ? view.innerWidth - root.clientWidth : gutterWidth(scroller, computed),
    padding: Number.parseFloat(computed.paddingRight) || 0,
  };
}

// The root scrolls most pages. A body with its own overflow, under a root
// that clips, scrolls the rest. Under a root visible both ways, the viewport
// takes the body's overflow, unless containment on either keeps it there.
function documentScroller(doc: Document, view: Window) {
  const { body, documentElement: root } = doc;
  if (!body) return root;
  const bodyStyle = view.getComputedStyle(body);
  const rootStyle = view.getComputedStyle(root);
  const own = bodyStyle.overflowY;
  if (rootStyle.overflowY === 'visible') {
    const takes =
      own !== 'visible' &&
      rootStyle.overflowX === 'visible' &&
      !contained(bodyStyle) &&
      !contained(rootStyle);
    return takes ? body : root;
  }
  return /auto|scroll/.test(own) ? body : root;
}

const contained = (style: CSSStyleDeclaration) =>
  (!!style.contain && style.contain !== 'none') ||
  (!!style.contentVisibility && style.contentVisibility !== 'visible');

// The room a classic scrollbar takes beside the scroller's content. Overlay
// scrollbars take none.
function gutterWidth(scroller: HTMLElement, computed: CSSStyleDeclaration) {
  const borders =
    (Number.parseFloat(computed.borderLeftWidth) || 0) +
    (Number.parseFloat(computed.borderRightWidth) || 0);
  return scroller.offsetWidth - scroller.clientWidth - borders;
}

function canScroll(el: Element, view: Window) {
  const style = view.getComputedStyle(el);
  const vertical = /auto|scroll/.test(style.overflowY) && el.scrollHeight > el.clientHeight;
  const horizontal = /auto|scroll/.test(style.overflowX) && el.scrollWidth > el.clientWidth;
  return vertical || horizontal;
}

function insideScroller(el: Element, view: Window) {
  const { body, documentElement } = el.ownerDocument;
  for (
    let node: Element | null = el;
    node && node !== body && node !== documentElement;
    node =
      node.parentElement ?? (node.parentNode instanceof ShadowRoot ? node.parentNode.host : null)
  ) {
    if (canScroll(node, view)) return true;
  }
  return false;
}

/**
 * Who a touch gesture belongs to, decided once, when a finger lands.
 * `"browser"`: a pinch, or panning a zoomed page. `"element"`: something under
 * the finger moves on its own, like a scrolling list, a slider or a text
 * selection. `"page"`: nothing does, so the drag would scroll the page behind
 * the modal, and it's stopped.
 * @experimental
 */
export function touchOwner(start: {
  fingers: number;
  zoomed: boolean;
  scroller: boolean;
  slider: boolean;
  selecting: boolean;
}): 'browser' | 'element' | 'page' {
  if (start.fingers > 1 || start.zoomed) return 'browser';
  if (start.scroller || start.slider || start.selecting) return 'element';
  return 'page';
}

/**
 * Contains overscroll inside a guarded modal, so reaching the end of a list in it never scrolls
 * the page. In the `wds-behaviors` cascade layer, which is lowest where the page imports
 * `@wallarm-org/behaviors/layer.css` first; `layer.css` holds the same rule.
 * @experimental
 */
export const guardRule =
  '@layer wds-behaviors { [data-scroll-guard], [data-scroll-guard] * { overscroll-behavior: contain } }';

// How far, in CSS pixels, a finger can move and still tap.
const tapSlop = 8;

// iOS ignores `overflow: hidden` while its toolbar is collapsed, and scrolls
// the page behind a modal. Overscroll inside the modal is contained, and a
// drag that would move the page is stopped. Never `position: fixed` on the
// body, which jumps and breaks sticky elements (OB-M1).
function guardTouch(modal: HTMLElement) {
  const doc = modal.ownerDocument;
  const view = doc.defaultView ?? window;
  writeStyle(doc, 'wds-scroll-guard', guardRule);
  const marked = !modal.hasAttribute('data-scroll-guard');
  if (marked) modal.setAttribute('data-scroll-guard', '');

  let owner: ReturnType<typeof touchOwner> = 'browser';
  let start = { x: 0, y: 0 };
  let stopped = false;
  let tap = true;
  const offStart = on(
    doc,
    'touchstart',
    event => {
      // Through shadow roots: a scroller inside one is the touch's, not its host's (f06c87f2).
      const [first] = event.composedPath();
      const target = first instanceof Element ? first : null;
      const touch = event.touches[0];
      start = { x: touch?.clientX ?? 0, y: touch?.clientY ?? 0 };
      stopped = false;
      tap = true;
      owner = touchOwner({
        fingers: event.touches.length,
        zoomed: (view.visualViewport?.scale ?? 1) !== 1,
        scroller: !!target && insideScroller(target, view),
        slider: !!target?.closest('input[type="range"]'),
        selecting: doc.getSelection()?.type === 'Range',
      });
    },
    { capture: true, passive: true },
  );
  const offMove = on(
    doc,
    'touchmove',
    event => {
      const touch = event.touches[0];
      if (!touch || Math.hypot(touch.clientX - start.x, touch.clientY - start.y) > tapSlop) {
        tap = false;
      }
      if (owner === 'page' && event.cancelable) {
        event.preventDefault();
        stopped = true;
      }
    },
    { passive: false },
  );
  // Safari drops the click of a tap whose move was stopped, so a finger that
  // wobbles on a button gets its click here, and Safari's own is held back.
  // Its first move has to be stopped, since that decides whether the page pans.
  const offEnd = on(
    doc,
    'touchend',
    event => {
      const [target] = event.composedPath();
      if (
        event.defaultPrevented ||
        !stopped ||
        !tap ||
        !event.cancelable ||
        !(target instanceof view.Element)
      ) {
        return;
      }
      event.preventDefault();
      target.closest<HTMLElement>('input, textarea, select, [contenteditable]')?.focus();
      if (target instanceof view.HTMLElement) {
        target.click();
      } else {
        target.dispatchEvent(
          new view.MouseEvent('click', { bubbles: true, cancelable: true, composed: true }),
        );
      }
    },
    { passive: false },
  );
  return () => {
    offStart();
    offMove();
    offEnd();
    if (marked) modal.removeAttribute('data-scroll-guard');
  };
}

// Live regions and the kernel announcer (`announce.ts`) stay reachable for assistive tech. One set
// to off, like a quiet output, goes inert with the page (fff7a4b9).
const liveRegions = [
  '[aria-live]',
  '[role="status"]',
  '[role="alert"]',
  '[role="log"]',
  'output',
  '[data-announcer]',
]
  .map(selector => `${selector}:not([aria-live="off"])`)
  .join(',');

function parentOf(node: Node) {
  const parent = node.parentNode;
  return parent instanceof ShadowRoot ? parent.host : parent;
}

// The `inert` attribute, not the property: it is the same in browsers, and jsdom has no property.
function applyInert(keep: Element[]) {
  const doc = keep[0]?.ownerDocument ?? document;
  const all = [...keep, ...Array.from(doc.querySelectorAll(liveRegions)), ...persistentLayers()];
  const targets = all.filter(el => !all.some(other => other !== el && other.contains(el)));
  const keepSet = new Set<Node>();
  for (const el of targets) {
    for (let node: Node | null = el; node; node = parentOf(node)) keepSet.add(node);
  }
  const changed: HTMLElement[] = [];
  for (const el of targets) {
    for (let node: Node | null = el; node && node !== doc.body; node = parentOf(node)) {
      // Siblings live in the parent, or in the shadow root the node sits in.
      for (const sibling of Array.from(node.parentNode?.children ?? [])) {
        if (keepSet.has(sibling) || !(sibling instanceof HTMLElement)) continue;
        const count =
          shared.inert.get(sibling) ??
          (sibling.hasAttribute('inert') ? Number.POSITIVE_INFINITY : 0);
        if (count === Number.POSITIVE_INFINITY) continue;
        if (count === 0) {
          watches.get(sibling)?.();
          watches.delete(sibling);
          sibling.setAttribute('inert', '');
        }
        if (!watches.has(sibling)) watchInert(sibling);
        shared.inert.set(sibling, count + 1);
        changed.push(sibling);
      }
    }
  }
  const release = () => {
    for (const el of changed) {
      const count = shared.inert.get(el);
      if (count === undefined) continue;
      if (count <= 1) {
        const wrote = watches.get(el)?.();
        watches.delete(el);
        // Written again when the page keeps it, so a tab stop inside hears the modal let go.
        if (wrote) el.setAttribute('inert', '');
        else el.removeAttribute('inert');
        shared.inert.delete(el);
      } else {
        shared.inert.set(el, count - 1);
      }
    }
  };
  return Object.assign(release, { changed });
}

/**
 * Whether a modal made `el` inert, which it takes back once it closes.
 * @experimental
 */
export function inertByModal(el: Element): boolean {
  return shared.inert.has(el);
}

// An `inert` the page writes while a modal holds the element is the page's to
// keep. A removal in between falls back to giving it back, since an older copy
// of this module sharing the counts writes the same way the page does.
function watchInert(el: HTMLElement) {
  const Observer = el.ownerDocument.defaultView?.MutationObserver;
  if (!Observer) return;
  let wrote = false;
  let removed = false;
  const note = (records: MutationRecord[]) => {
    wrote ||= records.length > 0;
    removed ||= records.some(record => record.oldValue === null);
  };
  const observer = new Observer(note);
  observer.observe(el, { attributeFilter: ['inert'], attributeOldValue: true });
  watches.set(el, () => {
    note(observer.takeRecords());
    observer.disconnect();
    return wrote && !removed && el.hasAttribute('inert');
  });
}

/**
 * Makes everything inert except the given elements, their ancestors, live regions and persistent
 * layers. Works without portals: siblings along each ancestor path become inert, across shadow
 * roots. `keep` exempts another element later, like a child popup that renders into a container.
 * No `aria-hidden` and no body `pointer-events` (OB-M3).
 * @experimental
 */
export function inertOutside(
  keep: HTMLElement[],
): (() => void) & { keep(el: HTMLElement): () => void } {
  let current: Element[] = keep;
  let release = applyInert(current);
  let done = false;
  // The page can move an element the modal made inert into a kept one, which
  // frees it, or back out while the modal is open, which makes it inert again.
  const Observer = keep[0]?.ownerDocument.defaultView?.MutationObserver;
  const outside = (node: Node) => node.isConnected && !current.some(kept => kept.contains(node));
  const moves =
    Observer &&
    new Observer(records => {
      const movedIn =
        records.some(record => record.addedNodes.length) &&
        release.changed.some(el => current.some(kept => kept.contains(el)));
      const movedOut = records.some(record => [...record.removedNodes].some(outside));
      if (movedIn || movedOut) swap(current);
    });
  const observeKept = () => {
    moves?.disconnect();
    for (const el of current) moves?.observe(el, { childList: true, subtree: true });
  };
  const swap = (next: Element[]) => {
    const previous = release;
    current = next;
    release = applyInert(next);
    previous();
    observeKept();
  };
  observeKept();
  return Object.assign(
    () => {
      if (done) return;
      done = true;
      moves?.disconnect();
      release();
    },
    {
      keep(el: HTMLElement) {
        if (done) return () => undefined;
        swap([...current, el]);
        return () => {
          if (!done) swap(current.filter(node => node !== el));
        };
      },
    },
  );
}
