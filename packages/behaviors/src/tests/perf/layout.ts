// Counts layout reads, style writes and frames per pointer move in a real browser, and flags a
// forced layout: a geometry read while a DOM write since the last drawn frame is pending, which
// makes the browser lay the page out again inside the handler. Browser only
// (`*.browser.test.tsx`): jsdom has no layout, so a read there costs nothing and proves nothing.

type Counts = Record<string, number>;

/** What `countLayout()` installed. */
export interface LayoutCounter {
  /** Counts since the last `reset()`: `reads`, `writes`, `frames`, `forced`, and each read by name. */
  read(): Counts;
  /** Zeroes the counts and forgets pending writes. */
  reset(): void;
  /** Waits until the page has drawn a frame, then forgets pending writes: that frame laid them out. */
  frame(): Promise<void>;
  /** Puts the DOM back. */
  restore(): void;
}

// Geometry getters, each of which lays the page out when a write is pending.
const geometry: [object, string[]][] = [
  [
    HTMLElement.prototype,
    ['offsetWidth', 'offsetHeight', 'offsetTop', 'offsetLeft', 'offsetParent'],
  ],
  [
    Element.prototype,
    [
      'clientWidth',
      'clientHeight',
      'clientTop',
      'clientLeft',
      'scrollWidth',
      'scrollHeight',
      'scrollTop',
      'scrollLeft',
    ],
  ],
];

/** Installs the counters on the page's prototypes. Call `restore()` when done. */
export function countLayout(): LayoutCounter {
  let counts: Counts = {};
  let dirty = false;
  const restores: (() => void)[] = [];
  const bump = (name: string) => {
    counts[name] = (counts[name] ?? 0) + 1;
  };

  // Writes, seen through a mutation observer drained synchronously: Chromium's inline style
  // properties are own properties of each declaration, so no prototype setter catches
  // `style.translate = …`. A style change is one `style` attribute record. A record whose value
  // is what it was (the same value written again) invalidates nothing, so leaves no layout pending.
  // Records the observer delivers itself (a microtask after the write) count the same.
  const observer = new MutationObserver(records => note(records));
  observer.observe(document, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeOldValue: true,
  });
  function note(records: MutationRecord[]) {
    for (const record of records) {
      if (record.type === 'attributes' && record.attributeName === 'style') bump('writes');
      const changed =
        record.type !== 'attributes' ||
        !(record.target instanceof Element) ||
        record.oldValue !== record.target.getAttribute(record.attributeName ?? '');
      if (changed) dirty = true;
    }
  }
  const drain = () => note(observer.takeRecords());

  const onRead = (name: string) => {
    drain();
    bump(name);
    bump('reads');
    if (dirty) {
      bump('forced');
      // The read laid the page out: what follows is clean until the next write.
      dirty = false;
    }
  };
  const patch = (target: object, name: string, descriptor: PropertyDescriptor) => {
    const saved = Object.getOwnPropertyDescriptor(target, name);
    if (!saved) return;
    Object.defineProperty(target, name, { ...saved, ...descriptor });
    restores.push(() => Object.defineProperty(target, name, saved));
  };
  const wrap = (target: object, name: string, before: () => void) => {
    const original: unknown = Object.getOwnPropertyDescriptor(target, name)?.value;
    if (typeof original !== 'function') return;
    patch(target, name, {
      value(this: unknown, ...args: unknown[]): unknown {
        before();
        return original.apply(this, args);
      },
    });
  };

  for (const name of ['getBoundingClientRect', 'getClientRects']) {
    wrap(Element.prototype, name, () => onRead(name));
  }
  for (const [target, names] of geometry) {
    for (const name of names) {
      // oxlint-disable-next-line typescript/unbound-method -- a getter, called on its own receiver with `call`
      const get = Object.getOwnPropertyDescriptor(target, name)?.get;
      if (!get) continue;
      // Setting scrollTop / scrollLeft scrolls, which lays nothing out: the setter stays as it is.
      patch(target, name, {
        get(this: Element) {
          onRead(name);
          return get.call(this);
        },
      });
    }
  }
  // Computed style: counted, and reading it lays out a pending write too.
  wrap(window, 'getComputedStyle', () => onRead('getComputedStyle'));
  // Frames asked for. The counter's own frames use the saved function.
  const raf = window.requestAnimationFrame.bind(window);
  wrap(window, 'requestAnimationFrame', () => bump('frames'));

  return {
    read: () => {
      drain();
      return { reads: 0, writes: 0, frames: 0, forced: 0, ...counts };
    },
    reset: () => {
      observer.takeRecords();
      counts = {};
      dirty = false;
    },
    frame: async () => {
      // After a frame's callbacks the browser lays out and paints; a task after that sees it done.
      await new Promise(resolve => raf(resolve));
      await new Promise(resolve => setTimeout(resolve, 0));
      drain();
      dirty = false;
    },
    restore: () => {
      observer.disconnect();
      for (const restore of restores.splice(0).reverse()) restore();
    },
  };
}
