import { describe, expect, it, rs } from '@rstest/core';

import { createStore } from '../../kernel/store';
import type { ChangeDetails, PrimitiveContext } from '../../kernel/types';
import { createDisclosure } from './disclosure';

interface Options {
  value?: string[];
  onValueChange?: (value: string[], details: ChangeDetails) => void;
}
interface State {
  value: string[];
}

function setup(
  initial: string[],
  options: Options = {},
  modes: { multiple?: boolean; collapsible?: boolean } = {},
) {
  const ctx: PrimitiveContext<Options, State> = {
    id: 'd1',
    name: 'test',
    store: createStore<State>({ value: initial }),
    options: () => options,
    controlled: ['value'],
    onConnect: () => undefined,
    onOptions: () => () => undefined,
    onChange: () => () => undefined,
    parts: () => [],
  };
  const disclosure = createDisclosure(ctx, {
    key: 'value',
    multiple: () => Boolean(modes.multiple),
    collapsible: () => Boolean(modes.collapsible),
  });
  return { disclosure, value: () => ctx.store.get().value };
}

describe('createDisclosure', () => {
  it('single mode opening one closes the other', () => {
    const onValueChange = rs.fn();
    const { disclosure, value } = setup(['a'], { onValueChange });
    expect(disclosure.toggle('b')).toBe(true);
    expect(value()).toEqual(['b']);
    expect(disclosure.isOpen('a')).toBe(false);
    expect(disclosure.isOpen('b')).toBe(true);
    expect(onValueChange).toHaveBeenCalledWith(
      ['b'],
      expect.objectContaining({ reason: 'trigger-press' }),
    );
  });

  it('non-collapsible single keeps the last open item open', () => {
    const onValueChange = rs.fn();
    const { disclosure, value } = setup(['a'], { onValueChange });
    expect(disclosure.toggle('a')).toBe(false);
    expect(disclosure.close('a')).toBe(false);
    expect(value()).toEqual(['a']);
    expect(onValueChange).not.toHaveBeenCalled();

    const collapsible = setup(['a'], {}, { collapsible: true });
    expect(collapsible.disclosure.toggle('a')).toBe(true);
    expect(collapsible.value()).toEqual([]);
  });

  it('multiple opens independently', () => {
    const { disclosure, value } = setup([], {}, { multiple: true });
    disclosure.toggle('a');
    disclosure.open('c');
    expect(value()).toEqual(['a', 'c']);
    // Multiple items always close, collapsible or not.
    expect(disclosure.toggle('a')).toBe(true);
    expect(value()).toEqual(['c']);
    expect(disclosure.close('c')).toBe(true);
    expect(value()).toEqual([]);
  });

  it('open/close are no-ops on items already in that state, with reason imperative', () => {
    const onValueChange = rs.fn();
    const { disclosure, value } = setup(['a'], { onValueChange }, { multiple: true });
    expect(disclosure.open('a')).toBe(true);
    expect(disclosure.close('b')).toBe(true);
    expect(onValueChange).not.toHaveBeenCalled();
    disclosure.open('b');
    expect(value()).toEqual(['a', 'b']);
    expect(onValueChange).toHaveBeenCalledWith(
      ['a', 'b'],
      expect.objectContaining({ reason: 'imperative' }),
    );
  });

  it('open and close take the reason of the user action; the default stays imperative (R203)', () => {
    const onValueChange = rs.fn();
    const { disclosure } = setup([], { onValueChange }, { multiple: true });
    const event = new KeyboardEvent('keydown', { key: 'ArrowRight' });
    disclosure.open('a', event, 'list-navigation');
    expect(onValueChange).toHaveBeenLastCalledWith(
      ['a'],
      expect.objectContaining({ reason: 'list-navigation', event }),
    );
    disclosure.close('a', event, 'list-navigation');
    expect(onValueChange).toHaveBeenLastCalledWith(
      [],
      expect.objectContaining({ reason: 'list-navigation', event }),
    );
    disclosure.open('b');
    expect(onValueChange).toHaveBeenLastCalledWith(
      ['b'],
      expect.objectContaining({ reason: 'imperative' }),
    );
    disclosure.close('b');
    expect(onValueChange).toHaveBeenLastCalledWith(
      [],
      expect.objectContaining({ reason: 'imperative' }),
    );
  });

  it('controlled', () => {
    const onValueChange = rs.fn();
    const { disclosure, value } = setup(['a'], { value: ['a'], onValueChange }, { multiple: true });
    expect(disclosure.toggle('b')).toBe(true);
    expect(onValueChange).toHaveBeenCalledWith(['a', 'b'], expect.anything());
    // The parent owns the value: the store keeps it until the parent passes a new one.
    expect(value()).toEqual(['a']);
    expect(disclosure.isOpen('b')).toBe(false);

    // A controlled key no item has is kept, and single mode replaces it.
    const single = setup(['zzz'], { value: ['zzz'], onValueChange });
    expect(single.disclosure.isOpen('zzz')).toBe(true);
    single.disclosure.toggle('a');
    expect(onValueChange).toHaveBeenLastCalledWith(['a'], expect.anything());
    expect(single.value()).toEqual(['zzz']);
  });

  it('cancel()', () => {
    const { disclosure, value } = setup(['a'], {
      onValueChange: (_value, details) => details.cancel(),
    });
    expect(disclosure.toggle('b')).toBe(false);
    expect(disclosure.open('b')).toBe(false);
    expect(value()).toEqual(['a']);
  });

  it('open takes several keys in one change, so controlled mode keeps them all', () => {
    const onValueChange = rs.fn();
    const { disclosure } = setup(['a'], { value: ['a'], onValueChange }, { multiple: true });
    expect(disclosure.open(['a', 'b', 'c'])).toBe(true);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith(['a', 'b', 'c'], expect.anything());

    const single = setup([]);
    single.disclosure.open(['a', 'b']);
    expect(single.value()).toEqual(['b']);
  });
});
