// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// packages/core/test/list-touch-press-blur.test.ts (2b8c1074). Ours: the primitives come from
// our modules, and `rs` stands in for `vi`.
// Some touch browsers, like iOS in-app webviews, blur the field at the end of a
// tap on an item, before the tap's click.
import { afterEach, beforeEach, describe, expect, rs, test } from '@rstest/core';

import { autocomplete } from '../primitives/autocomplete/autocompletePrimitive';
import { combobox } from '../primitives/combobox/comboboxPrimitive';
import { mount } from '../testing/mount';
import { defined } from '../tests/dom';

const markup = `<root><input as="input" aria-label="Fruit"><content><list><item value="apple">Apple</item><item value="banana">Banana</item></list></content></root>`;

const mounts: { unmount: () => void }[] = [];
beforeEach(() => {
  // jsdom says the page has no focus while a field blurs to nothing.
  rs.spyOn(document, 'hasFocus').mockReturnValue(true);
});
afterEach(() => {
  rs.useRealTimers();
  rs.restoreAllMocks();
  mounts.splice(0).forEach(mounted => mounted.unmount());
  document.body.replaceChildren();
});

type Callbacks = {
  onOpenChange: (open: boolean, details: { reason: string }) => void;
  onValueChange: (value: unknown, details: { reason: string }) => void;
};

const cases = [
  {
    name: 'Autocomplete',
    open: (callbacks: Callbacks) => mount(autocomplete, callbacks, markup),
    chosen: 'Apple item-press',
  },
  {
    name: 'Combobox',
    open: (callbacks: Callbacks) => mount(combobox, callbacks, markup),
    chosen: 'apple item-press',
  },
];

function pointer(type: string, el: Element, pointerType: string) {
  el.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      pointerId: 1,
      pointerType,
      isPrimary: true,
    }),
  );
}

const wait = () => new Promise(resolve => setTimeout(resolve));

describe.each(cases)('$name', ({ open, chosen }) => {
  async function shown() {
    const reasons: string[] = [];
    const values: string[] = [];
    const view = open({
      onOpenChange: (_open, details) => reasons.push(details.reason),
      onValueChange: (value, details) => values.push(`${String(value)} ${details.reason}`),
    });
    mounts.push(view);
    const input = defined(view.part('input'), 'input');
    input.focus();
    await view.keys('ArrowDown');
    const apple = defined(view.part('item', 'apple'), 'apple');
    return { view, input, apple, reasons, values };
  }

  test('a tap on an item chooses it when the field loses focus before its click', async () => {
    const { input, apple, values } = await shown();
    pointer('pointerdown', apple, 'touch');
    input.blur();
    await wait();
    apple.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    expect(values).toEqual([chosen]);
  });

  test("a touch press that turns into a scroll closes the list once it's canceled, choosing nothing", async () => {
    const { view, input, apple, reasons, values } = await shown();
    pointer('pointerdown', apple, 'touch');
    input.blur();
    expect(view.state.open).toBe(true);
    pointer('pointercancel', apple, 'touch');
    await wait();
    expect(view.state.open).toBe(false);
    expect(reasons.at(-1)).toBe('focus-out');
    expect(values).toEqual([]);
  });

  test('focus that comes back to the field during a touch press keeps the list open', async () => {
    const { view, input, apple } = await shown();
    pointer('pointerdown', apple, 'touch');
    input.blur();
    input.focus();
    pointer('pointercancel', apple, 'touch');
    await wait();
    expect(view.state.open).toBe(true);
  });

  test('focus lost during a touch press that never ends closes the list a moment later', async () => {
    const { view, input, apple, reasons } = await shown();
    rs.useFakeTimers();
    pointer('pointerdown', apple, 'touch');
    input.blur();
    rs.advanceTimersByTime(500);
    expect(view.state.open).toBe(true);
    rs.advanceTimersByTime(1000);
    expect(view.state.open).toBe(false);
    expect(reasons.at(-1)).toBe('focus-out');
  });

  test('focus lost during a mouse press closes the list at once', async () => {
    const { view, input, apple, reasons } = await shown();
    pointer('pointerdown', apple, 'mouse');
    input.blur();
    expect(view.state.open).toBe(false);
    expect(reasons.at(-1)).toBe('focus-out');
  });

  test('focus lost with no press closes the list at once', async () => {
    const { view, input, reasons } = await shown();
    input.blur();
    expect(view.state.open).toBe(false);
    expect(reasons.at(-1)).toBe('focus-out');
  });
});
