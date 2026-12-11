// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// From packages/core/test/field-closed.test.ts (0129097e).
import { expect, test } from '@rstest/core';
import { closeToFields, fieldOf } from './fieldRoot';

test("a field doesn't reach the controls inside an element closed to it, but those it lets through", () => {
  document.body.innerHTML = `<div data-slot="field"><div id="popup"><input id="search" /><input id="moved" /></div></div>`;
  const field = document.querySelector('[data-slot="field"]');
  const popup = document.getElementById('popup') as HTMLElement;
  const search = document.getElementById('search') as HTMLElement;
  const moved = document.getElementById('moved') as HTMLElement;
  const release = closeToFields(popup, control => control === moved);
  const releaseAgain = closeToFields(popup);
  expect(fieldOf(search)).toBe(null);
  expect(fieldOf(moved)).toBe(field);
  release();
  expect(fieldOf(moved)).toBe(null);
  releaseAgain();
  expect(fieldOf(search)).toBe(field);
  document.body.replaceChildren();
});
