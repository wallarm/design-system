// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { describe, expect, it, rs } from '@rstest/core';

import { type MenuInternals, menu } from '../primitives/menu/menuPrimitive';
import { trustedEvent } from '../testing/input';
import { defined } from '../tests/dom';
import { createChange } from './createChange';
import { definePrimitive } from './definePrimitive';
import { changeSource, currentCause, PROGRAMMATIC_REASONS, withCause, withSource } from './source';
import type { ChangeDetails, ChangeSource } from './types';

// Trusted events with the fields `changeSource` reads, set on a plain `Event`.
const event = (type: string, { isTrusted, ...init }: Record<string, unknown> = {}) => {
  const made = Object.assign(new Event(type), init);
  return isTrusted === false ? made : trustedEvent(made);
};

const key = (key: string) =>
  trustedEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));

interface ToggleOptions {
  open?: boolean;
  onOpenChange?: (open: boolean, details: ChangeDetails) => void;
}

// A one-key primitive whose `toggle` is a trigger press.
const toggle = definePrimitive({
  name: 'toggle',
  state: (options: ToggleOptions) => ({ open: options.open ?? false }),
  api: ctx => {
    const change = createChange(ctx);
    return (event?: Event) =>
      change('open', !ctx.store.get().open, { reason: 'trigger-press', event });
  },
  slots: {},
});

// First, while no test has installed input tracking yet: only `createChange` installs it here.
describe('a fresh instance', () => {
  it('the first Enter on a fresh instance is a key', async () => {
    const onOpenChange = rs.fn();
    const instance = toggle.create({ onOpenChange }, 'fresh');
    // A person presses later than the instance is made: after its microtask.
    await Promise.resolve();
    const button = document.createElement('button');
    document.body.append(button);
    button.addEventListener('click', clicked => instance.api(clicked));
    button.dispatchEvent(key('Enter'));
    button.dispatchEvent(trustedEvent(new MouseEvent('click', { bubbles: true, detail: 0 })));
    button.remove();
    expect(onOpenChange.mock.lastCall?.[1].source).toBe('keyboard');
  });
});

describe('source', () => {
  it('controllers, removed items and resets are programmatic, whatever the event', () => {
    for (const reason of PROGRAMMATIC_REASONS) {
      expect(changeSource(reason, event('keydown'))).toBe('programmatic');
    }
  });

  it('a change without an event takes the source of the change that caused it', () => {
    expect(changeSource('parent-close')).toBe('programmatic');
    expect(withSource('keyboard', () => changeSource('parent-close'))).toBe('keyboard');
    // A click core sends for a key keeps the key.
    expect(
      withSource('keyboard', () =>
        changeSource('item-press', event('click', { isTrusted: false })),
      ),
    ).toBe('keyboard');
  });

  it("a second copy's withSource reaches the first copy's changes", async () => {
    rs.resetModules();
    const copy: typeof import('./source') = await import('./source');
    expect(copy.withSource).not.toBe(withSource);
    copy.withSource('agent', () => expect(changeSource('drag')).toBe('agent'));
    expect(currentCause()).toBeUndefined();
  });

  it("a controller call inside the app's withSource reports its source, and the kernel's own scope clears it", () => {
    expect(withSource('keyboard', () => changeSource('imperative'))).toBe('keyboard');
    // The other reasons no person causes stay programmatic.
    expect(withSource('keyboard', () => changeSource('reset'))).toBe('programmatic');
    expect(withCause('keyboard', () => changeSource('imperative'))).toBe('programmatic');
    expect(
      withSource('keyboard', () => withCause('keyboard', () => changeSource('imperative'))),
    ).toBe('programmatic');
    // The kernel's scope puts the app's source back after it.
    expect(
      withSource('keyboard', () => {
        withCause('mouse', () => undefined);
        return changeSource('imperative');
      }),
    ).toBe('keyboard');
  });

  it('an agent cause wins over every event', () => {
    expect(withSource('agent', () => changeSource('trigger-press', event('keydown')))).toBe(
      'agent',
    );
  });

  it('an agent cause wins over every programmatic reason', () => {
    expect(withSource('agent', () => changeSource('imperative'))).toBe('agent');
    for (const reason of PROGRAMMATIC_REASONS) {
      expect(withSource('agent', () => changeSource(reason))).toBe('agent');
    }
  });

  it("a change's details carry the source and run the callback under it", () => {
    let cause: ChangeSource | undefined;
    const onOpenChange = rs.fn((_open: boolean, _details: ChangeDetails) => {
      cause = currentCause();
    });
    const instance = toggle.create({ onOpenChange }, 'carry');
    instance.api(key('Enter'));
    expect(onOpenChange.mock.lastCall?.[1].source).toBe('keyboard');
    expect(cause).toBe('keyboard');
    expect(currentCause()).toBeUndefined();
  });
});

describe('menu', () => {
  type Spy = ReturnType<typeof rs.fn<(open: boolean, details: ChangeDetails) => void>>;
  const lastSource = (spy: Spy) => spy.mock.lastCall?.[1].source;

  function menus(rootOptions: { open?: boolean }) {
    const rootSpy: Spy = rs.fn();
    const childSpy: Spy = rs.fn();
    const root = menu.create({ ...rootOptions, onOpenChange: rootSpy }, 'root');
    root.connect();
    const child = menu.create({ parent: root.api, onOpenChange: childSpy }, 'child');
    child.connect();
    return { root, child, rootSpy, childSpy };
  }

  it('closing a menu with a key closes its open submenu with the same source', () => {
    const { root, child, rootSpy, childSpy } = menus({});
    root.api.setOpen(true, 'trigger-press', key('ArrowDown'));
    child.api.setOpen(true, 'trigger-press', key('ArrowRight'));
    root.api.setOpen(false, 'escape-key', key('Escape'));
    expect(rootSpy.mock.lastCall?.[0]).toBe(false);
    expect(childSpy.mock.lastCall?.[0]).toBe(false);
    expect(childSpy.mock.lastCall?.[1].reason).toBe('parent-close');
    expect(lastSource(rootSpy)).toBe('keyboard');
    expect(lastSource(childSpy)).toBe('keyboard');
    root.disconnect();
    child.disconnect();
  });

  it('a controlled menu closes its submenu with the same source', () => {
    const { root, child, rootSpy, childSpy } = menus({ open: false });
    root.api.setOpen(true, 'trigger-press', key('ArrowDown'));
    root.setOptions({ open: true, onOpenChange: rootSpy });
    child.api.setOpen(true, 'trigger-press', key('ArrowRight'));
    root.api.setOpen(false, 'escape-key', key('Escape'));
    // The owner takes the close later, outside the key's change.
    expect(child.store.get().open).toBe(true);
    root.setOptions({ open: false, onOpenChange: rootSpy });
    expect(childSpy.mock.lastCall?.[1].reason).toBe('parent-close');
    expect(lastSource(childSpy)).toBe('keyboard');
    root.disconnect();
    child.disconnect();
  });

  it("a cancel in an item's onSelect stops the close and the root onSelect sees it", () => {
    const onSelect = rs.fn<(value: string, details: ChangeDetails) => void>();
    const root = menu.create({ onSelect }, 'root');
    root.connect();
    const { api } = root;
    const el = document.createElement('div');
    document.body.append(el);
    const stop = api.registerItem('copy', el, () => ({
      value: 'copy',
      onSelect: details => details.cancel(),
    }));
    api.setOpen(true, 'trigger-press', key('ArrowDown'));
    api.select('copy', trustedEvent(new MouseEvent('click', { detail: 1 })));
    const [, details] = defined(onSelect.mock.lastCall, 'the onSelect call');
    expect(details.canceled).toBe(true);
    expect(root.store.get().open).toBe(true);
    stop();
    el.remove();
    root.disconnect();
  });
});
