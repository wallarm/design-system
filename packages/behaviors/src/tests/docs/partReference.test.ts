// @rstest-environment node

import { resolve } from 'node:path';

import { describe, expect, it } from '@rstest/core';

import { partReference } from './partReference';

const primitives = resolve(__dirname, '../../primitives');

describe('partReference', () => {
  it("a spread kernel helper's attributes are followed one level", () => {
    // `bind: ctx.api.bindContent` → `pushLayer` (layers.ts) writes `--layer-index`.
    const content = partReference(`${primitives}/popover/popoverPrimitive.ts`, 'content');
    expect(content.role).toBe('dialog');
    expect(content.states).toContain('data-state');
    expect(content.vars).toContain('--layer-index');
    // `...look(state, key, props)`, a helper in the same file.
    expect(partReference(`${primitives}/listbox/listboxPrimitive.ts`, 'item-text').states).toEqual([
      'data-disabled',
      'data-state',
    ]);
  });

  it("a slot spread in from another primitive's config is found", () => {
    // Switch's `slots: { ...base.slots }`, base being checkbox's config.
    const control = partReference(`${primitives}/switch/switchPrimitive.ts`, 'control', 'switch');
    expect(control.states).toEqual(expect.arrayContaining(['data-state', 'data-hover']));
  });

  it('names the slot it lacks', () => {
    expect(() => partReference(`${primitives}/popover/popoverPrimitive.ts`, 'nope')).toThrow(
      /no slot "nope"/,
    );
  });
});
