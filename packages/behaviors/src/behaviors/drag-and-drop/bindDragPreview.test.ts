// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// UI SDK's packages/core/test/rebuilt-blocks.test.ts, its `bindDragPreview` cases.
import { afterEach, describe, expect, test } from '@rstest/core';

import { ofType, query, queryAll } from '../../tests/dom';
import { bindDragPreview } from './bindDragPreview';

afterEach(() => {
  document.body.replaceChildren();
});

// An element at a fixed place, as jsdom has no layout.
function rectBox(
  left: number,
  top: number,
  width: number,
  height: number,
  parent: Element = document.body,
) {
  const el = document.createElement('div');
  el.getBoundingClientRect = () => new DOMRect(left, top, width, height);
  parent.append(el);
  return el;
}

describe('bindDragPreview', () => {
  test('copies the element without ids, hidden from screen readers and the pointer, and follows it', () => {
    const el = rectBox(10, 20, 100, 40);
    el.id = 'card';
    el.innerHTML = '<span id="title">Card</span>';
    el.tabIndex = 0;
    el.style.color = 'rgb(255, 0, 0)';
    const preview = bindDragPreview(el, { x: 15, y: 25 });
    const copy = preview.el;
    expect(copy.isConnected).toBe(true);
    expect(copy.textContent).toBe('Card');
    expect(copy.querySelector('[id]')).toBeNull();
    expect(copy.hasAttribute('id')).toBe(false);
    expect(copy.getAttribute('aria-hidden')).toBe('true');
    expect(copy.hasAttribute('data-drag-preview')).toBe(true);
    expect(copy.hasAttribute('tabindex')).toBe(false);
    expect(copy.inert).toBe(true);
    expect(copy.style).toMatchObject({
      position: 'fixed',
      left: '10px',
      top: '20px',
      width: '100px',
      height: '40px',
      pointerEvents: 'none',
      color: 'rgb(255, 0, 0)',
    });
    // The element stays where it was.
    expect(el.isConnected).toBe(true);

    preview.move(45, 35);
    expect(copy.style.translate).toBe('30px 10px');
    preview.remove();
    expect(copy.isConnected).toBe(false);
  });

  test('leaves a checked radio in the element checked, and shows it checked in the copy', () => {
    const el = rectBox(10, 20, 100, 40);
    el.innerHTML = '<input type="radio" name="default" value="a" checked> Card A';
    const other = rectBox(10, 60, 100, 40);
    other.innerHTML = '<input type="radio" name="default" value="b"> Card B';
    const radio = query(el, 'input', HTMLInputElement);
    const preview = bindDragPreview(el, { x: 15, y: 25 });
    expect(query(preview.el, 'input', HTMLInputElement).checked).toBe(true);
    expect(radio.checked).toBe(true);
    preview.remove();
    expect(radio.checked).toBe(true);
  });

  test('takes the copy out of named details groups, its own root and any inside, and keeps them open', () => {
    const el = document.createElement('details');
    el.setAttribute('name', 'faq');
    el.open = true;
    el.innerHTML =
      '<summary>Card A</summary><details name="more" open><summary>More</summary></details>';
    el.getBoundingClientRect = () => new DOMRect(10, 20, 100, 40);
    document.body.append(el);
    const preview = bindDragPreview(el, { x: 15, y: 25 });
    const copies = [
      ofType(preview.el, HTMLDetailsElement),
      ...queryAll(preview.el, 'details', HTMLDetailsElement),
    ];
    expect(copies.map(copy => [copy.getAttribute('name'), copy.open])).toEqual([
      [null, true],
      [null, true],
    ]);
    expect([el.open, query(el, 'details', HTMLDetailsElement).open]).toEqual([true, true]);
    preview.remove();
    el.remove();
  });

  test('takes a radio inside a label out of its group in the copy only', () => {
    const el = rectBox(10, 20, 100, 40);
    el.innerHTML = '<label><input type="radio" name="default" value="a" checked> Card A</label>';
    const preview = bindDragPreview(el, { x: 15, y: 25 });
    expect(query(preview.el, 'input', HTMLInputElement).hasAttribute('name')).toBe(false);
    expect(query(el, 'input', HTMLInputElement).getAttribute('name')).toBe('default');
    preview.remove();
  });

  test("keeps other names in the copy, like an icon's", () => {
    const el = rectBox(10, 20, 100, 40);
    el.innerHTML = '<ui-icon name="grip"></ui-icon><input name="title" value="Card A">';
    const preview = bindDragPreview(el, { x: 15, y: 25 });
    expect(query(preview.el, 'ui-icon', Element).getAttribute('name')).toBe('grip');
    expect(query(preview.el, 'input', HTMLInputElement).getAttribute('name')).toBe('title');
    preview.remove();
  });
});
