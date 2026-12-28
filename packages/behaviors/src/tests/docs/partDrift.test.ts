// The part reference against what a part shows (R318): every primitive rendered with `mount`,
// driven by its keys, shows only the `data-*` attributes and CSS variables its reference names.

import { resolve } from 'node:path';

import { beforeAll, describe, expect, it } from '@rstest/core';

import { FIXTURES } from '../fixtures';
import { type BehaviorsMetadata, buildMetadata } from './model';

let meta: BehaviorsMetadata;

beforeAll(async () => {
  meta = await buildMetadata(resolve(__dirname, '../../..'));
}, 120_000);

// The consumer's and the kernel's own: never a part's state.
const OWNED = /^data-(slot|testid|analytics-.*)$/;

/** `slot: name` for each attribute or variable a `[data-slot]` element shows. */
function shown(container: HTMLElement, name: string, seen: Set<string>) {
  // oxlint-disable-next-line wds/no-data-slot-locator -- every part of every primitive is the subject, named by its slot
  for (const el of container.ownerDocument.querySelectorAll<HTMLElement>('[data-slot]')) {
    const dataSlot = el.getAttribute('data-slot') ?? '';
    const slot = dataSlot === name ? 'root' : dataSlot.replace(`${name}-`, '');
    for (const attr of el.getAttributeNames()) {
      if (attr.startsWith('data-') && !OWNED.test(attr)) seen.add(`${slot}: ${attr}`);
    }
    for (let i = 0; i < el.style.length; i++) {
      const property = el.style.item(i);
      if (property.startsWith('--')) seen.add(`${slot}: ${property}`);
    }
  }
}

describe('part drift', () => {
  it.each(Object.entries(FIXTURES))(
    '%s shows only the data attributes and variables its part reference names',
    async (exportName, f) => {
      const doc = meta.primitives.find(p => p.name === exportName);
      if (!doc) throw new Error(`no docs for ${exportName}`);
      const seen = new Set<string>();
      const view = f.mount();
      try {
        shown(view.container, f.name, seen);
        for (const key of [...f.keys, 'Tab', 'Enter']) {
          await view.keys(key);
          shown(view.container, f.name, seen);
        }
      } finally {
        view.unmount();
      }
      const named = new Set(
        doc.parts.flatMap(part => [...part.states, ...part.vars].map(n => `${part.slot}: ${n}`)),
      );
      expect([...seen].filter(item => !named.has(item))).toEqual([]);
    },
  );
});
