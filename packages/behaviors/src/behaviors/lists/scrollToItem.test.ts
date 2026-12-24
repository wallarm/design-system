import { afterEach, expect, test } from '@rstest/core';

import { defined } from '../../tests/dom';
import { scrollToItem } from './scrollToItem';

afterEach(() => {
  document.body.innerHTML = '';
});

// A 102px list of 20px options that scrolls, as jsdom has no layout; `scale` shrinks every box
// the way a transform around the list does, and leaves the scroll position alone.
function list(scale = 1) {
  const root = document.createElement('div');
  root.style.overflowY = 'auto';
  let top = 0;
  Object.defineProperties(root, {
    clientHeight: { get: () => 100 },
    offsetHeight: { get: () => 102 },
    scrollHeight: { get: () => 400 },
    scrollTop: {
      get: () => top,
      set: (value: number) => {
        top = value;
      },
    },
  });
  root.getBoundingClientRect = () => new DOMRect(0, 0, 95 * scale, 102 * scale);
  const options = Array.from({ length: 20 }, (_, index) => {
    const option = root.appendChild(document.createElement('div'));
    option.getBoundingClientRect = () =>
      new DOMRect(0, (1 + index * 20 - top) * scale, 95 * scale, 19 * scale);
    return option;
  });
  document.body.append(root);
  return { root, options };
}

test('scrolls the nearest list so an option below it shows', () => {
  const { root, options } = list();
  scrollToItem(defined(options[15], 'option 15'), root);
  expect(root.scrollTop).toBe(218);
});

// After UI SDK cb87d505 (test/list-reveal.test.ts).
test('reveals an option inside a scaled ancestor, like a popup that scales in', () => {
  // At scale 0.95 every box shrinks, and the scroll position doesn't.
  const { root, options } = list(0.95);
  scrollToItem(defined(options[15], 'option 15'), root);
  expect(root.scrollTop).toBeCloseTo(218);
});
