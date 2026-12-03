// A plain `<input>` or `<textarea>` joins the watchers (and so the agent bridge) through
// `useNativeField`, with no change to its markup.
import { type ChangeEvent, useState } from 'react';
import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { createAgent } from '../agent/agent';
import { observe } from '../agent/observe';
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

function Photo() {
  return <input type='file' aria-label='Photo' data-testid='f' ref={useNativeField()} />;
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

// A controlled input the app fills from code, like an async prefill: no `input` event fires.
let prefill: (value: string) => void = () => undefined;
function Prefilled() {
  const [value, setValue] = useState('');
  prefill = setValue;
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => setValue(event.target.value);
  return (
    <input
      aria-label='Name'
      data-testid='f'
      value={value}
      onChange={handleChange}
      ref={useNativeField()}
    />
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

  it('a person who clears a value the app set from code is heard, with that value as previous', async () => {
    const heard: unknown[][] = [];
    watchers.change = (_id, key, value, _details, previous) => {
      heard.push([key, value, previous]);
    };
    render(<Prefilled />);
    await act(async () => undefined);
    act(() => prefill('john'));
    const field = screen.getByTestId('f') as HTMLInputElement;
    // A person's edit: `beforeinput`, then the value, then `input`.
    fireEvent(
      field,
      trustedEvent(new InputEvent('beforeinput', { bubbles: true, cancelable: true })),
    );
    typeInto(field, '');
    expect(heard).toEqual([['value', '', 'john']]);
  });

  it('an edit with no beforeinput, like an autofill, is still heard over a value set from code', async () => {
    const change = rs.fn();
    watchers.change = change;
    render(<Prefilled />);
    await act(async () => undefined);
    act(() => prefill('john'));
    typeInto(screen.getByTestId('f') as HTMLInputElement, '');
    expect(change.mock.calls.map(call => call[2])).toEqual(['']);
  });

  it("an agent's setValue back to the value the store last saw is still written and heard", async () => {
    const heard: unknown[][] = [];
    const stop = observe(change => heard.push([change.key, change.value, change.previous]), {
      live: true,
    });
    render(<Prefilled />);
    await act(async () => undefined);
    act(() => prefill('john'));
    const outcome = await createAgent().act({
      steps: [{ ref: 'Name', action: 'setValue', args: [''] }],
    });
    stop();
    expect(outcome.ok, outcome.error?.message).toBe(true);
    expect((screen.getByTestId('f') as HTMLInputElement).value).toBe('');
    expect(heard).toEqual([['value', '', 'john']]);
  });

  it('setValue to the value the element already shows changes nothing', async () => {
    const change = rs.fn();
    watchers.change = change;
    const add = spyAdd();
    render(<Prefilled />);
    act(() => prefill('john'));
    const [instance] = add.mock.calls[0] ?? [];
    let result = false;
    act(() => {
      result = instance?.api.setValue('john') ?? false;
    });
    expect(result).toBe(true);
    expect(change).not.toHaveBeenCalled();
  });

  // Ours: 1b357fa7 on the api; a file input takes only an empty value from code.
  it('setValue refuses text on a file input', () => {
    const change = rs.fn();
    watchers.change = change;
    const add = spyAdd();
    render(<Photo />);
    const [instance] = add.mock.calls[0] ?? [];
    let result: boolean | undefined;
    expect(() => {
      result = instance?.api.setValue('a.txt');
    }).not.toThrow();
    expect(result).toBe(false);
    expect(instance?.store.get()).toEqual({ value: '' });
    expect(instance?.api.setValue('')).toBe(true);
    expect(change).not.toHaveBeenCalled();
  });

  // UI SDK 1b357fa7 (core agent.test.ts), on our React hook. Ours: the bridge turns the step down
  // before the primitive with its own message, so that is what the error says.
  it('a file input takes no text, so a set fails and its value stays as it was', async () => {
    const agent = createAgent();
    const change = rs.fn();
    watchers.change = change;
    render(<Photo />);
    const outcome = await agent.act({
      steps: [{ ref: 'Photo', action: 'setValue', args: ['photo.png'] }],
    });
    expect(outcome).toMatchObject({
      ok: false,
      error: {
        step: 0,
        message: expect.stringContaining("takes files, and a step's text isn't one"),
      },
    });
    const photo = agent.snapshot().find(each => each.label === 'Photo');
    expect(outcome.values[`${photo?.ref} Photo`]).toBe('');
    expect(photo?.value).toBe('');
    expect((screen.getByTestId('f') as HTMLInputElement).value).toBe('');
    expect(change).not.toHaveBeenCalled();
  });
});
