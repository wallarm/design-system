import { describe, expect, it, rs } from '@rstest/core';
import { render, screen } from '@testing-library/react';

import { definePrimitive, slotProps } from '../kernel/definePrimitive';
import { accordion } from '../primitives/accordion/accordionPrimitive';
import { createParts, partScopeSlots } from './createParts';

// A trigger takes its `value` from the item it is in; outside one it throws (`required`).
const test = definePrimitive({
  name: 'test',
  state: () => ({}),
  api: () => ({}),
  slots: {
    root: {},
    item: { props: slotProps<{ value: string }>({ value: true }) },
    trigger: {
      props: slotProps<{ value?: string }>({
        value: { kind: 'string', from: 'item', required: true },
      }),
      attrs: (_state, view) => ({ 'data-value': view.props.value }),
    },
  },
});
const Test = createParts(test, { root: 'div', item: 'div', trigger: 'button' });

// A trigger reads the group's `id` through the item, which provides too.
const nested = definePrimitive({
  name: 'nested',
  state: () => ({}),
  api: () => ({}),
  slots: {
    root: {},
    group: { props: slotProps<{ id: string }>({ id: true }) },
    item: { props: slotProps<{ value: string }>({ value: true }) },
    trigger: {
      props: slotProps<{ groupId?: string; value?: string }>({
        groupId: { kind: 'string', from: 'group.id' },
        value: { kind: 'string', from: 'item' },
      }),
      attrs: (_state, view) => ({
        'data-group': view.props.groupId,
        'data-value': view.props.value,
      }),
    },
  },
});
const Nested = createParts(nested, { root: 'div', group: 'div', item: 'div', trigger: 'button' });

describe('slot prop inheritance', () => {
  it('a trigger inside an item takes its value', () => {
    render(
      <Test.Root>
        <Test.Item value='a'>
          <Test.Trigger data-testid='trigger'>a</Test.Trigger>
        </Test.Item>
      </Test.Root>,
    );
    expect(screen.getByTestId('trigger').getAttribute('data-value')).toBe('a');
  });

  it('an own prop wins over the inherited one', () => {
    render(
      <Test.Root>
        <Test.Item value='a'>
          <Test.Trigger value='b' data-testid='trigger'>
            b
          </Test.Trigger>
        </Test.Item>
      </Test.Root>,
    );
    expect(screen.getByTestId('trigger').getAttribute('data-value')).toBe('b');
  });

  it('a required inherited prop outside its slot throws in DEV', () => {
    const error = rs.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() =>
      render(
        <Test.Root>
          <Test.Trigger>x</Test.Trigger>
        </Test.Root>,
      ),
    ).toThrow('[behaviors] TestTrigger must be inside <TestItem>.');
    error.mockRestore();
  });

  it('inheritance reads the named slot through nested providers', () => {
    render(
      <Nested.Root>
        <Nested.Group id='g'>
          <Nested.Item value='a'>
            <Nested.Trigger data-testid='trigger'>a</Nested.Trigger>
          </Nested.Item>
        </Nested.Group>
      </Nested.Root>,
    );
    const trigger = screen.getByTestId('trigger');
    expect(trigger.getAttribute('data-group')).toBe('g');
    expect(trigger.getAttribute('data-value')).toBe('a');
  });

  it('no provider renders for a primitive without from', () => {
    expect(partScopeSlots(accordion)).toEqual([]);
    expect(partScopeSlots(test)).toEqual(['item']);
    expect(partScopeSlots(nested)).toEqual(['group', 'item']);
  });
});
