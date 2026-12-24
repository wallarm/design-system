// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// From packages/core/test/field-closed.test.ts (0129097e).
import { expect, test } from '@rstest/core';

import { ofType } from '../../tests/dom';
import { closeToFields, fieldOf } from './fieldRoot';

test("a field doesn't reach the controls inside an element closed to it, but those it lets through", () => {
  document.body.innerHTML = `<div data-slot="field" data-testid="field"><div id="popup"><input id="search" /><input id="moved" /></div></div>`;
  const field = document.querySelector(`[data-testid="field"]`);
  const popup = ofType(document.getElementById('popup'), HTMLElement, '#popup');
  const search = ofType(document.getElementById('search'), HTMLElement, '#search');
  const moved = ofType(document.getElementById('moved'), HTMLElement, '#moved');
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
