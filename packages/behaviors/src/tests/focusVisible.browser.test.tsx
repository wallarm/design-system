// data-focus-visible mirrors the browser's :focus-visible, which only a real browser decides by
// input modality: jsdom 31 matches it on every focus, a click too. A real click and a real Tab here.

import { page } from '@rstest/browser';
import { afterEach, describe, expect, it } from '@rstest/core';
import { cleanup, render } from '@testing-library/react';

import * as Checkbox from '../react/parts/checkbox/Checkbox';
import * as Switch from '../react/parts/switch/Switch';

afterEach(cleanup);

describe('keyboard focus in a browser', () => {
  it.each([
    [
      'checkbox',
      <Checkbox.Root key='checkbox' data-testid='part'>
        <Checkbox.Control />
        <Checkbox.Label>Accept</Checkbox.Label>
        <Checkbox.Input />
      </Checkbox.Root>,
    ],
    [
      'switch',
      <Switch.Root key='switch' data-testid='part'>
        <Switch.Control>
          <Switch.Thumb />
        </Switch.Control>
        <Switch.Label>Accept</Switch.Label>
        <Switch.Input />
      </Switch.Root>,
    ],
  ])('a %s shows no ring after a click and shows one after Tab', async (_name, tree) => {
    const { getByTestId } = render(
      <>
        <button type='button'>Before</button>
        {tree}
      </>,
    );
    const control = getByTestId('part--control');
    await page.getByText('Accept').click();
    expect(document.activeElement).toBe(getByTestId('part--input'));
    expect(control.hasAttribute('data-focus-visible')).toBe(false);
    const before = page.getByRole('button', { name: 'Before' });
    await before.focus();
    await before.press('Tab');
    expect(document.activeElement).toBe(getByTestId('part--input'));
    expect(control.hasAttribute('data-focus-visible')).toBe(true);
  });
});
