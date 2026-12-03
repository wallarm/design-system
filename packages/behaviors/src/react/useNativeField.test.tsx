// A plain `<input>` or `<textarea>` joins the watchers (and so the agent bridge) through
// `useNativeField`, with no change to its markup.
import { type ChangeEvent, useState } from 'react';
import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { createAgent } from '../agent/agent';
import type { Instance } from '../kernel/definePrimitive';
import { watchers } from '../kernel/watchers';
import { type NativeFieldApi, nativeField } from '../primitives/nativeField/nativeFieldPrimitive';
import { trustedEvent } from '../testing/input';
import { useNativeField } from './useNativeField';

type FieldInstance = Instance<unknown, unknown, NativeFieldApi>;

const saved = { ...watchers };
afterEach(() => {
  watchers.add = saved.add;
  watchers.change = saved.change;
});

function spyAdd() {
  const add = rs.fn((_instance: FieldInstance) => () => undefined);
  watchers.add = add as unknown as typeof watchers.add;
  return add;
}

function Plain() {
  return <input data-testid='f' ref={useNativeField()} />;
}

function Named() {
  return <input aria-label='Display name' ref={useNativeField()} />;
}

function Controlled() {
  const [value, setValue] = useState('');
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => setValue(event.target.value);
  return (
    <>
      <input data-testid='f' value={value} onChange={handleChange} ref={useNativeField()} />
      <output data-testid='state'>{value}</output>
    </>
  );
}

function typeInto(el: HTMLInputElement, value: string) {
  fireEvent(el, trustedEvent(new KeyboardEvent('keydown', { key: 'b', bubbles: true })));
  el.value = value;
  fireEvent(el, trustedEvent(new Event('input', { bubbles: true })));
}

describe('useNativeField', () => {
  it('typing reports a value change with its source', async () => {
    const change = rs.fn();
    watchers.change = change;
    render(<Plain />);
    // Input tracking installs a microtask after the instance is made.
    await act(async () => undefined);
    typeInto(screen.getByTestId('f') as HTMLInputElement, 'ab');
    expect(change).toHaveBeenCalledTimes(1);
    const [, key, value, details] = change.mock.calls[0] ?? [];
    expect([key, value]).toEqual(['value', 'ab']);
    expect(details).toMatchObject({ reason: 'input-change', source: 'keyboard' });
  });

  it("setValue reaches a controlled input's onChange", () => {
    const add = spyAdd();
    render(<Controlled />);
    const [instance] = add.mock.calls[0] ?? [];
    let result = false;
    act(() => {
      result = instance?.api.setValue('Acme') ?? false;
    });
    expect(result).toBe(true);
    expect(screen.getByTestId('state')).toHaveTextContent('Acme');
    expect(instance?.api.getValue()).toBe('Acme');
  });

  it('the part is registered while mounted', () => {
    const add = spyAdd();
    const { unmount } = render(<Plain />);
    const [instance] = add.mock.calls[0] ?? [];
    expect(instance?.parts.get('root:')?.el).toBe(screen.getByTestId('f'));
    unmount();
    expect(instance?.parts.size).toBe(0);
  });

  it('act setValue lists one change with key value', async () => {
    const agent = createAgent();
    render(<Named />);
    const outcome = await agent.act({
      steps: [{ ref: 'Display name', action: 'setValue', args: ['Ada'] }],
    });
    expect(outcome.steps[0]?.changes).toEqual([
      { component: 'native-field', label: 'Display name', key: 'value', value: 'Ada' },
    ]);
  });

  it('value is a state key, so a store write is a change', () => {
    expect(nativeField.config.controlled).toEqual(['value']);
    const change = rs.fn();
    watchers.change = change;
    const add = spyAdd();
    render(<Plain />);
    const [instance] = add.mock.calls[0] ?? [];
    typeInto(screen.getByTestId('f') as HTMLInputElement, 'x');
    expect(change.mock.calls.map(call => call[1])).toEqual(['value']);
    expect(instance?.store.get()).toEqual({ value: 'x' });
  });
});
