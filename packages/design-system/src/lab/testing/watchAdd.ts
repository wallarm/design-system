// Spies on the behaviors watchers' `add` through their realm record (`wds.watchers@1`), the
// protocol every kernel copy on the page shares, so a lab test sees which instances join.
import { rs } from '@rstest/core';

interface Joined {
  name: string;
  parts: Map<string, { el: HTMLElement }>;
}
type Add = (instance: Joined) => () => void;

/** The fields a test reads of a joining instance, checked; the parts keep their elements. */
function joined(instance: unknown): Joined {
  const parts = new Map<string, { el: HTMLElement }>();
  const name = typeof instance === 'object' && instance && 'name' in instance ? instance.name : '';
  const all = typeof instance === 'object' && instance && 'parts' in instance && instance.parts;
  if (all instanceof Map) {
    for (const entry of all) {
      const [key, part]: [unknown, unknown] = entry;
      const el = typeof part === 'object' && part && 'el' in part ? part.el : undefined;
      if (typeof key === 'string' && el instanceof HTMLElement) parts.set(key, { el });
    }
  }
  return { name: typeof name === 'string' ? name : '', parts };
}

/** Spies on `add` until the returned `restore` runs. Call it after the kernel has loaded. */
export function watchAdd() {
  const realm: unknown = Object.getOwnPropertyDescriptor(
    globalThis,
    Symbol.for('wds.watchers@1'),
  )?.value;
  const watchers =
    typeof realm === 'object' && realm && 'watchers' in realm ? realm.watchers : undefined;
  if (typeof watchers !== 'object' || !watchers) {
    throw new Error('watchAdd: no behaviors kernel on the page');
  }
  const saved: unknown = 'add' in watchers ? watchers.add : undefined;
  const add = rs.fn<Add>(() => () => undefined);
  Reflect.set(watchers, 'add', (instance: unknown) => add(joined(instance)));
  const restore = () => {
    Reflect.set(watchers, 'add', saved);
  };
  return { add, restore };
}
