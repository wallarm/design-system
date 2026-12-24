import { useState } from 'react';

import { describe, expect, it, rs } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';

import { ofType } from '../tests/dom';
import { dispatchChange, writeValue } from './writeValue';

function Field() {
  const [v, setV] = useState('');
  return (
    <>
      <input data-testid='f' value={v} onChange={e => setV(e.target.value)} />
      <output data-testid='state'>{v}</output>
    </>
  );
}

function Area() {
  const [v, setV] = useState('');
  return (
    <>
      <textarea data-testid='f' value={v} onChange={e => setV(e.target.value)} />
      <output data-testid='state'>{v}</output>
    </>
  );
}

describe('writeValue', () => {
  it('a user write reaches a controlled React input’s onChange', () => {
    render(<Field />);
    const el = ofType(screen.getByTestId('f'), HTMLInputElement);
    act(() => writeValue(el, 'abc', { asUser: true }));
    expect(el.value).toBe('abc');
    expect(screen.getByTestId('state').textContent).toBe('abc');
  });

  it('the same for a textarea', () => {
    render(<Area />);
    const el = ofType(screen.getByTestId('f'), HTMLTextAreaElement);
    act(() => writeValue(el, 'abc', { asUser: true }));
    expect(el.value).toBe('abc');
    expect(screen.getByTestId('state').textContent).toBe('abc');
  });

  it('a plain write fires no event', () => {
    const el = document.createElement('input');
    const onInput = rs.fn();
    el.addEventListener('input', onInput);
    writeValue(el, 'abc');
    expect(el.value).toBe('abc');
    expect(onInput).not.toHaveBeenCalled();
  });

  it('a plain write goes past React’s tracker, so the next input event still reaches onChange', () => {
    render(<Field />);
    const el = ofType(screen.getByTestId('f'), HTMLInputElement);
    writeValue(el, 'abc');
    act(() => {
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(screen.getByTestId('state').textContent).toBe('abc');
  });
});

describe('dispatchChange', () => {
  it('fires input then change a microtask later, and nothing for a removed element', async () => {
    const el = document.createElement('input');
    const gone = document.createElement('input');
    document.body.append(el, gone);
    const seen: string[] = [];
    for (const target of [el, gone]) {
      target.addEventListener('input', e =>
        seen.push(`${target === el ? 'el' : 'gone'}:${e.type}`),
      );
      target.addEventListener('change', e =>
        seen.push(`${target === el ? 'el' : 'gone'}:${e.type}`),
      );
    }
    dispatchChange(el);
    dispatchChange(gone);
    dispatchChange(undefined);
    gone.remove();
    expect(seen).toEqual([]);
    await Promise.resolve();
    expect(seen).toEqual(['el:input', 'el:change']);
    dispatchChange(el, ['change']);
    await Promise.resolve();
    expect(seen).toEqual(['el:input', 'el:change', 'el:change']);
    el.remove();
  });
});
