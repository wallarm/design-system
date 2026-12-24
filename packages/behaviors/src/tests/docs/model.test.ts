// @rstest-environment node

import { resolve } from 'node:path';

import { beforeAll, describe, expect, it } from '@rstest/core';

import * as core from '../../index';
import * as react from '../../react/index';
import { type BehaviorsMetadata, buildMetadata, missingDocs } from './model';

const ROOT = resolve(__dirname, '../../..');
let meta: BehaviorsMetadata;

beforeAll(async () => {
  meta = await buildMetadata(ROOT);
}, 120_000);

const primitive = (name: string) => {
  const found = meta.primitives.find(p => p.name === name);
  if (!found) throw new Error(`no ${name}`);
  return found;
};

describe('docs model', () => {
  it('every primitive . exports has a doc with parts and options', () => {
    const exported = Object.entries(core)
      .filter(
        ([, value]) =>
          typeof value === 'object' && value !== null && 'config' in value && 'create' in value,
      )
      .map(([name]) => name)
      // As the model sorts them: `timeList` after `timeline`.
      .sort((a, b) => a.localeCompare(b));
    expect(meta.primitives.map(p => p.name)).toEqual(exported);
    for (const p of meta.primitives) {
      expect(p.summary, p.name).not.toBe('');
      expect(p.parts.length, p.name).toBeGreaterThan(0);
      for (const option of p.options) expect(option.doc, `${p.name}.${option.name}`).not.toBe('');
    }
  });

  // The part reference and get_primitive build an `import { … } from '/react'` line from these names.
  it('every named part is a component /react exports under that name', () => {
    const exported = new Set(Object.keys(react));
    const wrong = meta.primitives.flatMap(p =>
      p.parts
        .filter(part => part.component && !exported.has(part.component))
        .map(part => `${p.name}.${part.slot}: ${part.component}`),
    );
    expect(wrong).toEqual([]);
    const name = (p: string, slot: string) =>
      primitive(p).parts.find(part => part.slot === slot)?.component;
    expect(name('tree', 'root')).toBe('TreeRoot');
    expect(name('tree', 'item')).toBe('TreeItem');
    expect(name('toastRegion', 'toast')).toBe('ToastRoot');
    expect(name('listbox', 'group')).toBe('ListboxGroup');
    // A root rendered by hand with `usePart`, by its export.
    expect(name('input', 'root')).toBe('InputRoot');
    expect(name('textarea', 'root')).toBe('TextareaRoot');
    expect(name('nativeField', 'root')).toBe('');
    expect(primitive('fieldSet').parts.find(part => part.slot === 'root')?.component).toBe(
      'FieldSetRoot',
    );
  });

  // Listbox's item parts show `data-state` (Ark parity), never `data-highlighted`/`data-selected`.
  it("listbox's item part names its role option and states", () => {
    const item = primitive('listbox').parts.find(part => part.slot === 'item');
    expect(item).toMatchObject({
      component: 'ListboxItem',
      dataSlot: 'listbox-item',
      role: 'option',
    });
    expect(item?.states).toEqual(expect.arrayContaining(['data-state', 'data-disabled']));
    expect(primitive('listbox').options.find(o => o.name === 'orientation')?.kind).toBe('string');
    expect(primitive('listbox').reasons).toEqual(['imperative', 'item-press', 'list-navigation']);
  });

  it('stability comes from @stable/@experimental', () => {
    expect(primitive('popover').stability).toBe('stable');
    expect(primitive('listbox').stability).toBe('experimental');
    const announce = meta.behaviors.find(b => b.name === 'announce');
    expect(announce?.exports.find(e => e.name === 'announce')).toMatchObject({
      kind: 'function',
      entry: '.',
    });
    for (const b of meta.behaviors) {
      for (const e of b.exports) expect(['stable', 'experimental']).toContain(e.stability);
    }
  });

  it('a union type keeps every member, not a clipped one', () => {
    const pattern = meta.behaviors.flatMap(b => b.exports).find(e => e.name === 'Pattern');
    expect(pattern?.signature).toContain("'window-splitter'");
    expect(pattern?.signature).not.toContain('…');
  });

  it('carries the agent surface and the list data schemas', () => {
    expect(primitive('listbox').agent).toEqual({
      actions: ['setValue'],
      closed: true,
      reveals: false,
      secret: false,
    });
    expect(meta.schemas.listData).toBe(core.LIST_DATA_SCHEMA);
    expect(meta.schemas.menuData).toBe(core.MENU_DATA_SCHEMA);
  });

  it("guarantees are the titles of the part set's tests", () => {
    expect(primitive('tokenInput').guarantees).toContain('Enter calls onSubmit with the value');
    // A folder other than the primitive's name, and a primitive with no parts.
    expect(primitive('switchPrimitive').guarantees.length).toBeGreaterThan(0);
    expect(primitive('nativeField').guarantees).toEqual([]);
    // `${key} opens …` in a loop reads `* opens …`.
    expect(primitive('menu').guarantees).toContain('* opens and highlights the first item');
    // A skipped test promises nothing.
    expect(primitive('numberInput').guarantees).not.toContain(
      'keep adding and showing small steps in a percent or yen number input',
    );
    expect(primitive('calendar').guarantees).toContain(
      'keep focus off days past min and max on press',
    );
  });

  it('guides are the guides/*.md files: topic, title, and the text without its header', () => {
    expect(meta.guides.map(g => g.topic)).toContain('build-a-component');
    const guide = meta.guides.find(g => g.topic === 'build-a-component');
    expect(guide?.title).toBe('Build a Component');
    // The port comment and the title are left out; the text starts at the first paragraph.
    expect(guide?.text).toMatch(/^A component the design system doesn't have/);
    expect(guide?.text).toContain('checkComponent(');
  });

  it("missingDocs finds nothing missing in today's tree", () => {
    expect(missingDocs(ROOT)).toEqual([]);
  });
});
