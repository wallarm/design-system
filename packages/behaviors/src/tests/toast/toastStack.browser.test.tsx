// Real-browser check of the toast stack's motion with the DS Toaster's CSS (Zag's variables): five
// toasts, the front one closes. Every toast renders; one behind three open toasts is hidden at its
// stack slot, so as the front one starts closing the 4th fades in and slides down from its slot
// (the DS motion guide: 300 ms ease in, 150 ms ease out; as DS since #566).
// Run with `pnpm test:browser`.

import { useSyncExternalStore } from 'react';

import { afterEach, describe, expect, it } from '@rstest/core';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';

import { createToastStore, type ToastStore } from '../../primitives/toast/toaster';
import { ToastRegion, ToastRoot } from '../../react/parts/toast/ToastRegion';

// The lab Toaster's REGION_CLASSES that move a toast, as plain CSS.
const CSS = `
[data-slot=toast] { translate: var(--x) var(--y); scale: var(--scale); z-index: var(--z-index);
  height: var(--height); opacity: var(--opacity);
  transition: translate 300ms ease, scale 300ms ease, opacity 300ms ease, height 300ms ease,
    visibility 300ms ease; }
[data-slot=toast][data-state=closed] { transition: translate 150ms ease, scale 150ms ease, opacity 150ms ease; }
`;

const ids = ['a', 'b', 'c', 'd', 'e'];
let store: ToastStore;

function Region() {
  const toasts = useSyncExternalStore(store.subscribe, store.toasts, store.toasts);
  return (
    <ToastRegion data-testid='region' store={store}>
      {toasts.map(toast => (
        <ToastRoot key={toast.id} value={toast.id} data-testid={toast.id}>
          <div style={{ height: 60, width: 300 }}>{toast.id}</div>
        </ToastRoot>
      ))}
    </ToastRegion>
  );
}

const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
const wait = (ms: number) => act(() => new Promise(resolve => setTimeout(resolve, ms)));

type Sample = { t: number; top: number; opacity: number; moving: boolean };

/** Every frame for `ms`: each toast's top, opacity and whether a transition runs on it. */
async function record(ms: number) {
  const samples: Record<string, Sample[]> = {};
  const start = performance.now();
  await act(async () => {
    while (performance.now() - start < ms) {
      await frame();
      for (const id of ids) {
        const el = screen.queryByTestId(id);
        if (!el || getComputedStyle(el).visibility === 'hidden') continue;
        samples[id] ??= [];
        samples[id].push({
          t: performance.now() - start,
          top: el.getBoundingClientRect().top,
          opacity: Number(getComputedStyle(el).opacity),
          moving: el.getAnimations().length > 0,
        });
      }
    }
  });
  return samples;
}

async function setup(expanded: boolean) {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.append(style);
  store = createToastStore();
  render(<Region />);
  for (const id of ids) {
    act(() => {
      store.create({ id, type: 'info', duration: 60_000, content: {} });
    });
    await wait(20);
  }
  if (expanded) fireEvent.pointerEnter(screen.getByTestId('region'));
  await wait(500);
  return () => style.remove();
}

const offset = (id: string) => screen.getByTestId(id).style.getPropertyValue('--offset');
let teardown: (() => void) | undefined;

afterEach(() => {
  cleanup();
  teardown?.();
});

describe('toast stack: the front toast of five closes', () => {
  for (const expanded of [true, false]) {
    it(`${expanded ? 'expanded' : 'collapsed'}: the 4th fades in and slides down from its slot`, async () => {
      teardown = await setup(expanded);
      const shown = (id: string) => getComputedStyle(screen.getByTestId(id)).visibility;
      expect(ids.map(shown)).toEqual(['hidden', 'hidden', 'visible', 'visible', 'visible']);
      if (expanded) expect(['e', 'd', 'c'].map(offset)).toEqual(['0px', '72px', '144px']);
      const before = screen.getByTestId('e').getBoundingClientRect().top;
      act(() => store.dismiss('e'));
      const samples = await record(700);

      // The closing toast slides down while it fades, and is gone after the remove delay.
      const closing = samples.e ?? [];
      expect(closing.at(-1)?.t).toBeLessThan(260);
      expect(closing.some(s => s.top > before + 10 && s.opacity < 1)).toBe(true);
      expect(screen.queryByTestId('e')).toBeNull();

      // The 4th shows as the front one starts closing: it fades in and slides down from the slot
      // behind the 3rd, and ends opaque and still; the 5th stays hidden.
      const fourth = samples.b ?? [];
      expect(fourth[0]?.t).toBeLessThan(50);
      expect(fourth[0]?.opacity).toBeLessThan(1);
      expect(fourth.at(-1)).toMatchObject({ opacity: 1, moving: false });
      expect(fourth.at(-1)?.top).toBeGreaterThan((fourth[0]?.top ?? Number.NaN) + 1);
      expect(samples.a).toBeUndefined();
      // The 2nd and 3rd move one slot down.
      expect(samples.d?.at(-1)?.top).toBeGreaterThan(
        samples.d?.[0]?.top ?? Number.POSITIVE_INFINITY,
      );
      if (expanded) expect(['d', 'c', 'b'].map(offset)).toEqual(['0px', '72px', '144px']);
      else expect(screen.getByTestId('b').style.getPropertyValue('--index')).toBe('2');
    });
  }
});
