// A plain `<input>` or `<textarea>` joins the watchers (and so the agent bridge) through
// `useNativeField`, with no change to its markup.
import { type ChangeEvent, useEffect, useState } from 'react';

import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { createAgent } from '../agent/agent';
import { observe } from '../agent/observe';
import { isRecord } from '../kernel/narrow';
import { type WatchedInstance, watchers } from '../kernel/watchers';
import { type NativeFieldApi, nativeField } from '../primitives/nativeField/nativeFieldPrimitive';
import { trustedEvent } from '../testing/input';
import { byTestId, ofType } from '../tests/dom';
import { useNativeField } from './useNativeField';

const isFieldApi = (api: unknown): api is NativeFieldApi =>
  isRecord(api) &&
  ['bind', 'getValue', 'setValue', 'clear'].every(key => typeof api[key] === 'function');

const saved = { ...watchers };
afterEach(() => {
  watchers.add = saved.add;
  watchers.change = saved.change;
});

function spyAdd() {
  const add = rs.fn((_instance: WatchedInstance) => () => undefined);
  watchers.add = add;
  return add;
}

// The first instance `add` saw, with its api checked to be a native field's.
function fieldOf(add: ReturnType<typeof spyAdd>) {
  const instance = add.mock.calls[0]?.[0];
  if (!instance) return;
  const { api, parts, store } = instance;
  if (!isFieldApi(api)) throw new Error('Expected a native field api');
  return { api, parts, store };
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

function Email() {
  return <input type='email' data-testid='f' ref={useNativeField()} />;
}

function Short() {
  return <input maxLength={2} data-testid='f' ref={useNativeField()} />;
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
  useEffect(() => {
    prefill = setValue;
  }, []);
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
    typeInto(byTestId('f', HTMLInputElement), 'ab');
    expect(change).toHaveBeenCalledTimes(1);
    const [, key, value, details] = change.mock.calls[0] ?? [];
    expect([key, value]).toEqual(['value', 'ab']);
    expect(details).toMatchObject({ reason: 'input-change', source: 'keyboard' });
  });

  it("setValue reaches a controlled input's onChange", () => {
    const add = spyAdd();
    render(<Controlled />);
    const instance = fieldOf(add);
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
    const instance = fieldOf(add);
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
    const instance = fieldOf(add);
    typeInto(byTestId('f', HTMLInputElement), 'x');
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
    const field = byTestId('f', HTMLInputElement);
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
    typeInto(byTestId('f', HTMLInputElement), '');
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
    expect(byTestId('f', HTMLInputElement).value).toBe('');
    expect(heard).toEqual([['value', '', 'john']]);
  });

  it('setValue to the value the element already shows changes nothing', async () => {
    const change = rs.fn();
    watchers.change = change;
    const add = spyAdd();
    render(<Prefilled />);
    act(() => prefill('john'));
    const instance = fieldOf(add);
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
    const instance = fieldOf(add);
    let result: boolean | undefined;
    expect(() => {
      result = instance?.api.setValue('a.txt');
    }).not.toThrow();
    expect(result).toBe(false);
    expect(instance?.store.get()).toEqual({ value: '' });
    expect(instance?.api.setValue('')).toBe(true);
    expect(change).not.toHaveBeenCalled();
  });

  it('clear empties the field as typing would', () => {
    const add = spyAdd();
    render(<Controlled />);
    const instance = fieldOf(add);
    act(() => {
      instance?.api.setValue('Acme');
    });
    let result: boolean | undefined;
    act(() => {
      result = instance?.api.clear();
    });
    expect(result).toBe(true);
    expect(screen.getByTestId('state')).toHaveTextContent('');
    expect(screen.getByTestId('f')).toHaveValue('');
  });
});

// jsdom has no `execCommand`. This one edits the focused field's selection, as a browser does.
describe('useNativeField, undoable writes', () => {
  const execCommand = rs.fn((command: string, _ui?: boolean, text = '') => {
    const el = ofType(document.activeElement, HTMLInputElement, 'the focused field');
    el.setRangeText(command === 'delete' ? '' : text, el.selectionStart ?? 0, el.selectionEnd ?? 0);
    // A browser marks the event of an `execCommand` edit as trusted.
    el.dispatchEvent(trustedEvent(new InputEvent('input', { bubbles: true, composed: true })));
    return true;
  });
  beforeEach(() => {
    execCommand.mockClear();
    Object.assign(document, { execCommand });
  });
  afterEach(() => {
    Reflect.deleteProperty(document, 'execCommand');
  });

  it('setValue on the focused field goes through execCommand, so Cmd+Z undoes it', () => {
    const change = rs.fn();
    watchers.change = change;
    const add = spyAdd();
    render(<Controlled />);
    const field = byTestId('f', HTMLInputElement);
    const instance = fieldOf(add);
    act(() => field.focus());
    act(() => {
      instance?.api.setValue('Acme');
    });
    expect(execCommand).toHaveBeenLastCalledWith('insertText', false, 'Acme');
    expect(screen.getByTestId('state')).toHaveTextContent('Acme');
    // Code wrote it, though the browser's event is trusted.
    expect(change.mock.calls.map(call => call[3].source)).toEqual(['programmatic']);
    act(() => {
      instance?.api.clear();
    });
    expect(execCommand).toHaveBeenLastCalledWith('delete', false);
    expect(field).toHaveValue('');
  });

  it('setValue on another field leaves activeElement alone', () => {
    const add = spyAdd();
    render(
      <>
        <Plain />
        <button type='button' aria-label='Elsewhere' data-testid='b' />
      </>,
    );
    const instance = fieldOf(add);
    const button = screen.getByTestId('b');
    act(() => button.focus());
    act(() => {
      instance?.api.setValue('Acme');
    });
    expect(document.activeElement).toBe(button);
    expect(execCommand).not.toHaveBeenCalled();
    expect(screen.getByTestId('f')).toHaveValue('Acme');
  });

  it('setValue on a focused email field takes the value', () => {
    const add = spyAdd();
    render(<Email />);
    const field = screen.getByTestId('f');
    const instance = fieldOf(add);
    act(() => field.focus());
    expect(instance?.api.setValue('a@b.co')).toBe(true);
    expect(field).toHaveValue('a@b.co');
  });

  it('setValue past the maxlength is written whole, not cut as typing is', () => {
    const add = spyAdd();
    render(<Short />);
    const instance = fieldOf(add);
    act(() => screen.getByTestId('f').focus());
    expect(instance?.api.setValue('Acme')).toBe(true);
    expect(execCommand).not.toHaveBeenCalled();
  });
});
