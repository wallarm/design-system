import { afterEach, expect, it } from '@rstest/core';

import { defined } from '../tests/dom';
import { hover } from './input';

afterEach(() => {
  document.body.replaceChildren();
});

it('hover leaves what the pointer was on, as a browser does', async () => {
  document.body.innerHTML = '<div id="bar"><span id="a"></span></div><div id="b"></div>';
  const seen: string[] = [];
  for (const id of ['bar', 'a', 'b']) {
    const el = defined(document.getElementById(id), id);
    for (const type of ['pointerleave', 'pointerenter', 'mouseleave', 'pointerout']) {
      el.addEventListener(type, event => {
        if (event.target === el) seen.push(`${type} ${id}`);
      });
    }
  }
  await hover(defined(document.getElementById('a'), 'a'));
  expect(seen).toEqual(['pointerenter bar', 'pointerenter a']);
  seen.length = 0;
  await hover(defined(document.getElementById('b'), 'b'));
  expect(seen).toEqual([
    'pointerout a',
    'pointerleave a',
    'pointerleave bar',
    'mouseleave a',
    'mouseleave bar',
    'pointerenter b',
  ]);
  seen.length = 0;
  // Hovering the body moves the pointer off everything in it.
  await hover(document.body);
  expect(seen).toEqual(['pointerout b', 'pointerleave b', 'mouseleave b']);
});
