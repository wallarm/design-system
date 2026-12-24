// Ported from UI SDK (vercel-labs/ui, c6507be6), Apache-2.0; modified.
import { expect, test } from '@rstest/core';

import { findControl } from './formControl';

const root = (html: string) => {
  const el = document.createElement('div');
  el.innerHTML = html;
  return el;
};

test.each(['input', 'select', 'textarea'])(
  "a hidden %s that only submits the value isn't the control a label names",
  tag => {
    const el = root(
      `<${tag} aria-hidden="true" tabindex="-1">${tag === 'input' ? '' : `</${tag}>`}<button data-slot="combobox-trigger"></button>`,
    );
    expect(findControl(el)).toBe(el.querySelector('button'));
  },
);

test('a visible textarea is still the control', () => {
  const el = root('<textarea></textarea>');
  expect(findControl(el)).toBe(el.querySelector('textarea'));
});
