// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// `packages/core/test/dialog-escape-outside.test.ts` (139307b4, 26349672) on our `mount`, plus ours:
// `escapeWithFocusOutside` (the DS twins' Ark parity) and an inner handler that takes Escape first.
import { afterEach, expect, it, rs } from '@rstest/core';

import { createShortcuts } from '../../behaviors/focus-and-keys/shortcuts';
import { mount } from '../../testing/mount';
import { defined, query } from '../../tests/dom';
import { dialog } from './dialogPrimitive';

const unmounts: (() => void)[] = [];
afterEach(() => {
  for (const unmount of unmounts.splice(0)) unmount();
  document.body.replaceChildren();
});

function open(options: { modal: boolean; escapeWithFocusOutside?: boolean }) {
  const root = mount(
    dialog,
    { defaultOpen: true, ...options },
    '<root><trigger>Open</trigger><positioner><content><button>Inside</button><input /></content></positioner></root>',
  );
  unmounts.push(root.unmount);
  const outside = document.createElement('button');
  document.body.append(outside);
  return { root, outside };
}

function escapeOn(target: HTMLElement) {
  const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return event;
}

const insideOf = (root: ReturnType<typeof open>['root']) =>
  query(defined(root.part('content'), 'content'), 'button', HTMLButtonElement);

it("Escape with focus outside a non-modal dialog stays the page's", () => {
  const { root, outside } = open({ modal: false });
  outside.focus();
  expect(escapeOn(outside).defaultPrevented).toBe(false);
  expect(root.state.open).toBe(true);
});

it('a page Escape shortcut runs while focus is outside a non-modal dialog', () => {
  const shortcuts = createShortcuts();
  const shortcut = rs.fn();
  const off = shortcuts.register('escape', shortcut);
  const { root, outside } = open({ modal: false });
  outside.focus();
  escapeOn(outside);
  expect(shortcut).toHaveBeenCalledTimes(1);
  expect(root.state.open).toBe(true);
  off();
});

it('Escape inside a non-modal dialog closes it and is handled', () => {
  const { root } = open({ modal: false });
  const inside = insideOf(root);
  inside.focus();
  expect(escapeOn(inside).defaultPrevented).toBe(true);
  expect(root.state.open).toBe(false);
});

it('Escape outside a modal dialog still closes it', () => {
  const { root } = open({ modal: true });
  expect(escapeOn(document.body).defaultPrevented).toBe(true);
  expect(root.state.open).toBe(false);
});

it('Escape inside a non-modal dialog closes it while a later one is open', () => {
  const { root: first } = open({ modal: false });
  const { root: second } = open({ modal: false });
  const inside = insideOf(first);
  inside.focus();
  expect(escapeOn(inside).defaultPrevented).toBe(true);
  expect(first.state.open).toBe(false);
  expect(second.state.open).toBe(true);
});

// Ours: the DS twins keep Ark's rule, the top layer takes Escape whatever has focus.
it('escapeWithFocusOutside: Escape with focus outside closes a non-modal dialog', () => {
  const { root, outside } = open({ modal: false, escapeWithFocusOutside: true });
  outside.focus();
  expect(escapeOn(outside).defaultPrevented).toBe(true);
  expect(root.state.open).toBe(false);
});

// Ours (K8): a field inside that takes Escape, like an inline editor cancelling, keeps it open.
it('an inner handler that prevents Escape keeps the dialog open; the next Escape closes it', () => {
  const { root } = open({ modal: true });
  const field = query(defined(root.part('content'), 'content'), 'input', HTMLInputElement);
  let editing = true;
  field.addEventListener('keydown', event => {
    if (event.key === 'Escape' && editing) {
      editing = false;
      event.preventDefault();
    }
  });
  field.focus();
  escapeOn(field);
  expect(root.state.open).toBe(true);
  expect(escapeOn(field).defaultPrevented).toBe(true);
  expect(root.state.open).toBe(false);
});
