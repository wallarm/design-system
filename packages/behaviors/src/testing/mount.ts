// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// A primitive rendered without a framework, for tests: every slot in the
// markup becomes a plain element, wired the way a renderer wires it, and the
// test drives it with a person's input and reads what changed and what was
// announced. Ours: our kernel has no part objects, so this renders each slot
// from its definition the way `createParts` does (`slotAttrs`, `on`, `press`,
// `bind`/`update`, `present`), records it in `instance.parts` and connects the
// instance, so the agent registry sees a mount as it sees a React one.
// `changes` and `settled` are what `observe` hears from it, as upstream's. Also
// ours: a string target names a part, `asAgent`, `rerender` and `container`.

import { listen, type ObservedChange } from '../agent/registry';
import { setAnnouncer } from '../behaviors/platform/announce';
import { type Primitive, readState } from '../kernel/definePrimitive';
import { ignoredKey } from '../kernel/events';
import { slotId } from '../kernel/ids';
import { isPressEvent } from '../kernel/narrow';
import { slotAttrs } from '../kernel/slotAttrs';
import { withSource } from '../kernel/source';
import type { Attrs, SlotDefinition, SlotEventContext, SlotView } from '../kernel/types';
import type { Part } from '../kernel/watchers';
import { click, drag, hover, keys, settle, typeText } from './input';
import { type MarkupNode, parseMarkup, slotOfTag } from './markup';
import { slotProps, slotSchema, tagOf } from './schema';

let mounted = 0;

// What each mount hears announced. `announce` names no instance, so every
// mount hears what's announced while it's mounted, and the last one to
// unmount gives announcements back to the page's live regions.
const announcers = new Set<(text: string) => void>();
const announceToMounts = (text: string) => {
  for (const hear of announcers) hear(text);
};

function listenToAnnouncements(hear: (text: string) => void) {
  announcers.add(hear);
  setAnnouncer(announceToMounts);
  return () => {
    announcers.delete(hear);
    if (!announcers.size) {
      setAnnouncer(undefined);
    }
  };
}

// Parts have no layout in a DOM made for tests. Each gets a box by its place
// among its siblings of the same slot, in a column, or a row when its list is
// horizontal, mirrored in right to left text, so a drag and spatial arrows
// move past real positions. The slot is read through `dataset`, so the perf gates' attribute
// count (`src/tests/perf`) sees what the code under test reads, not this stand-in's own reads.
function layOut(el: HTMLElement) {
  el.getBoundingClientRect = () => {
    const siblings = el.parentElement
      ? [...el.parentElement.children].filter(
          child =>
            (child instanceof HTMLElement || child instanceof SVGElement) &&
            child.dataset.slot === el.dataset.slot,
        )
      : [el];
    const index = Math.max(0, siblings.indexOf(el));
    const row = el.closest('[aria-orientation="horizontal"], [data-orientation="horizontal"]');
    // A row runs right to left in right to left text, as a browser lays it out.
    const rtl = el.closest('[dir]')?.getAttribute('dir') === 'rtl';
    const [width, height] = row ? [100, 40] : [200, 40];
    const x = row ? (rtl ? siblings.length - 1 - index : index) * width : 0;
    const y = row ? 0 : index * height;
    return {
      x,
      y,
      left: x,
      top: y,
      width,
      height,
      right: x + width,
      bottom: y + height,
      toJSON: () => ({}),
    };
  };
  // Rendered while in the page, so what follows an element, like a popup its
  // trigger, finds it there after the first look.
  el.getClientRects = () => {
    const rects = new RectList();
    if (el.isConnected) rects.push(el.getBoundingClientRect());
    return rects;
  };
}

// The boxes `getClientRects` returns: an array, with the `item` a `DOMRectList` has.
class RectList extends Array<DOMRect> implements DOMRectList {
  item(index: number): DOMRect | null {
    return this[index] ?? null;
  }
}

let styleHolders = 0;

// No top layer in a test DOM, so popups render in place, and the DOM's own styles would keep an
// open one hidden, where nothing inside can take focus. Held while a mount lives and removed after
// the last, so a real page that runs the kit keeps its own popover display.
function holdTestingStyle(doc: Document): () => void {
  styleHolders += 1;
  if (!doc.querySelector('style[data-wds-testing]')) {
    const style = doc.createElement('style');
    style.setAttribute('data-wds-testing', '');
    style.textContent = '[popover][data-open] { display: block !important }';
    doc.head.append(style);
  }
  return () => {
    styleHolders -= 1;
    if (styleHolders === 0) doc.querySelector('style[data-wds-testing]')?.remove();
  };
}

// Shown unless it or an ancestor is hidden, not displayed or invisible.
function shown(el: Element): boolean {
  if (!el.isConnected) {
    return false;
  }
  for (let node: Element | null = el; node; node = node.parentElement) {
    if (node instanceof HTMLElement && node.hidden) {
      return false;
    }
    const style = getComputedStyle(node);
    if (style.display === 'none' || style.visibility === 'hidden') {
      return false;
    }
  }
  return true;
}

// What a DOM made for tests leaves out that primitives call: animations, which
// it never runs, visibility, which it can't compute without layout, and hit
// testing, answered from the boxes parts are given.
function fillGaps(doc: Document) {
  // Optional here: a test DOM may lack them.
  const proto: Partial<Pick<Element, 'getAnimations' | 'checkVisibility' | 'scrollIntoView'>> =
    Element.prototype;
  proto.getAnimations ??= () => [];
  proto.scrollIntoView ??= () => undefined;
  proto.checkVisibility ??= function (this: Element) {
    return shown(this);
  };
  // Ours: over a stub a setup file left, like `() => []`, too; never over a browser's own.
  const native: Partial<Pick<Document, 'elementsFromPoint'>> = Document.prototype;
  if (typeof native.elementsFromPoint !== 'function') {
    doc.elementsFromPoint = (x: number, y: number) =>
      [...doc.querySelectorAll('[data-slot]')]
        .filter(el => {
          const box = el.getBoundingClientRect();
          return x >= box.left && x < box.right && y >= box.top && y < box.bottom;
        })
        .reverse();
    doc.elementFromPoint = (x: number, y: number) => doc.elementsFromPoint(x, y)[0] ?? null;
  }
}

// Ours: the DOM side of what React does with a slot's attributes, which are
// written the way React props are (`tabIndex`, booleans, a `style` object).
const DISABLEABLE = new Set([
  'button',
  'input',
  'select',
  'textarea',
  'fieldset',
  'optgroup',
  'option',
]);
const NATIVE = new Set(['BUTTON', 'INPUT', 'SELECT', 'TEXTAREA', 'SUMMARY']);
const domName = (name: string) =>
  name === 'className' ? 'class' : name === 'htmlFor' ? 'for' : name.toLowerCase();
const kebab = (name: string) =>
  name.startsWith('--') ? name : name.replace(/[A-Z]/g, char => `-${char.toLowerCase()}`);

/** A slot's attrs as its host element takes them, as `createParts` adjusts them. */
function hostAttrs<S, A>(def: SlotDefinition<S, A>, read: Attrs, host: string): Attrs {
  const attrs = { ...read };
  if (attrs.disabled && !DISABLEABLE.has(host)) {
    attrs['aria-disabled'] = 'true';
    delete attrs.disabled;
  }
  if (def.typeOnButtonHost && host !== 'button') delete attrs.type;
  return attrs;
}

function writeAttrs(el: HTMLElement, next: Attrs, last: Attrs) {
  for (const name in last) {
    if (next[name] === undefined) {
      if (name === 'style') el.removeAttribute('style');
      else el.removeAttribute(domName(name));
    }
  }
  for (const [name, value] of Object.entries(next)) {
    if (name === 'style' && typeof value === 'object') {
      el.removeAttribute('style');
      for (const [property, css] of Object.entries(value)) {
        el.style.setProperty(kebab(property), css);
      }
      continue;
    }
    if (el instanceof HTMLInputElement && name === 'checked') {
      el.checked = Boolean(value);
      continue;
    }
    const attr = domName(name);
    const enumerated = /^(aria|data)-/.test(attr);
    // As React writes it: an object anywhere but `style` turns into its default string.
    const text = typeof value === 'object' ? '[object Object]' : String(value ?? '');
    if (value === undefined || (value === false && !enumerated)) el.removeAttribute(attr);
    else el.setAttribute(attr, value === true && !enumerated ? '' : text);
    if (el instanceof HTMLInputElement && name === 'value' && el.value !== text) {
      el.value = text;
    }
  }
}

// The DOM event behind React's `onChange`: each input on a text field, the click on a checkbox or
// radio, else `change`. Read as the event comes, since the element gets its `type` after its handlers.
const changeEvent = (el: HTMLElement) =>
  el instanceof HTMLInputElement && /^(checkbox|radio)$/.test(el.type)
    ? 'click'
    : el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && el.type !== 'file')
      ? 'input'
      : 'change';

// An `a[href]` activates on Enter itself; a link gets no keyboard press at all.
const activatesOn = (el: HTMLElement, key: string) =>
  NATIVE.has(el.tagName) ||
  (el.tagName === 'A' &&
    el.hasAttribute('href') &&
    (key === 'Enter' || (el.getAttribute('role') ?? 'link') === 'link'));

/**
 * A primitive mounted from markup without a framework (`mount`).
 * @experimental
 */
export interface Mounted<S, A, O = Record<string, unknown>> {
  /** The element the markup renders into, in the page. */
  container: HTMLElement;
  /** The first element of the markup, usually the root part. */
  root: HTMLElement;
  /** The instance's state now, with the options over it. */
  readonly state: S;
  /** The instance's api, the methods a controller calls. */
  api: A;
  /** The element of a part, by slot and, for a slot with several parts, its key, like an item's value. */
  part(slot: string, key?: string): HTMLElement | undefined;
  /** Every change that went through, step by step, with its reason and source. */
  changes: ObservedChange[];
  /** Changes as `observe` reports them: one per interaction a commit settles. */
  settled: ObservedChange[];
  /** What screen readers would read, in order. */
  announced: string[];
  /** Presses keys one after another on the focused element, like `"Tab"`, `"Shift+Tab"` or `"Space"`. Tab from elsewhere in the page goes into the markup. */
  keys(...names: string[]): Promise<void>;
  /** Types text into the focused element, a key per character. */
  type(text: string): Promise<void>;
  /** Clicks a part (`'slot'` or `'slot:key'`) or an element with a mouse. */
  click(target: Element | string): Promise<void>;
  /** Moves a mouse onto a part or an element. */
  hover(target: Element | string): Promise<void>;
  /** Drags a part or an element with a mouse onto another, or by a distance. */
  drag(
    target: Element | string,
    to: { to: Element | string } | { by: { x: number; y: number } },
  ): Promise<void>;
  /** Waits for what the primitive scheduled: microtasks, a timer and two frames. */
  settle(): Promise<void>;
  /** Runs `run` as an agent: the changes it makes report the source `'agent'`. */
  asAgent(run: () => unknown): Promise<void>;
  /** Renders again with these options over the current ones, as a framework does after its first render. */
  rerender(options: Partial<O>): void;
  /** Unbinds every part, disconnects the instance and removes the markup. */
  unmount: () => void;
}

interface Entry {
  slot: string;
  key: string | undefined;
  el: HTMLElement;
  shows: boolean;
  sync(force?: boolean): void;
  unbind(): void;
}

/**
 * Renders a primitive's slots from markup, without a framework, wired the way
 * `createParts` wires them: attributes, handlers, presses, presence and
 * `bind`/`update`, kept current on every change. Each tag in `markup` is a
 * slot, and its attributes are the slot's props, parsed by the slot's schema;
 * other tags, attributes and text stay as they are. The instance connects and
 * its parts land in `instance.parts`, so `createAgent()` finds it. Needs a DOM,
 * like jsdom; it fills in the animations and hit testing those leave out.
 *
 * @example
 * const view = mount(tabs, { defaultValue: 'a' }, '<root><list><trigger value="a">A</trigger><trigger value="b">B</trigger></list></root>')
 * await view.keys('Tab', 'ArrowRight')
 * expect(view.state.value).toBe('b')
 *
 * @experimental
 */
function mount<O, S, A>(
  primitive: Primitive<O, S, A, unknown>,
  options: O,
  markup: string,
): Mounted<S, A, O> {
  const doc = document;
  fillGaps(doc);
  const id = `mount-${++mounted}`;
  const changes: ObservedChange[] = [];
  const settled: ObservedChange[] = [];
  const announced: string[] = [];
  const cleanups: (() => void)[] = [
    listen(change => change.id === id && changes.push(change), true),
    listen(change => change.id === id && settled.push(change)),
  ];
  // A cleanup that throws doesn't stop the rest, so nothing a mount made outlives it.
  function unmount() {
    const errors: unknown[] = [];
    for (const step of cleanups.splice(0).reverse()) {
      try {
        step();
      } catch (error) {
        errors.push(error);
      }
    }
    if (errors.length) {
      throw errors[0];
    }
  }
  function unmountingOnError<T>(run: () => T) {
    try {
      return run();
    } catch (error) {
      unmount();
      throw error;
    }
  }
  cleanups.push(holdTestingStyle(doc));
  cleanups.push(listenToAnnouncements(text => announced.push(text)));
  const container = doc.createElement('div');
  doc.body.append(container);
  cleanups.push(() => container.remove());
  let current = options;
  const instance = unmountingOnError(() => primitive.create(current, id));
  const { store, api } = instance;
  // The instance's own primitive, typed with its slots.
  const { slots } = instance.primitive.config;
  const schema = slotSchema(slots);
  const entries: Entry[] = [];
  const state = () => readState(primitive, store.get(), current);
  const committedId = (slot: string, key?: string) => slotId(id, current, slot, key);

  // Renders a markup node into `parent`, with the props of the parts around it
  // for props a nested part takes from its parent, like an item's `value`.
  function render(
    node: MarkupNode | string,
    parent: Node,
    around: Record<string, Record<string, unknown>>,
  ) {
    if (typeof node === 'string') {
      parent.appendChild(doc.createTextNode(node));
      return;
    }
    const tag = slotOfTag(node.tag, slots);
    const own = schema[tag];
    const def = slots[tag];
    if (!own || !def) {
      const el = doc.createElement(node.tag);
      for (const [name, value] of node.attributes) {
        el.setAttribute(name, value);
      }
      parent.appendChild(el);
      for (const child of node.children) {
        render(child, el, around);
      }
      return;
    }
    const slot = tag;
    const { props, extra, as } = slotProps(
      own,
      node.attributes,
      around,
      () => `${id}-${slot}-${entries.length}`,
    );
    const root = slot === 'root';
    const given = Object.fromEntries(extra);
    // React keys a part by its `value` or `id` prop, declared with `slotProps` or not.
    const ownKey = root ? undefined : (props.value ?? props.id ?? given.value ?? given.id);
    // oxlint-disable-next-line typescript/no-base-to-string -- keyed as `createParts` keys it: React's String() of the prop
    const key = ownKey === undefined ? undefined : String(ownKey);
    const view = (): SlotView<A> => ({ id: committedId, key, props, api });
    const read = () => slotAttrs(primitive.name, slot, def, state(), view(), given);
    const el = doc.createElement(as ?? tagOf(read()));
    const host = el.tagName.toLowerCase();
    for (const [name, value] of extra) {
      el.setAttribute(name, value);
    }
    layOut(el);
    const context = (): SlotEventContext<S, A> => ({ ...view(), el, store });

    // Handlers per DOM event, run in order until one prevents it, as the React parts merge them.
    const handlers: Record<string, ((event: Event) => void)[]> = {};
    const add = (type: string, run: (event: Event) => void) => {
      (handlers[type] ??= []).push(run);
    };
    for (const [type, handler] of Object.entries(def.on ?? {})) {
      if (!handler) continue;
      // Method syntax, as `SlotBehavior.on` declares it: a `keydown` handler takes a KeyboardEvent.
      const run: { run(event: Event, ctx: SlotEventContext<S, A>): void }['run'] = handler;
      if (type !== 'change') {
        // As the React parts: an IME's composing key or a keyless keydown reaches no handler.
        add(type, event => {
          if (!ignoredKey(event)) run(event, context());
        });
      } else {
        // A click changes a checkbox or radio only when it flips what was rendered, as React tracks it.
        const onChange = (event: Event) => {
          const flipped = !(el instanceof HTMLInputElement) || el.checked !== Boolean(last.checked);
          if (changeEvent(el) === event.type && (event.type !== 'click' || flipped)) {
            run(event, context());
          }
        };
        add('change', onChange);
        add('input', onChange);
        add('click', onChange);
      }
    }
    if (def.press) {
      let armed = false;
      const ownPress = (event: Event, name: string) =>
        !ignoredKey(event) &&
        'key' in event &&
        event.key === name &&
        event.target === el &&
        !activatesOn(el, name);
      const pressed = (event: Event) =>
        def.press?.(context(), isPressEvent(event) ? event : undefined);
      add('click', pressed);
      // Enter presses on keydown, Space on keyup (its keydown is prevented so the page doesn't scroll).
      add('keydown', event => {
        if (ownPress(event, ' ')) {
          event.preventDefault();
          armed = true;
        } else if (ownPress(event, 'Enter')) pressed(event);
      });
      add('keyup', event => {
        if (ownPress(event, ' ') && armed) {
          armed = false;
          pressed(event);
        }
      });
      el.addEventListener('blur', () => {
        armed = false;
      });
    }
    for (const [type, list] of Object.entries(handlers)) {
      el.addEventListener(type, event => {
        for (const run of list) if (!event.defaultPrevented) run(event);
      });
    }

    const placeholder = doc.createComment(slot);
    parent.appendChild(placeholder);
    // A part that isn't present waits as a comment, unbound, and takes its
    // place and binds when it is, as a renderer binds only what it renders.
    let ready = false;
    let cleanup: (() => void) | undefined;
    let bound = false;
    let last: Attrs = {};
    let lastJson = '';
    let tracked: unknown;
    const value = props.value ?? given.value;
    const mapKey = `${slot}:${!root && typeof value === 'string' ? value : ''}`;
    const record: Part = {
      slot,
      key: mapKey.slice(slot.length + 1),
      get props() {
        return props;
      },
      el,
    };
    const unbind = () => {
      if (!bound) return;
      bound = false;
      if (instance.parts.get(mapKey)?.el === el) instance.parts.delete(mapKey);
      const done = cleanup;
      cleanup = undefined;
      done?.();
    };
    const entry: Entry = {
      slot,
      key,
      el,
      shows: false,
      unbind,
      sync(force = false) {
        const now = state();
        const shows = def.present?.(now, view()) !== false;
        entry.shows = shows;
        const attrs = hostAttrs(def, read(), host);
        const json = JSON.stringify(attrs);
        const changed = json !== lastJson;
        writeAttrs(el, attrs, last);
        last = attrs;
        lastJson = json;
        const swaps = shows ? placeholder.parentNode : el.parentNode;
        if (shows && swaps) {
          placeholder.replaceWith(el);
        } else if (!shows && swaps) {
          el.replaceWith(placeholder);
        }
        if (!ready) {
          return;
        }
        // Nor is a part rendered inside one that isn't.
        const rendered =
          shows && !entries.some(outer => outer !== entry && !outer.shows && outer.el.contains(el));
        const track = def.track?.(now);
        const watched = !Object.is(track, tracked);
        tracked = track;
        if (rendered && !bound) {
          bound = true;
          if (!instance.parts.get(mapKey)?.el.isConnected) instance.parts.set(mapKey, record);
          // Binding can change state, which syncs this again before it returns.
          const result = def.bind?.(el, context());
          if (bound) cleanup = result || undefined;
          else if (result) result();
        } else if (!rendered && bound) {
          unbind();
        } else if (bound && (changed || watched || force)) {
          def.update?.(el, context());
        }
        if (swaps) {
          for (const inner of entries) {
            if (inner !== entry && el.contains(inner.el)) inner.sync();
          }
        }
      },
    };
    entries.push(entry);
    for (const child of node.children) {
      render(child, el, { ...around, [slot]: props });
    }
    binds.push(() => {
      ready = true;
      entry.sync();
    });
  }

  // Parts bind once every element is in the page, children before their parent, as React's ref
  // callbacks do; the instance connects after, as its effect does.
  const binds: (() => void)[] = [];
  const syncAll = (force?: boolean) => {
    for (const entry of entries) entry.sync(force);
  };
  unmountingOnError(() => {
    for (const node of parseMarkup(markup)) {
      render(node, container, {});
    }
    // Unbinding comes first and disconnecting after, as React detaches refs before effects clean up.
    let connected = false;
    cleanups.push(() => {
      try {
        for (const entry of entries) entry.unbind();
      } finally {
        if (connected) instance.disconnect();
      }
    });
    // Place every part first, so a child knows its parent shows before it binds.
    syncAll();
    for (const bindPart of binds) bindPart();
    instance.setOptions(current);
    instance.connect();
    connected = true;
    cleanups.push(store.subscribe(() => syncAll()));
    syncAll();
  });
  // A string target names a part: `'slot'` or `'slot:key'`.
  const resolve = (target: Element | string) => {
    if (typeof target !== 'string') return target;
    const [slot = '', key] = target.split(':');
    const found = view.part(slot, key);
    if (!found) throw new Error(`No ${target} part in the markup.`);
    return found;
  };

  const view: Mounted<S, A, O> = {
    container,
    root:
      container.firstElementChild instanceof HTMLElement ? container.firstElementChild : container,
    get state() {
      return state();
    },
    api,
    part: (slot, key) =>
      entries.find(entry => entry.slot === slot && (key === undefined || entry.key === key))?.el,
    changes,
    settled,
    announced,
    keys: (...names) => keys(doc, names, container),
    type: text => typeText(doc, text),
    click: target => click(resolve(target)),
    hover: target => hover(resolve(target)),
    drag: (target, to) => drag(resolve(target), 'to' in to ? { to: resolve(to.to) } : to),
    settle,
    async asAgent(run) {
      await withSource('agent', run);
      await settle();
    },
    rerender(patch) {
      current = { ...current, ...patch };
      instance.setOptions(current);
      syncAll(true);
    },
    unmount,
  };
  return view;
}

export { domName, hostAttrs, kebab, mount };
