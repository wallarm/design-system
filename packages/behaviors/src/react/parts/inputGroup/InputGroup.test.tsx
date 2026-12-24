// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// packages/core/test/input.test.ts (the group cases) and packages/react/test/input-clear-initial.test.tsx.
// Ours: through the React parts in jsdom instead of fake elements; `clearOnEscape` and a kept
// Clear part.
import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';

import { InputRoot as Input } from '../input/Input';
import { InputClear, InputGroup } from './InputGroup';

const settle = () => act(() => new Promise(resolve => setTimeout(resolve)));
// The prototype's setter and an `input` event, as typing changes the value.
function type(el: HTMLInputElement | HTMLTextAreaElement, value: string) {
  act(() => {
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')?.set?.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

afterEach(() => {
  cleanup();
  rs.restoreAllMocks();
});

describe('input group', () => {
  it.each([
    ['defaultValue', { defaultValue: 'example.com' }],
    ['value', { value: 'example.com', onValueChange: () => undefined }],
  ] as const)(
    'the clear button shows from the first render when %s starts with text',
    (_, props) => {
      render(
        <InputGroup>
          <Input aria-label='Website' {...props} />
          <InputClear aria-label='Clear website' />
        </InputGroup>,
      );
      expect(screen.getByRole('button', { name: 'Clear website' })).toBeInTheDocument();
    },
  );

  it('marks the field state, and the clear button hides while empty, disabled or read-only', async () => {
    const { rerender } = render(
      <InputGroup data-testid='group'>
        <Input aria-label='Website' defaultValue='a' />
        <InputClear aria-label='Clear' />
      </InputGroup>,
    );
    const group = screen.getByTestId('group');
    expect(group).toHaveAttribute('data-slot', 'input-group');
    expect(group).toHaveAttribute('data-filled', '');
    rerender(
      <InputGroup data-testid='group'>
        <Input aria-label='Website' defaultValue='a' disabled />
        <InputClear aria-label='Clear' />
      </InputGroup>,
    );
    await settle();
    expect(group).toHaveAttribute('data-disabled', '');
    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull();
    rerender(
      <InputGroup data-testid='group'>
        <Input aria-label='Website' defaultValue='a' readOnly />
        <InputClear aria-label='Clear' />
      </InputGroup>,
    );
    await settle();
    expect(group).toHaveAttribute('data-readonly', '');
    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull();
  });

  it('a press on the clear button empties the field with clear-press and focuses it', () => {
    const reasons: string[] = [];
    render(
      <InputGroup>
        <Input
          aria-label='Search'
          defaultValue='ada'
          onValueChange={(_, details) => reasons.push(details.reason)}
        />
        <InputClear aria-label='Clear' />
      </InputGroup>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.getByRole('textbox')).toHaveValue('');
    expect(screen.getByRole('textbox')).toHaveFocus();
    expect(reasons).toEqual(['clear-press']);
    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull();
  });

  it('a press on the group’s own text focuses the field, not one on a button', () => {
    render(
      <InputGroup>
        <span>https://</span>
        <Input aria-label='Site' />
        <button type='button'>Go</button>
      </InputGroup>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Go' }));
    expect(screen.getByRole('textbox')).not.toHaveFocus();
    fireEvent.click(screen.getByText('https://'));
    expect(screen.getByRole('textbox')).toHaveFocus();
  });

  it('Escape empties a filled field with a Clear part, unless clearOnEscape is off', () => {
    const outer = rs.fn();
    render(
      <div onKeyDown={event => outer(event.nativeEvent.defaultPrevented)}>
        <InputGroup>
          <Input aria-label='Search' defaultValue='ada' />
          <InputClear aria-label='Clear' />
        </InputGroup>
      </div>,
    );
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Escape' });
    expect(screen.getByRole('textbox')).toHaveValue('');
    expect(outer).toHaveBeenLastCalledWith(true);
    cleanup();
    render(
      <div onKeyDown={event => outer(event.nativeEvent.defaultPrevented)}>
        <InputGroup clearOnEscape={false}>
          <Input aria-label='Search' defaultValue='ada' />
          <InputClear aria-label='Clear' />
        </InputGroup>
      </div>,
    );
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Escape' });
    expect(screen.getByRole('textbox')).toHaveValue('ada');
    expect(outer).toHaveBeenLastCalledWith(false);
  });

  it('keepMounted="inert" keeps the empty field’s clear button in place, hidden', () => {
    render(
      <InputGroup>
        <Input aria-label='Search' />
        <InputClear aria-label='Clear' keepMounted='inert' data-testid='clear' />
      </InputGroup>,
    );
    const clear = screen.getByTestId('clear');
    expect(clear).toHaveAttribute('aria-hidden', 'true');
    expect(clear).toHaveAttribute('data-hidden', '');
    type(screen.getByRole('textbox'), 'a');
    expect(clear).not.toHaveAttribute('data-hidden');
  });
});
