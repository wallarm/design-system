// Ported from UI SDK (vercel-labs/ui, c6507be6), Apache-2.0; modified.
// tests/specs/input-group-state.spec.ts and its fixture, in a real browser: only real keystrokes
// run microtasks between the input's own listener and React's root, where a render can put the
// controlled input's old value back. jsdom and user-event dispatch from script and can't show it.

import { type InputEvent, useState } from 'react';

import { page } from '@rstest/browser';
import { afterEach, describe, expect, it } from '@rstest/core';
import { cleanup, render } from '@testing-library/react';

import { ofType } from '../../../tests/dom';
import { InputRoot as Input } from '../input/Input';
import { InputGroup } from './InputGroup';

// `stop` stops each keystroke at the input, as an app might.
const stopInput = (event: InputEvent) => event.stopPropagation();
function Fixture({ stop }: { stop: boolean }) {
  const [value, setValue] = useState('');
  return (
    <InputGroup>
      {state => (
        <Input
          aria-label='Name'
          data-testid='name'
          value={value}
          onValueChange={setValue}
          onInput={stop ? stopInput : undefined}
          className={state.filled ? 'filled' : 'empty'}
        />
      )}
    </InputGroup>
  );
}

const settle = () => new Promise(resolve => setTimeout(resolve, 50));

afterEach(cleanup);

describe('input group state in a browser', () => {
  it.each([false, true])(
    "a controlled input whose props read the group's state can be emptied (stopped: %s)",
    async stop => {
      const { getByTestId } = render(<Fixture stop={stop} />);
      const el = ofType(getByTestId('name'), HTMLInputElement);
      const input = page.getByTestId('name');
      await input.pressSequentially('ab');
      await settle();
      expect(el.value).toBe('ab');
      expect(el.className).toBe('filled');
      await input.press('Backspace');
      await input.press('Backspace');
      await settle();
      expect(el.value).toBe('');
      expect(el.className).toBe('empty');
    },
  );
});
