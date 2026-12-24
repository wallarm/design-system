// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// A controller swapped for another lets go of the instance, so it never
// drives a component it was taken from (`controller-swap.test.ts`, on a test primitive in React).
import { Activity } from 'react';

import { afterEach, expect, it, rs } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';

import type { DialogApi } from '../primitives/dialog/dialogPrimitive';
import { createParts } from '../react/createParts';
import * as Dialog from '../react/parts/dialog/Dialog';
import { createController, isControllerAttached } from './controller';
import { definePrimitive } from './definePrimitive';
import { prop } from './narrow';

interface TabsApi {
  getValue(): string;
  setValue(value: string): void;
  select(value: string): void;
}

const tabs = definePrimitive({
  name: 'tabs-probe',
  state: (options: { defaultValue?: string }) => ({ value: options.defaultValue ?? 'a' }),
  controlled: [],
  api: (ctx): TabsApi => ({
    getValue: () => ctx.store.get().value,
    setValue: value => ctx.store.set({ value }),
    select: value => ctx.store.set({ value }),
  }),
  slots: { root: {} },
});
const Tabs = createParts(tabs, { root: 'div' });
const createTabsController = () => createController<TabsApi>();

let apis: Record<string, TabsApi> = {};
function Value({ id }: { id: string }) {
  const value = Tabs.useRoot((state, api) => {
    apis[id] = api;
    return state.value;
  });
  return <span data-testid={`${id}-value`}>{value}</span>;
}

function Instance({ id, controller }: { id: string; controller?: TabsApi }) {
  return (
    <Tabs.Root data-testid={id} defaultValue='a' controller={controller}>
      <Value id={id} />
    </Tabs.Root>
  );
}

const shown = (id: string) => screen.getByTestId(`${id}-value`).textContent;

afterEach(() => {
  apis = {};
  rs.restoreAllMocks();
});

it('a controller swapped for another detaches, and the new one attaches', () => {
  const first = createTabsController();
  const second = createTabsController();
  const { rerender, unmount } = render(<Instance id='settings' controller={first} />);
  expect(isControllerAttached(first)).toBe(true);
  rerender(<Instance id='settings' controller={second} />);
  expect(isControllerAttached(first)).toBe(false);
  expect(isControllerAttached(second)).toBe(true);
  expect(first.setValue('c')).toBeUndefined();
  expect(shown('settings')).toBe('a');
  act(() => second.setValue('b'));
  expect(shown('settings')).toBe('b');
  unmount();
  expect(isControllerAttached(second)).toBe(false);
});

it('an instance Activity hides releases its controller, and takes it back when shown', () => {
  const controller = createTabsController();
  const tree = (mode: 'hidden' | 'visible') => (
    <Activity mode={mode}>
      <Instance id='settings' controller={controller} />
    </Activity>
  );
  const { rerender, unmount } = render(tree('visible'));
  expect(isControllerAttached(controller)).toBe(true);
  rerender(tree('hidden'));
  expect(isControllerAttached(controller)).toBe(false);
  rerender(tree('visible'));
  expect(isControllerAttached(controller)).toBe(true);
  act(() => controller.setValue('b'));
  expect(shown('settings')).toBe('b');
  unmount();
  expect(isControllerAttached(controller)).toBe(false);
});

it("a re-render of one instance leaves a shared controller with the instance it's attached to", () => {
  const controller = createTabsController();
  const tree = (
    <>
      <Instance id='desktop' controller={controller} />
      <Instance id='mobile' controller={controller} />
    </>
  );
  const { rerender } = render(tree);
  // The newest attach wins: the controller drives `mobile`.
  rerender(tree);
  act(() => controller.setValue('b'));
  expect({ desktop: shown('desktop'), mobile: shown('mobile') }).toEqual({
    desktop: 'a',
    mobile: 'b',
  });
});

it('a controller hands out the same method on every read, calling the instance attached now', () => {
  const controller = createTabsController();
  const first = render(<Instance id='first' controller={controller} />);
  const setValue = controller.setValue;
  expect(controller.setValue).toBe(setValue);
  const firstApi = apis.first;
  first.unmount();
  render(<Instance id='second' controller={controller} />);
  act(() => setValue('b'));
  expect([firstApi?.getValue(), shown('second')]).toEqual(['a', 'b']);
});

it("a controller lists the attached api's members, without its internal one", () => {
  const controller = createTabsController();
  expect('setValue' in controller).toBe(false);
  expect(Object.keys(controller)).toEqual([]);
  const { unmount } = render(<Instance id='listed' controller={controller} />);
  expect('setValue' in controller).toBe(true);
  expect('internal' in controller).toBe(false);
  expect(Object.keys(controller)).toEqual(
    Object.keys(apis.listed ?? {}).filter(key => key !== 'internal'),
  );
  expect({ ...controller }.getValue?.()).toBe('a');
  unmount();
  expect('setValue' in controller).toBe(false);
});

const counter = definePrimitive({
  name: 'counter',
  state: (_options: object) => ({}),
  api: () => ({ count: (): number => 1 }),
  slots: { root: {} },
});
const Counter = createParts(counter, { root: 'div' });

it('a primitive that takes a controller connects it to whatever its api returns', () => {
  const controller = createController<{ count: () => number }>();
  const { unmount } = render(<Counter.Root data-testid='counter' controller={controller} />);
  expect(controller.count()).toBe(1);
  unmount();
  expect(isControllerAttached(controller)).toBe(false);
});

it('an instance its framework may throw away connects its controller only once kept', () => {
  const controller = createController<{ count: () => number }>();
  const instance = counter.create({ controller }, 'c2');
  expect(isControllerAttached(controller)).toBe(false);
  instance.connect();
  expect(controller.count()).toBe(1);
  instance.disconnect();
  expect(isControllerAttached(controller)).toBe(false);
});

it("a controller's methods can be called before it attaches and once it detaches, and return nothing", () => {
  const controller = createTabsController();
  expect(controller.getValue()).toBeUndefined();
  expect(controller.setValue('b')).toBeUndefined();
  const getValue = controller.getValue;
  const { unmount } = render(<Instance id='early' controller={controller} />);
  expect(getValue()).toBe('a');
  unmount();
  expect(controller.getValue()).toBeUndefined();
  expect(getValue).toBe(controller.getValue);
});

it('a method called before its controller attaches warns once in development, and reads never do', () => {
  const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
  const controller = createController<TabsApi & { payload(): unknown }>();
  controller.getValue();
  // A dialog controller's `payload()` is a read too.
  controller.payload();
  controller.select('b');
  controller.select('c');
  expect(warn.mock.calls.map(([message]) => String(message))).toEqual([
    '[behaviors] select() was called before its component attached and did nothing. (WDS-B030)',
  ]);
  const { unmount } = render(<Instance id='warned' controller={controller} />);
  act(() => controller.setValue('b'));
  unmount();
  controller.setValue('c');
  expect(warn).toHaveBeenCalledTimes(1);
});

it("a controller that isn't attached is never taken for a promise, a ref or a React element", async () => {
  const controller: unknown = createTabsController();
  expect(prop(controller, 'then')).toBeUndefined();
  expect(prop(controller, 'toJSON')).toBeUndefined();
  expect(prop(controller, '__v_isRef')).toBeUndefined();
  expect(prop(controller, '$$typeof')).toBeUndefined();
  expect(prop(controller, 'constructor')).toBeUndefined();
  expect(await Promise.resolve(controller)).toBe(controller);
});

// After UI SDK 2433a836, on a dialog: our apis have no `subscribe`, so the controller forwards to the
// attached instance's store.
it("a controller's subscribers hear its instance attach, change and leave, and the next one too", () => {
  const controller = createController<DialogApi>();
  const listener = rs.fn();
  const calls = () => listener.mock.calls.length;
  const stop = controller.subscribe(listener);
  const dialog = (id: string) => (
    <Dialog.Root controller={controller}>
      <Dialog.Content data-testid={id} aria-label={id} />
    </Dialog.Root>
  );
  const first = render(dialog('first'));
  expect(calls()).toBe(1);
  act(() => {
    controller.setOpen(true);
  });
  expect(calls()).toBeGreaterThan(1);
  expect(controller.isOpen()).toBe(true);
  const beforeLeave = calls();
  first.unmount();
  expect(calls()).toBe(beforeLeave + 1);
  expect(controller.isOpen()).toBeUndefined();
  const second = render(dialog('second'));
  expect(calls()).toBe(beforeLeave + 2);
  act(() => {
    controller.setOpen(true);
  });
  const stopped = calls();
  expect(stopped).toBeGreaterThan(beforeLeave + 2);
  stop();
  act(() => {
    controller.setOpen(false);
  });
  expect(calls()).toBe(stopped);
  second.unmount();
});
