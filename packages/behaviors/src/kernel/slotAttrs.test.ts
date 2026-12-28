import { describe, expect, it } from '@rstest/core';

import type { Assignable } from '../testing/typeEquals';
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
    const needsFocus: Assignable<{ role: 'tab' }, Def> = false;
    expect(needsFocus).toBe(false);
    // The runtime check stays for untyped callers: a definition whose `focus` was taken away.
    const def: Def = { role: 'tab', focus: 'roving' };
    Reflect.deleteProperty(def, 'focus');
    expect(() => slotAttrs('tabs', 'trigger', def, state, view, {})).toThrow(
      '[behaviors] tabs-trigger:',
    );
    const viaAttrs: Def = { attrs: () => ({ role: 'button' }) };
    expect(() => slotAttrs('tabs', 'trigger', viaAttrs, state, view, {})).toThrow(
      '[behaviors] tabs-trigger:',
    );
  });

  it('a focusable role without focus is a type error, in a slot literal too', () => {
    // Role "option" is focusable, so `focus` is required.
    const missing: Assignable<{ role: 'option' }, Def> = false;
    const declared: Def = { role: 'option', focus: 'active-descendant' };
    const plain: Def = { role: 'listbox' };
    // Role "searchbox" (a textbox) is focusable, so `focus` is required; an untyped caller's
    // definition without it throws.
    const searchNeedsFocus: Assignable<{ role: 'searchbox' }, Def> = false;
    const search: Def = { role: 'searchbox', focus: 'native' };
    Reflect.deleteProperty(search, 'focus');
    expect(() => slotAttrs('typed', 'search', search, state, view, {})).toThrow(
      '[behaviors] typed-search:',
    );
    definePrimitive({
      name: 'typed',
      state: (_options: Record<never, never>) => ({}),
      api: () => null,
      slots: {
        root: {},
        item: { role: 'menuitem', focus: 'roving' },
      },
    });
    // Role "button" is focusable, so a slot needs `focus` with it: in the slots definePrimitive
    // takes, as a literal there is typed.
    type Slots = Parameters<
      typeof definePrimitive<Record<never, never>, object, null, { root: unknown }>
    >[0]['slots'];
    const buttonNeedsFocus: Assignable<{ root: { role: 'button' } }, Slots> = false;
    const buttonWithFocus: Assignable<{ root: { role: 'button'; focus: 'native' } }, Slots> = true;
    expect([missing, searchNeedsFocus, buttonNeedsFocus, buttonWithFocus]).toEqual([
      false,
      false,
      false,
      true,
    ]);
    expect([declared, plain]).toHaveLength(2);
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
