// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// Tab order: which elements Tab stops on, in what order, and a tab stop for a region with no
// controls. `isFocusable` and `initialFocus` are Zag's rules, moved here from the popover.
import { inertByModal } from '../popups-and-layers/modal';

const candidates = [
  'a[href]',
  'area[href]',
  'button',
  "input:not([type='hidden'])",
  'select',
  'textarea',
  'iframe',
  'summary',
  'audio[controls]',
  'video[controls]',
  "[contenteditable]:not([contenteditable='false'])",
  '[tabindex]',
].join(',');

// `b` comes after `a` in the document (UI SDK `kernel/order.ts`).
const isAfter = (a: Node, b: Node) =>
  !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

/** @experimental */
function isTabbable(el: Element): el is HTMLElement {
  if (!(el instanceof HTMLElement) || el.tabIndex < 0) {
    return false;
  }
  if (el.matches(':disabled') || el.closest('[inert]')) {
    return false;
  }
  // Only one radio button per group takes Tab: the checked one, or the first.
  // Without a form, a radio's group is the same-named radios outside a form in
  // its document or shadow root. A checked radio that can't take focus leaves the rest reachable.
  const group = el instanceof HTMLInputElement && el.checked ? [] : radioGroup(el);
  if (group.some(radio => radio.checked && isTabbable(radio))) {
    return false;
  }
  if (typeof el.checkVisibility === 'function') {
    return el.checkVisibility({ visibilityProperty: true });
  }
  // Without `checkVisibility` (jsdom, Safari before 17.4) there is no layout to ask: a `hidden`
  // ancestor or `visibility: hidden` hides it, as the popover's rule did.
  return !el.closest('[hidden]') && getComputedStyle(el).visibility !== 'hidden';
}

/** @experimental */
function radioGroup(el: Element) {
  if (!(el instanceof HTMLInputElement) || el.type !== 'radio' || !el.name) {
    return [];
  }
  const root = el.getRootNode();
  const scope = el.form
    ? Array.from(el.form.elements)
    : root instanceof Document || root instanceof DocumentFragment || root instanceof Element
      ? Array.from(root.querySelectorAll(`input[name="${CSS.escape(el.name)}"]`))
      : [];
  return scope.filter(
    (radio): radio is HTMLInputElement =>
      radio instanceof HTMLInputElement &&
      radio.type === 'radio' &&
      radio.name === el.name &&
      radio.form === el.form,
  );
}

/**
 * The elements Tab stops on inside `root`, in document order; one per radio group.
 * @experimental
 */
function tabbables(root: ParentNode) {
  return Array.from(root.querySelectorAll(candidates)).filter(isTabbable);
}

// The stops Tab visits before the rest: positive tabindex values, lowest
// first. One slotted into a custom element orders only within its slot, so it
// keeps its host's place.
/** @experimental */
function positiveTabStops(stops: HTMLElement[], root: Element) {
  const slotted = (el: Element) => {
    for (let node: Element | null = el; node && node !== root; node = node.parentElement) {
      if (node.assignedSlot) {
        return true;
      }
    }
    return false;
  };
  return stops
    .filter(el => el.tabIndex > 0 && !slotted(el))
    .sort((a, b) => a.tabIndex - b.tabIndex);
}

// The first tabbable element after `node` in the document, skipping anything
// inside `skip`, like the popup that is handing focus back.
/** @experimental */
function nextTabbable(node: Node, skip?: Element) {
  const doc = node.ownerDocument ?? document;
  return tabbables(doc.body).find(
    el => !el.contains(node) && !skip?.contains(el) && isAfter(node, el),
  );
}

/** @experimental */
const focusables =
  'a[href],button,input:not([type="hidden"]),select,textarea,iframe,summary,[contenteditable]:not([contenteditable="false"]),[tabindex]';

const ownTabStops = new WeakSet<Element>();

// Only inert content inside `root` counts: the observer never sees `root` or
// its ancestors become inert or stop being. A modal's inert doesn't count either,
// since the content takes focus again once the modal closes.
function takesFocus(node: Element, root: Element) {
  let inert = node.closest('[inert]');
  while (inert && inertByModal(inert)) {
    inert = inert.parentElement?.closest('[inert]') ?? null;
  }
  // `tabIndex` of an HTML, SVG or MathML element; none on another.
  const { tabIndex = -1 }: Partial<HTMLElement> = node;
  return tabIndex >= 0 && !node.matches(':disabled') && !(inert !== root && root.contains(inert));
}

function holdsFocusableNode(node: Node, root: Element) {
  if (!(node instanceof Element)) {
    return false;
  }
  return (node.matches(focusables) && takesFocus(node, root)) || holdsFocusable(node, root);
}

// Whether Tab could stop inside `el` once it shows. Visibility is ignored,
// since a hidden panel checks before it shows.
function holdsFocusable(el: Element, root = el) {
  return Array.from(el.querySelectorAll(focusables)).some(node => takesFocus(node, root));
}

// Content a modal made inert, behind which `el` leaves the tab order, or
// Chromium would make a scroller that holds it a stop behind the modal.
function behindModal(el: Element) {
  return Array.from(el.querySelectorAll('[inert]')).some(inertByModal);
}

/**
 * Makes `el` a tab stop while `wanted()` holds and nothing inside it can take
 * focus, so keyboard users can still reach and scroll content without
 * controls, as axe's scrollable-region-focusable asks. It checks again when
 * focusable content comes or goes, looking at the whole subtree only when
 * something may have stopped taking focus, so streaming text costs little.
 * Call `check` after anything else `wanted` reads changes. A `tabindex` the
 * author wrote is theirs and stays.
 * @experimental
 */
function bindTabStop(
  el: HTMLElement,
  wanted: () => boolean,
  {
    skipWhenHolding = false,
    skipWhenUnwanted = false,
  }: {
    // A scroller holding focusable content leaves the tab order with
    // `tabindex="-1"`, since Firefox makes every scroller a stop of its own.
    skipWhenHolding?: boolean;
    // Chromium makes a scroller that overflows by under a pixel a stop,
    // though it can't scroll.
    // Deviation: also a function, read at each check (the scroll area's `tabStop` option).
    skipWhenUnwanted?: boolean | (() => boolean);
  } = {},
) {
  // Binding again, like React's StrictMode does, finds the stop written last time.
  const authored = el.hasAttribute('tabindex') && !ownTabStops.has(el);
  let holds = holdsFocusable(el);
  let behind = behindModal(el);
  const check = () => {
    if (authored) {
      return;
    }
    const want = wanted();
    const skipUnwanted =
      typeof skipWhenUnwanted === 'function' ? skipWhenUnwanted() : skipWhenUnwanted;
    const stop =
      want && !holds ? '0' : skipWhenHolding || behind || (skipUnwanted && !want) ? '-1' : null;
    if (el.getAttribute('tabindex') === stop) {
      return;
    }
    if (stop === null) {
      el.removeAttribute('tabindex');
      ownTabStops.delete(el);
    } else {
      el.setAttribute('tabindex', stop);
      ownTabStops.add(el);
    }
  };
  check();
  if (typeof MutationObserver === 'undefined') {
    return { check, stop: () => undefined };
  }
  const observer = new MutationObserver(records => {
    for (const record of records) {
      if (record.target === el && record.type === 'attributes') {
        continue;
      }
      if (record.type === 'attributes' || (holds && record.removedNodes.length)) {
        holds = holdsFocusable(el);
        behind = behindModal(el);
        break;
      }
      if (!holds) {
        holds = Array.from(record.addedNodes).some(node => holdsFocusableNode(node, el));
      }
    }
    check();
  });
  observer.observe(el, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['tabindex', 'disabled', 'href', 'contenteditable', 'inert'],
  });
  return { check, stop: () => observer.disconnect() };
}

// Zag's (dom-query's) focusable elements: what a press on gives focus to, tabbable or not.
const FOCUSABLE =
  "input:not([type='hidden']):not([disabled]), select:not([disabled]), textarea:not([disabled]), " +
  'a[href], button:not([disabled]), [tabindex], iframe, object, embed, area[href], ' +
  "audio[controls], video[controls], [contenteditable]:not([contenteditable='false']), " +
  'details > summary:first-of-type';
/** @experimental */
const isFocusable = (el: Element): el is HTMLElement =>
  el instanceof HTMLElement &&
  el.matches(FOCUSABLE) &&
  !el.closest('[inert], [hidden]') &&
  (typeof el.checkVisibility !== 'function' || el.checkVisibility());

// Ark's initial focus: an `[autofocus]`/`[data-autofocus]` element, else the first tabbable one, else the content.
/** @experimental */
const initialFocus = (content: HTMLElement) =>
  content.querySelector<HTMLElement>('[data-autofocus],[autofocus]') ??
  tabbables(content).find(el => !el.hasAttribute('data-no-autofocus')) ??
  content;

/**
 * Moves focus to `target` in an overlay that opens. One that can't take it, like a disabled button,
 * would leave focus behind the overlay, so the content takes it (UI SDK `initialFocus`).
 * @internal
 */
const focusInto = (content: HTMLElement, target: HTMLElement) => {
  const doc = content.ownerDocument;
  const before = doc.activeElement;
  target.focus({ preventScroll: true });
  if (doc.activeElement === before && before !== target && !content.contains(before)) {
    content.focus({ preventScroll: true });
  }
};

export {
  bindTabStop,
  focusables,
  focusInto,
  initialFocus,
  isFocusable,
  isTabbable,
  nextTabbable,
  positiveTabStops,
  radioGroup,
  tabbables,
};
