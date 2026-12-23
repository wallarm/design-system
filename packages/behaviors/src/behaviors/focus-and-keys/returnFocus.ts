// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// Where focus goes when an overlay closes: its trigger, else what had focus before, else where the
// overlay it opened from returns to, else the nearest element that survived, so focus never falls
// to the page. Ours: the order stays Zag's (R357), so what had focus never comes before the trigger,
// and everything after the trigger runs only while focus is lost.
import { focusedBefore } from '../../kernel/modality';
import { isRecord, shared } from '../../kernel/narrow';
import { isAfter } from '../../kernel/order';
import {
  activeLayers,
  insideExiting,
  type Layer,
  layerCount,
  layerOf,
} from '../popups-and-layers/layers';
import { keepFocusInside } from './keepFocus';
import { tabbables } from './tabbable';

/** @experimental */
export interface ReturnFocusOptions {
  /** What opened it. */
  trigger(): HTMLElement | null | undefined;
  /** Its content, while bound. Focus never returns inside it. */
  content(): HTMLElement | null | undefined;
  /** Where focus goes first, when given. */
  finalFocus?(): HTMLElement | null | undefined;
}

/** @experimental */
export interface ReturnFocus {
  /** Call as it opens, before focus moves in; and as content that mounts open binds. */
  opened(): void;
  /**
   * Call with its layer, so an overlay opened from inside it can return where it would. While it
   * stays open, focus that an element inside the content loses goes to the content
   * (`keepFocusInside`). Returns a cleanup.
   */
  bind(layer: Layer): () => void;
  /** Call as it closes: an overlay that opens in the same task can return where it would. */
  closed(): void;
  /** Where focus would go now. */
  target(): HTMLElement | undefined;
  /** Gives focus back; false when nothing took it. */
  restore(options?: { focusVisible?: boolean }): boolean;
}

type Take = (target: HTMLElement) => boolean;
type Resolve = (take?: Take, strict?: boolean) => HTMLElement | undefined;

// The record is the protocol between package copies: change its shape only with a new key.
interface Realm {
  /** Where each open layer returns focus to. */
  layers: WeakMap<Layer, Resolve>;
  /**
   * The same for the overlay that closed last, until the task ends. Ours: upstream keeps the
   * element only, which leads nowhere once the row it sat in is deleted.
   */
  closed?: Resolve;
}
const realm = shared(
  'wds.returnTarget@1',
  (value): value is Realm => isRecord(value) && value.layers instanceof WeakMap,
  (): Realm => ({ layers: new WeakMap() }),
);

function firstUsable(candidates: (() => HTMLElement | null | undefined)[], usable: Take) {
  for (const candidate of candidates) {
    const value = candidate();
    if (value && usable(value)) {
      return value;
    }
  }
  return undefined;
}

const usable = (el: Element) =>
  el.isConnected && el !== el.ownerDocument.body && !el.closest('[inert]');

// A Range has no direction, so a selection made backwards notes it to keep its caret end.
function readCaret(selection: Selection) {
  const range = selection.getRangeAt(0).cloneRange();
  const backward =
    !range.collapsed &&
    selection.anchorNode === range.endContainer &&
    selection.anchorOffset === range.endOffset;
  return { range, backward };
}

/**
 * Where an overlay gives focus back to. It moves focus only in `restore()`: when to call that, and
 * whether a close gives focus back at all, is the overlay's.
 * @experimental
 */
export function createReturnFocus(options: ReturnFocusOptions): ReturnFocus {
  let open = false;
  let before: HTMLElement | undefined;
  // The caret in a contenteditable it opened from, which focus alone puts back at the start.
  let caret: ReturnType<typeof readCaret> | undefined;
  // Where focus goes when what had it is gone: the overlay this one opened from
  // returns to its own target, else the one the last close left.
  // Kept after a close, so an overlay this one opened can still follow it.
  let upstream: Resolve = () => undefined;
  // Neighbours are held weakly, since the trigger's can be the content, which
  // they'd keep in memory once it unmounts. One that's gone was out of the page.
  let path: {
    node: Element;
    next: WeakRef<Element> | null;
    previous: WeakRef<Element> | null;
  }[] = [];

  function openedFrom(focused: HTMLElement | undefined) {
    before = focused;
    const selection = focused?.isContentEditable ? focused.ownerDocument.getSelection() : null;
    caret =
      selection?.rangeCount && focused?.contains(selection.anchorNode)
        ? readCaret(selection)
        : undefined;
    // Ours: the layers below it too, since a tooltip counts its trigger as its own and returns nothing.
    const openerLayer =
      focused &&
      [layerOf(focused), ...[...activeLayers()].reverse()].find(
        layer => layer && realm.layers.has(layer) && layer.contains(focused),
      );
    upstream = (openerLayer ? realm.layers.get(openerLayer) : realm.closed) ?? (() => undefined);
  }

  // Where focus goes back to, in order.
  function returnChain(take?: Take, strict = false) {
    return [
      options.trigger,
      () => before,
      () => upstream(take, strict),
      () => neighbour(options.content(), strict),
    ];
  }

  // An overlay opened from this one returns here after this one closed, trying
  // each target in turn with its own `take`. Reopened from that overlay, each
  // leads back to the other, so the lookup stops there.
  let resolving = false;
  const returnTarget: Resolve = (take = usable, strict = false) => {
    if (resolving) {
      return undefined;
    }
    resolving = true;
    try {
      return firstUsable(returnChain(take, strict), take);
    } finally {
      resolving = false;
    }
  };

  // With `strict`, what took the place of a trigger that left isn't a neighbour.
  function neighbour(el: HTMLElement | null | undefined, strict = false) {
    const stops = (node: Element) => tabbables(node).filter(candidate => !el?.contains(candidate));
    const trigger = path[0]?.node;
    // A trigger still in the page that can't take focus, like one disabled while
    // it was open, hands focus to what follows it, as one that left does. One
    // inside the overlay, like an input a sheet moves into its header, isn't one.
    if (trigger?.isConnected && !el?.contains(trigger)) {
      for (const node of [...path.slice(1).map(step => step.node), trigger.ownerDocument.body]) {
        const list = stops(node);
        const found =
          list.find(candidate => isAfter(trigger, candidate) && !trigger.contains(candidate)) ??
          list.filter(candidate => isAfter(candidate, trigger)).pop();
        if (found) {
          return found;
        }
      }
      return undefined;
    }
    const index = path.findIndex(
      (step, i) => !step.node.isConnected && path[i + 1]?.node.isConnected,
    );
    const step = path[index];
    const parent = path[index + 1]?.node;
    if (!step || !parent) {
      return undefined;
    }
    const next = step.next?.deref();
    const previous = step.previous?.deref();
    const inPlace = (sibling: Element | undefined): sibling is Element =>
      !!sibling?.isConnected && sibling.parentNode === parent;
    const closed = inPlace(next)
      ? next.previousElementSibling === (step.previous ? previous : null)
      : !step.next &&
        (step.previous
          ? inPlace(previous) && !previous.nextElementSibling
          : !parent.firstElementChild);
    if (strict && !closed) {
      return undefined;
    }
    const from = (node: Node, candidate: Node) =>
      node.contains(candidate) || isAfter(node, candidate);
    const after = inPlace(next)
      ? (candidate: Node) => from(next, candidate)
      : inPlace(previous)
        ? (candidate: Node) => isAfter(previous, candidate) && !previous.contains(candidate)
        : (candidate: Node) => from(parent, candidate);
    for (const { node } of path.slice(index + 1)) {
      const list = stops(node);
      const prior = inPlace(previous)
        ? list.filter(candidate => !from(previous, candidate) || previous.contains(candidate)).pop()
        : undefined;
      const found = list.find(after) ?? prior ?? list[0];
      if (found) {
        return found;
      }
    }
    return undefined;
  }

  // Whether focus rests on nothing a person can use: the body, the content it
  // leaves, or an element that's gone, inert or no longer rendered.
  function focusIsLost() {
    const active = document.activeElement;
    return (
      !active ||
      !usable(active) ||
      !!options.content()?.contains(active) ||
      insideExiting(active) ||
      active.checkVisibility?.() === false
    );
  }

  function returnFocus(
    strict: boolean,
    range?: ReturnType<typeof readCaret>,
    focusVisible?: boolean,
  ) {
    // Focusing can fail, on a hidden or disabled element. Then the next one gets a
    // turn, in the overlays this one inherits its target from too.
    const take: Take = target => {
      if (!usable(target) || options.content()?.contains(target)) {
        return false;
      }
      // A caret the app placed in it while open wins over the saved one.
      const selection = target.ownerDocument.getSelection();
      const kept =
        range && target === before
          ? selection?.rangeCount && target.contains(selection.anchorNode)
            ? readCaret(selection)
            : range
          : undefined;
      target.focus({ preventScroll: true, focusVisible });
      if (document.activeElement !== target) {
        // Ours: a focus handler that sent focus on keeps it there.
        return !focusIsLost();
      }
      if (kept && target.contains(kept.range.startContainer)) {
        const { startContainer, startOffset, endContainer, endOffset } = kept.range;
        if (kept.backward) {
          selection?.setBaseAndExtent(endContainer, endOffset, startContainer, startOffset);
        } else {
          selection?.setBaseAndExtent(startContainer, startOffset, endContainer, endOffset);
        }
      }
      return true;
    };
    const [trigger, ...onward] = returnChain(take, strict);
    // Ours: Zag's two targets take focus from anywhere; the rest only while it's lost (R357).
    return !!(
      firstUsable([() => options.finalFocus?.(), () => trigger?.()], take) ??
      (focusIsLost() ? firstUsable(onward, take) : undefined)
    );
  }

  return {
    opened() {
      // Ours: an open that binds its content again, like StrictMode's, keeps what it recorded.
      if (open) {
        return;
      }
      open = true;
      path = [];
      const active = document.activeElement;
      const content = options.content();
      // What had focus before a field in the content took it as they mounted, like with React's
      // `autoFocus`, which focuses before the open is heard (99999a5f). Ours: `document.activeElement`
      // and `contains`, not upstream's shadow-piercing reads, like the rest of this file.
      openedFrom(
        active instanceof HTMLElement && active !== active.ownerDocument.body
          ? content
            ? focusedBefore(active, node => content.contains(node))
            : active
          : undefined,
      );
    },
    bind(layer) {
      realm.layers.set(layer, returnTarget);
      // Element neighbours, since a framework's anchor comments beside the trigger,
      // like Svelte's, leave with it. Without a trigger, what had focus stands in.
      // Content that binds again after either is gone keeps the way to where it was.
      const returnsTo = [options.trigger(), path.length ? null : before].find(
        el => el?.isConnected,
      );
      if (returnsTo) {
        path = [];
      }
      for (
        let node: Element | null = returnsTo ?? null;
        node && node !== node.ownerDocument.body;
        node = node.parentElement
      ) {
        const { nextElementSibling: next, previousElementSibling: previous } = node;
        path.push({
          node,
          next: next && new WeakRef(next),
          previous: previous && new WeakRef(previous),
        });
      }
      // Ours: focus the content loses while open goes to the content (UI SDK `popup.ts`, 318b39bb).
      const content = options.content();
      const unkeep = content ? keepFocusInside(content, () => open) : () => undefined;
      return () => {
        realm.layers.delete(layer);
        unkeep();
      };
    },
    closed() {
      if (!open) {
        return;
      }
      open = false;
      realm.closed = returnTarget;
      setTimeout(() => {
        if (realm.closed === returnTarget) {
          realm.closed = undefined;
        }
      });
    },
    target: () => returnTarget(),
    restore({ focusVisible } = {}) {
      const range = caret;
      caret = undefined;
      const order = layerCount();
      // Still open, it was removed from the page, like a dialog rendered only while
      // it's open: what replaced the opener isn't a neighbour.
      const strict = open;
      open = false;
      const done = returnFocus(strict, range, focusVisible);
      // What focus went back to can leave as the framework renders the close,
      // like the row a menu's item removes. The chain goes on then.
      const target = document.activeElement;
      if (done)
        setTimeout(() => {
          if (target && !target.isConnected && focusIsLost() && layerCount() === order) {
            returnFocus(strict, undefined, focusVisible);
          }
        });
      return done;
    },
  };
}
