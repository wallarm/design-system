// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
import { afterEach, expect, test } from '@rstest/core';
import { bindIndicator } from './indicator';

const wait = () => new Promise(resolve => setTimeout(resolve));

afterEach(() => {
  document.documentElement.removeAttribute('dir');
  document.body.replaceChildren();
});

test("an indicator binds to a list still in a template, and follows a new dir once it's in the page", async () => {
  const template = document.createElement('template');
  template.innerHTML = `<div role="tablist"><button data-item>A</button></div>`;
  const list = template.content.firstElementChild as HTMLElement;
  const active = list.querySelector('button');
  let writes = 0;
  const stop = bindIndicator({
    list: () => list,
    active: () => active,
    itemSelector: '[data-item]',
    subscribe: () => () => undefined,
    write: () => {
      writes++;
    },
    followHover: () => false,
  });
  document.body.append(list);
  await wait();
  const before = writes;
  document.documentElement.dir = 'rtl';
  await wait();
  expect(writes).toBeGreaterThan(before);
  stop();
});

// Ours.
test('follows the hovered item back to the active one, and passes over disabled items', async () => {
  const list = document.createElement('div');
  list.innerHTML =
    '<button data-item>A</button><button data-item>B</button><button data-item disabled>C</button>';
  document.body.append(list);
  const items = [...list.querySelectorAll('button')];
  items.forEach((item, at) => {
    Object.defineProperty(item, 'offsetParent', { value: list });
    Object.defineProperty(item, 'offsetLeft', { value: at * 50 });
  });
  const lefts: (number | undefined)[] = [];
  const stop = bindIndicator({
    list: () => list,
    active: () => items[0],
    itemSelector: '[data-item]',
    subscribe: () => () => undefined,
    write: box => lefts.push(box?.left),
    followHover: () => true,
  });
  await wait();
  const over = (at: number) =>
    items[at]?.dispatchEvent(
      new PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse' }),
    );
  over(1);
  over(2);
  list.dispatchEvent(new PointerEvent('pointerleave'));
  stop();
  over(1);
  expect(lefts).toEqual([0, 50, 0]);
});

test('stopped before its first measure, it watches nothing', async () => {
  const list = document.createElement('div');
  document.body.append(list);
  let writes = 0;
  const stop = bindIndicator({
    list: () => list,
    active: () => list,
    itemSelector: '[data-item]',
    subscribe: () => () => undefined,
    write: () => {
      writes++;
    },
    followHover: () => true,
  });
  stop();
  await wait();
  expect(writes).toBe(0);
});
