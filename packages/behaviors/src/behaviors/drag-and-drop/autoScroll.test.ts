// UI SDK has no unit test for `createAutoScroll`: this pins what its file promises.
import { afterEach, expect, rs, test } from '@rstest/core';

import { createAutoScroll } from './autoScroll';

afterEach(() => {
  document.body.innerHTML = '';
});

const frame = () => new Promise(resolve => requestAnimationFrame(resolve));

test('a pointer held near an edge scrolls the list under it until the drag ends', async () => {
  const list = document.createElement('div');
  list.style.overflowY = 'auto';
  list.getBoundingClientRect = () => new DOMRect(0, 0, 100, 300);
  Object.defineProperties(list, { clientHeight: { value: 300 }, scrollHeight: { value: 900 } });
  document.body.append(list);
  document.elementsFromPoint = () => [list];
  const onScroll = rs.fn();
  const scroll = createAutoScroll({ onScroll });

  // In the middle: nothing to scroll.
  scroll.update(50, 150);
  await frame();
  expect(list.scrollTop).toBe(0);

  scroll.update(50, 300);
  await frame();
  await frame();
  expect(list.scrollTop).toBe(36);
  expect(onScroll).toHaveBeenCalledTimes(2);

  scroll.stop();
  await frame();
  expect(list.scrollTop).toBe(36);
});
