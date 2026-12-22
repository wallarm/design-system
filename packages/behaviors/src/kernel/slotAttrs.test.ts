import { describe, expect, it } from '@rstest/core';
import { definePrimitive } from './definePrimitive';
import { AUTHOR_OWNED, slotAttrs } from './slotAttrs';
import type { SlotDefinition, SlotView } from './types';

interface State {
  value: string;
}
const state: State = { value: 'a' };
const view: SlotView<null> = { id: slot => `tabs-1-${slot}`, key: undefined, props: {}, api: null };
type Def = SlotDefinition<State, null>;

describe('slotAttrs', () => {
  it('sets data-slot to name on root and name-slot on parts', () => {
    expect(slotAttrs('tabs', 'root', {}, state, view, {})['data-slot']).toBe('tabs');
    const def: Def = { role: 'tab', focus: 'roving' };
    expect(slotAttrs('tabs', 'trigger', def, state, view, {})).toEqual({
      'data-slot': 'tabs-trigger',
      role: 'tab',
    });
  });

  // Ours: data-slot is kebab case, like the name.
  it('a slot named in camel case is kebab case in data-slot', () => {
    expect(slotAttrs('schedule-grid', 'columnHeader', {}, state, view, {})['data-slot']).toBe(
      'schedule-grid-column-header',
    );
  });

  it('declared role beats attrs.role', () => {
    const def: Def = {
      role: 'tablist',
      attrs: () => ({ role: 'group', 'aria-orientation': 'horizontal' }),
    };
    expect(slotAttrs('tabs', 'list', def, state, view, {}).role).toBe('tablist');
  });

  it('author-owned attrs given by the consumer are dropped from slot attrs', () => {
    expect(AUTHOR_OWNED).toHaveLength(12);
    // UI SDK 8c2b4eb5, b9eb6c01: role description and value text can be translated.
    expect(AUTHOR_OWNED).toEqual(
      expect.arrayContaining(['aria-roledescription', 'aria-valuetext']),
    );
    const def: Def = {
      attrs: () => ({ 'aria-label': 'built-in', title: 'built-in', 'aria-controls': 'p1' }),
    };
    const result = slotAttrs('tabs', 'list', def, state, view, { 'aria-label': 'x' });
    expect(result).not.toHaveProperty('aria-label');
    expect(result.title).toBe('built-in');
    expect(result['aria-controls']).toBe('p1');
  });

  it('throws in development when attrs override data-slot', () => {
    const def: Def = { attrs: () => ({ 'data-slot': 'other' }) };
    expect(() => slotAttrs('tabs', 'list', def, state, view, {})).toThrow('[behaviors] tabs-list:');
  });

  it('throws in development when a focusable role has no focus', () => {
    // @ts-expect-error a focusable role needs `focus` (the runtime check stays for untyped callers)
    const def: Def = { role: 'tab' };
    expect(() => slotAttrs('tabs', 'trigger', def, state, view, {})).toThrow(
      '[behaviors] tabs-trigger:',
    );
    const viaAttrs: Def = { attrs: () => ({ role: 'button' }) };
    expect(() => slotAttrs('tabs', 'trigger', viaAttrs, state, view, {})).toThrow(
      '[behaviors] tabs-trigger:',
    );
  });

  it('a focusable role without focus is a type error, in a slot literal too', () => {
    // @ts-expect-error role "option" is focusable, so `focus` is required
    const missing: Def = { role: 'option' };
    const declared: Def = { role: 'option', focus: 'active-descendant' };
    const plain: Def = { role: 'listbox' };
    // @ts-expect-error role "searchbox" (a textbox) is focusable, so `focus` is required
    const search: Def = { role: 'searchbox' };
    expect(() => slotAttrs('typed', 'search', search, state, view, {})).toThrow(
      '[behaviors] typed-search:',
    );
    definePrimitive({
      name: 'typed',
      state: (_options: Record<never, never>) => ({}),
      api: () => null,
      slots: {
        // @ts-expect-error role "button" is focusable, so `focus` is required
        root: { role: 'button' },
        item: { role: 'menuitem', focus: 'roving' },
      },
    });
    expect([missing, declared, plain]).toHaveLength(3);
  });

  it('throws in development when attrs emit data-testid or data-analytics-*', () => {
    const testId: Def = { attrs: () => ({ 'data-testid': 'x' }) };
    expect(() => slotAttrs('tabs', 'list', testId, state, view, {})).toThrow(
      '[behaviors] tabs-list:',
    );
    const analytics: Def = { attrs: () => ({ 'data-analytics-id': 'x' }) };
    expect(() => slotAttrs('tabs', 'list', analytics, state, view, {})).toThrow(
      '[behaviors] tabs-list:',
    );
  });
});
