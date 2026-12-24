// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { createElement } from 'react';

import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, cleanup, render } from '@testing-library/react';

import { REMOVE_DELAY, sharedToastStore, type ToastStore } from '../../primitives/toast/toaster';
import { ToastRegion } from '../../react/parts/toast/ToastRegion';
import { createOverlays, overlays } from './overlays';

const WARNING = '[behaviors] A toaster opened, but no host renders it. (WDS-B040)';

describe('createOverlays', () => {
  it('mount returns typed ids and notifies', () => {
    const registry = createOverlays();
    const heard = rs.fn();
    registry.subscribe(heard);
    const id = registry.mount('toaster', {});
    expect(id).toMatch(/^toaster-\d+$/);
    expect(heard).toHaveBeenCalledTimes(1);
    expect(registry.entries()).toEqual([{ id, type: 'toaster', data: {} }]);
  });

  it('entries keeps its identity until a change', () => {
    const registry = createOverlays();
    const before = registry.entries();
    expect(registry.entries()).toBe(before);
    registry.mount('toaster', {});
    const after = registry.entries();
    expect(after).not.toBe(before);
    expect(registry.entries()).toBe(after);
  });

  it('unmount removes an entry, and an unknown id does not notify', () => {
    const registry = createOverlays();
    const id = registry.mount('toaster', {});
    const heard = rs.fn();
    registry.subscribe(heard);
    registry.unmount('toaster-unknown');
    expect(heard).not.toHaveBeenCalled();
    registry.unmount(id);
    expect(heard).toHaveBeenCalledTimes(1);
    expect(registry.entries()).toEqual([]);
  });

  it('attachHost counts hosts, and its release is idempotent', () => {
    const registry = createOverlays();
    const detach = registry.attachHost();
    expect(registry.hasHost()).toBe(true);
    detach();
    detach();
    expect(registry.hasHost()).toBe(false);
  });

  it('hasHost() with no type counts every host', () => {
    const registry = createOverlays();
    const detach = registry.attachHost('confirm');
    expect(registry.hasHost()).toBe(true);
    expect(registry.hasHost('confirm')).toBe(true);
    expect(registry.hasHost('toaster')).toBe(false);
    detach();
    expect(registry.hasHost()).toBe(false);
    // A host with no type, like an older copy's, renders every type.
    registry.attachHost();
    expect(registry.hasHost('toaster')).toBe(true);
  });

  it('a re-import shares overlays', async () => {
    rs.resetModules();
    const copy: typeof import('./overlays') = await import('./overlays');
    expect(copy.createOverlays).not.toBe(createOverlays);
    expect(copy.overlays).toBe(overlays);
  });
});

describe('the missing host warning', () => {
  let warn: ReturnType<typeof rs.spyOn>;
  beforeEach(() => {
    rs.useFakeTimers();
    warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
  });
  afterEach(() => {
    warn.mockRestore();
    rs.useRealTimers();
  });

  it('warns after 1000 ms with no host', () => {
    createOverlays().mount('toaster', {});
    rs.advanceTimersByTime(999);
    expect(warn).not.toHaveBeenCalled();
    rs.advanceTimersByTime(1);
    expect(warn).toHaveBeenCalledWith(WARNING);
  });

  it('stays quiet when rendered() is true', () => {
    createOverlays().mount('toaster', {}, () => true);
    rs.advanceTimersByTime(1000);
    expect(warn).not.toHaveBeenCalled();
  });

  it('stays quiet when a host is attached', () => {
    const registry = createOverlays();
    registry.attachHost();
    registry.mount('toaster', {});
    rs.advanceTimersByTime(1000);
    expect(warn).not.toHaveBeenCalled();
  });

  it("a toast region alone doesn't silence a confirm's WDS-B040", () => {
    const store = sharedToastStore();
    render(createElement(ToastRegion, { store }));
    overlays.mount('confirm', {});
    rs.advanceTimersByTime(1000);
    expect(warn).toHaveBeenCalledWith(
      '[behaviors] A confirm opened, but no host renders it. (WDS-B040)',
    );
    for (const entry of overlays.entries()) {
      if (entry.type === 'confirm') overlays.unmount(entry.id);
    }
    cleanup();
  });

  it('stays quiet when the overlay is gone by then', () => {
    const registry = createOverlays();
    registry.unmount(registry.mount('toaster', {}));
    rs.advanceTimersByTime(1000);
    expect(warn).not.toHaveBeenCalled();
  });
});

describe('the shared toaster registers its toasts', () => {
  let warn: ReturnType<typeof rs.spyOn>;
  let store: ToastStore;
  beforeEach(() => {
    rs.useFakeTimers();
    warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    store = sharedToastStore();
  });
  afterEach(() => {
    cleanup();
    store.dismiss();
    rs.advanceTimersByTime(REMOVE_DELAY);
    warn.mockRestore();
    rs.useRealTimers();
  });

  const toasters = () => overlays.entries().filter(entry => entry.type === 'toaster');

  it('a created toast adds one entry, and dismissing it removes it', () => {
    const before = toasters().length;
    const id = store.create({ duration: 5000, content: {} });
    store.update(id, { content: { changed: true } });
    expect(toasters()).toHaveLength(before + 1);
    expect(toasters().at(-1)?.data).toMatchObject({ id });
    store.dismiss(id);
    rs.advanceTimersByTime(REMOVE_DELAY);
    expect(toasters()).toHaveLength(before);
  });

  it('warns once without a ToastRegion', () => {
    store.create({ duration: Infinity, content: {} });
    rs.advanceTimersByTime(2000);
    expect(warn.mock.calls.filter(([message]) => message === WARNING)).toHaveLength(1);
  });

  it('stays quiet with a ToastRegion connected', () => {
    render(createElement(ToastRegion, { store }));
    act(() => {
      store.create({ duration: Infinity, content: {} });
    });
    rs.advanceTimersByTime(1000);
    expect(warn).not.toHaveBeenCalledWith(WARNING);
    expect(overlays.hasHost()).toBe(true);
    cleanup();
    expect(overlays.hasHost()).toBe(false);
  });
});
