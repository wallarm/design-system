// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// The icon part every component with items shares: MenuItemIcon,
// SelectItemIcon, TabsTabIcon, ToggleIcon and the rest. The icon is hidden
// from assistive technology, so an SVG `<title>`, an icon font's glyph or an
// emoji never joins the item's name, and the text typeahead, labels, filtering
// and highlighting read skips it (`textOf`). It marks its item with
// `data-has-icon` and the list around it with `data-has-icons`, so styles can
// line up items without one, and it can flip in right-to-left text.
// Ours: plain slot definitions for our `definePrimitive` (no `itemIconsFeature`: a primitive lists
// the `item-icon` and `value-icon` slots itself and creates its icons with `createItemIcons`); the
// icon takes its item's key as `value` (from `item.value`), so a renderer keys it by its item;
// the mirror rule lives in our `wds-behaviors` layer, written by `writeStyle` of
// `behaviors/modal.ts`; the dev "item with only an icon" check is left to the kernel's
// `checkName`, which every item part runs as it binds.
import { writeStyle } from '../behaviors/popups-and-layers/modal';
import { slotProps } from '../kernel/definePrimitive';
import { viewOf } from '../kernel/narrow';
import type { SlotDefinition, Store } from '../kernel/types';

/**
 * Props of an item's icon part.
 * @experimental
 */
type ItemIconProps = {
  /**
   * Flips the icon horizontally in right-to-left text, for icons that point a
   * way, like arrows and chevrons. Icons that picture a thing, like a
   * clock or a check, stay as they are.
   * @defaultValue false
   */
  mirror?: boolean;
  /** The value of the item the icon is in; taken from the enclosing item when left out. */
  value?: string;
};

/**
 * What an icon part's state reads.
 * @experimental
 */
type ItemIconState = {
  /** Whether it flips in right-to-left text. */
  mirror: boolean;
};

// The element an icon decorates and the list that element is in, as CSS
// selectors, like `[role="option"]` in `[role="listbox"]`.
type IconPlacement = { item: string; list?: string };

// How many bound icons mark each element with each attribute, so an
// attribute goes when the last icon does.
const marks = /* @__PURE__ */ new WeakMap<Element, Record<string, number>>();

// Sets `data-has-icon` on an item, or `data-has-icons` on a list, while an
// icon part inside is bound.
function mark(el: Element, attribute: 'data-has-icon' | 'data-has-icons') {
  let counts = marks.get(el);
  if (!counts) {
    counts = {};
    marks.set(el, counts);
  }
  const own = counts;
  own[attribute] = (own[attribute] ?? 0) + 1;
  if (own[attribute] === 1) {
    el.setAttribute(attribute, '');
  }
  return () => {
    own[attribute] = (own[attribute] ?? 1) - 1;
    if (own[attribute] === 0) {
      el.removeAttribute(attribute);
    }
  };
}

// Mirrored icons flip in right-to-left text. One rule per document, in the
// lowest cascade layer, so any class wins. `:dir()` follows the `dir`
// attribute, so a direction that changes later flips them too. `scale` leaves
// a class's `transform`, `rotate` and `translate` alone, and only applies to a
// box, so a mirrored icon is an inline block unless a class says otherwise.
const mirrorRule =
  '@layer wds-behaviors{:where([data-mirror][aria-hidden]){display:inline-block}:where([data-mirror][aria-hidden]:dir(rtl)){scale:-1 1}}';

function addMirrorRule(doc: Document) {
  writeStyle(doc, 'wds-mirror', mirrorRule);
}

// Marks the icon's item and list. Frameworks can bind an icon before its item
// or list is in place or has its role, like a closed list's content, which
// takes its role when it opens. So it looks again a microtask later, then
// after each change until it finds both.
function placeIcon(
  el: HTMLElement,
  placement: IconPlacement,
  subscribe: (listener: () => void) => () => void,
) {
  let unmarkItem: (() => void) | undefined;
  let unmarkList: (() => void) | undefined;
  let unsubscribe: (() => void) | undefined;
  let active = true;
  const place = () => {
    const item = el.parentElement?.closest<HTMLElement>(placement.item);
    if (!item) {
      return false;
    }
    if (!unmarkItem) {
      unmarkItem = mark(item, 'data-has-icon');
    }
    if (!placement.list) {
      return true;
    }
    const list = item.parentElement?.closest(placement.list);
    if (list) {
      unmarkList = mark(list, 'data-has-icons');
    }
    return !!list;
  };
  const placeOnChange = () => {
    if (!place()) {
      return;
    }
    unsubscribe?.();
    unsubscribe = undefined;
  };
  if (!place()) {
    queueMicrotask(() => {
      if (active && !place()) {
        unsubscribe = subscribe(placeOnChange);
      }
    });
  }
  return () => {
    active = false;
    unsubscribe?.();
    unmarkItem?.();
    unmarkList?.();
  };
}

/**
 * An icon inside an item, like an option. `register` hears about each icon's
 * element, for a value that shows the selected item's icon.
 */
function itemIconPart<State, Api>(
  placement: IconPlacement & {
    register?: (el: HTMLElement, context: { api: Api; props: ItemIconProps }) => () => void;
  },
): SlotDefinition<State, Api, ItemIconState, ItemIconProps> {
  return {
    // Its item is the one it's inside.
    props: slotProps<ItemIconProps>({
      mirror: 'boolean',
      value: { kind: 'string', from: 'item.value' },
    }),
    state: (_state, { props }) => ({ mirror: !!props.mirror }),
    attrs: (_state, { props }) => ({
      'aria-hidden': 'true',
      'data-mirror': props.mirror ? '' : undefined,
    }),
    bind(el, { api, props, store }) {
      addMirrorRule(el.ownerDocument);
      const unplace = placeIcon(el, placement, store.subscribe);
      const unregister = placement.register?.(el, { api, props });
      return () => {
        unplace();
        unregister?.();
      };
    },
  };
}

// The icons of a list's items by key, for a value that shows the selected
// item's icon. An icon is remembered after its item leaves the page, as a
// copy, like a label, so a closed list's value keeps showing it.
function createItemIcons(store: Pick<Store<{ icons: number }>, 'get' | 'set'>) {
  const icons = new Map<string, Element>();
  let queued = false;
  // Batched, since a long list registers all at once.
  const changed = () => {
    if (queued) {
      return;
    }
    queued = true;
    queueMicrotask(() => {
      queued = false;
      store.set({ icons: store.get().icons + 1 });
    });
  };
  return {
    /** The icon element of an item. */
    get: (key: string): Element | undefined => icons.get(key),
    /** Remembers an item's icon until another replaces it. `keep` copies it when it leaves. */
    register(key: string, icon: Element, keep?: (icon: Element) => Element): () => void {
      icons.set(key, icon);
      changed();
      return () => {
        if (icons.get(key) === icon && keep) {
          icons.set(key, keep(icon));
        }
      };
    },
  };
}

type ItemIcons = ReturnType<typeof createItemIcons>;

// What an icon leaves behind when its item unmounts: a copy, since the
// element itself is about to leave the page and may be emptied.
const keepCopy = (icon: Element): Element => {
  const copy = icon.cloneNode(true);
  return copy instanceof viewOf(icon).Element ? copy : icon;
};

// Where an option's icon is: in an option of a listbox.
const optionIcon: IconPlacement = { item: '[role="option"]', list: '[role="listbox"]' };

// What the selected item's icon needs from its component.
type ValueIconApi = {
  internal: { icons: ItemIcons; selection: { keys: () => string[] } };
};

// Remembers an option's icon by its item's key, for a value that shows it.
function rememberIcon(
  el: HTMLElement,
  { api, props }: { api: ValueIconApi; props: ItemIconProps },
) {
  return props.value === undefined
    ? () => undefined
    : api.internal.icons.register(props.value, el, keepCopy);
}

// The selected item's icon, while exactly one item is selected and it has one.
function selectedIcon(api: ValueIconApi): Element | undefined {
  const [key, ...rest] = api.internal.selection.keys();
  return key !== undefined && rest.length === 0 ? api.internal.icons.get(key) : undefined;
}

// Copies an icon's content into another element, replacing what was there,
// and whether it flips in right-to-left text.
function copyIcon(icon: Element | undefined, into: HTMLElement) {
  into.replaceChildren(...Array.from(icon?.childNodes ?? [], node => node.cloneNode(true)));
  into.toggleAttribute('data-mirror', !!icon?.hasAttribute('data-mirror'));
}

/**
 * The selected item's icon, outside the list: next to a combobox's input.
 * Rendered while one item is selected and it has an icon. Its content is a
 * copy of that icon's, so frameworks render it empty.
 */
function valueIconPart<State extends { icons: number }, Api extends ValueIconApi>(): SlotDefinition<
  State,
  Api
> {
  return {
    present: (_state, { api }) => selectedIcon(api) !== undefined,
    attrs: () => ({ 'aria-hidden': 'true' }),
    bind(el, { api, store }) {
      let shown: Element | undefined;
      let changes: MutationObserver | undefined;
      const write = () => {
        const icon = selectedIcon(api);
        if (icon === shown) {
          return;
        }
        shown = icon;
        copyIcon(icon, el);
        changes?.disconnect();
        // An icon library can fill an icon in after it renders, like an SVG it
        // loads, so the copy follows the icon while it's on the page.
        const view = icon?.isConnected ? icon.ownerDocument.defaultView : null;
        if (icon && view?.MutationObserver) {
          // An icon whose item left is remembered as a copy, and the element
          // itself may be emptied on its way out, so the copy shows instead.
          changes ??= new view.MutationObserver(() => {
            if (selectedIcon(api) === shown) {
              copyIcon(shown, el);
            } else {
              write();
            }
          });
          changes.observe(icon, {
            childList: true,
            subtree: true,
            characterData: true,
            attributes: true,
          });
        }
      };
      write();
      const unsubscribe = store.subscribe(write);
      return () => {
        unsubscribe();
        changes?.disconnect();
      };
    },
  };
}

export {
  createItemIcons,
  type ItemIconProps,
  type ItemIconState,
  type ItemIcons,
  itemIconPart,
  mirrorRule,
  optionIcon,
  rememberIcon,
  valueIconPart,
};
