import { StrictMode, useSyncExternalStore } from 'react';

import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { restoreFocus } from '../../../kernel/modality';
import { createToastStore, REMOVE_DELAY, type ToastStore } from '../../../primitives/toast/toaster';
import type { ToastRegionApi } from '../../../primitives/toast/toastRegionPrimitive';
import { click, settle } from '../../../testing/input';
import { defined, query, queryAll } from '../../../tests/dom';
import { Portal } from '../../Portal';
import * as DialogParts from '../dialog/Dialog';
import * as PopoverParts from '../popover/Popover';
import {
  ToastClose,
  ToastDescription,
  ToastRegion,
  ToastRoot,
  ToastTitle,
  useToastRegionState,
} from './ToastRegion';

type Content = { title?: string; description?: string; closable?: boolean; height?: number };

// The DS Toaster's shape, unstyled: one region, one root per toast with a title, an optional
// description and a close button. `height` stubs the toast's natural height (jsdom has no layout).
function Region({
  store,
  max,
  pauseOnHover,
  pauseOnWindowBlur,
}: {
  store: ToastStore<Content>;
  max?: number;
  pauseOnHover?: boolean;
  pauseOnWindowBlur?: boolean;
}) {
  const toasts = useSyncExternalStore(store.subscribe, store.toasts, store.toasts);
  return (
    <ToastRegion
      data-testid='region'
      store={store}
      max={max}
      pauseOnHover={pauseOnHover}
      pauseOnWindowBlur={pauseOnWindowBlur}
    >
      {toasts.map(toast => (
        <ToastRoot
          key={toast.id}
          value={toast.id}
          data-testid={toast.id}
          closable={toast.content.closable}
          data-h={toast.content.height ?? 40}
        >
          {toast.content.title && (
            <ToastTitle data-testid={`${toast.id}--title`}>{toast.content.title}</ToastTitle>
          )}
          {toast.content.description && (
            <ToastDescription data-testid={`${toast.id}--description`}>
              {toast.content.description}
            </ToastDescription>
          )}
          <ToastClose data-testid={`${toast.id}--close`}>Close</ToastClose>
        </ToastRoot>
      ))}
    </ToastRegion>
  );
}

const region = () => screen.getByTestId('region');
const toastEl = (id: string) => screen.queryByTestId(id);
const toastAt = (id: string) => screen.getByTestId(id);
const vars = (id: string, name: string) => toastEl(id)?.style.getPropertyValue(name);

let store: ToastStore<Content>;
const add = (id: string, content: Content = { title: id }, duration = 5000, type = 'info') =>
  act(() => {
    store.create({ id, type, duration, content });
  });

beforeEach(() => {
  store = createToastStore<Content>();
  const original = window.getComputedStyle;
  rs.spyOn(window, 'getComputedStyle').mockImplementation((el: Element, pseudo?: string | null) => {
    const h = el instanceof HTMLElement ? el.dataset.h : undefined;
    const css = original(el, pseudo);
    if (h === undefined) return css;
    const own: Record<string, string> = { height: `${h}px`, boxSizing: 'border-box' };
    return new Proxy(css, {
      get: (target, prop) => {
        if (typeof prop === 'string' && prop in own) return own[prop];
        const value = Reflect.get(target, prop);
        return typeof value === 'function' ? value.bind(target) : value;
      },
    });
  });
});
afterEach(() => {
  rs.restoreAllMocks();
  rs.useRealTimers();
});

describe('toast region', () => {
  it('is a polite, labelled region with Zag live attributes and the Alt+T hint (O3)', () => {
    render(<Region store={store} />);
    const el = screen.getByRole('region', { name: 'Notifications' });
    expect(el).toBe(region());
    expect(el).toHaveAttribute('tabindex', '-1');
    expect(el).toHaveAttribute('aria-keyshortcuts', 'Alt+T');
    expect(el).toHaveAttribute('aria-live', 'polite');
    expect(el).toHaveAttribute('aria-relevant', 'additions text');
    expect(el).toHaveAttribute('aria-atomic', 'false');
    expect(el.style.position).toBe('fixed');
    expect(el.style.pointerEvents).toBe('none');
    expect(el.style.getPropertyValue('--gap')).toBe('12px');
  });

  it('takes a label', () => {
    render(<ToastRegion store={store} label='Alerts' />);
    expect(screen.getByRole('region', { name: 'Alerts' })).toBeInTheDocument();
  });

  it('data-slot toast-region on the region and toast on each toast; a toast is a status', () => {
    render(<Region store={store} />);
    add('a');
    expect(region()).toHaveAttribute('data-slot', 'toast-region');
    expect(toastEl('a')).toHaveAttribute('data-slot', 'toast');
    expect(toastEl('a')).toHaveAttribute('role', 'status');
    expect(toastEl('a')).toHaveAttribute('aria-atomic', 'true');
    expect(toastEl('a')).toHaveAttribute('tabindex', '0');
    expect(toastEl('a')).toHaveAttribute('data-type', 'info');
    expect(toastEl('a')).toHaveAttribute('data-state', 'open');
    expect(region().style.pointerEvents).toBe('');
  });

  it('the toast id keys its title, description and close without reaching the DOM', () => {
    render(<Region store={store} />);
    add('a', { title: 'A', description: 'D' });
    for (const part of ['a', 'a--title', 'a--description', 'a--close']) {
      expect(toastEl(part)).not.toHaveAttribute('value');
    }
  });

  it('aria-labelledby and aria-describedby resolve only while the parts are bound (O1)', () => {
    render(<Region store={store} />);
    add('a', { title: 'Saved', description: 'All good' });
    expect(toastEl('a')).toHaveAccessibleName('Saved');
    expect(toastEl('a')).toHaveAccessibleDescription('All good');
    act(() => {
      store.update('a', { content: {} });
    });
    expect(toastEl('a')).not.toHaveAttribute('aria-labelledby');
    expect(toastEl('a')).not.toHaveAttribute('aria-describedby');
  });

  it('three collapsed: --index 0/1/2, --z-index 3/2/1, data-first on the newest, siblings scaled', () => {
    render(<Region store={store} />);
    add('a');
    add('b');
    add('c');
    expect(['c', 'b', 'a'].map(id => vars(id, '--index'))).toEqual(['0', '1', '2']);
    expect(['c', 'b', 'a'].map(id => vars(id, '--z-index'))).toEqual(['3', '2', '1']);
    expect(toastEl('c')).toHaveAttribute('data-first');
    expect(toastEl('b')).not.toHaveAttribute('data-first');
    expect(vars('b', '--scale')).toBe('calc(-1 * var(--base-scale))');
    expect(vars('b', '--height')).toBe('var(--first-height)');
    expect(vars('c', '--scale')).toBe('');
    expect(toastEl('c')?.style.position).toBe('absolute');
    expect(toastEl('c')?.style.bottom).toBe('0px');
  });

  it('expanded: --offset is the heights before plus the gaps, and --y lifts by it', async () => {
    render(<Region store={store} />);
    add('a', { title: 'a', height: 50 });
    add('b', { title: 'b', height: 60 });
    add('c', { title: 'c', height: 70 });
    await act(settle);
    fireEvent.pointerEnter(region());
    expect(toastEl('c')).toHaveAttribute('data-stack');
    expect(['c', 'b', 'a'].map(id => vars(id, '--offset'))).toEqual(['0px', '82px', '154px']);
    expect(vars('b', '--initial-height')).toBe('60px');
    expect(vars('b', '--height')).toBe('var(--initial-height)');
    expect(vars('b', '--y')).toBe('calc(var(--lift) * var(--offset))');
    expect(region().style.getPropertyValue('--first-height')).toBe('70px');
  });

  // UI SDK 7d936093: a height that couldn't be measured leaves its variable unset, not 0px.
  it('a toast with no layout leaves its height variables unset until it is laid out', async () => {
    render(<Region store={store} />);
    add('a', { title: 'a', height: Number.NaN });
    await act(settle);
    fireEvent.pointerEnter(region());
    expect(vars('a', '--initial-height')).toBe('');
    expect(region().style.getPropertyValue('--first-height')).toBe('');
    add('b', { title: 'b', height: 60 });
    await act(settle);
    expect(vars('b', '--initial-height')).toBe('60px');
    expect(vars('b', '--offset')).toBe('0px');
    expect(vars('a', '--initial-height')).toBe('');
    expect(vars('a', '--offset')).toBe('72px');
    expect(region().style.getPropertyValue('--first-height')).toBe('60px');
  });

  it('a new front toast never writes --first-height 0px before it is measured', async () => {
    render(<Region store={store} />);
    add('a', { title: 'a', height: 50 });
    await act(settle);
    // Every value the region's --first-height takes while `b` mounts and measures.
    // Each record's oldValue is the style before that write, so every in-between value shows.
    const seen: string[] = [];
    const observer = new MutationObserver(records => {
      for (const record of records) {
        seen.push(/--first-height:\s*([^;]*)/.exec(record.oldValue ?? '')?.[1]?.trim() ?? '');
      }
    });
    observer.observe(region(), {
      attributes: true,
      attributeFilter: ['style'],
      attributeOldValue: true,
    });
    add('b', { title: 'b', height: 60 });
    await act(settle);
    observer.disconnect();
    // A 0px would start the toasts behind on a height transition to 0 and back (a jump).
    expect(seen).not.toContain('0px');
    expect(region().style.getPropertyValue('--first-height')).toBe('60px');
  });

  it('data-mounted and the entered --y one frame after mount', async () => {
    render(<Region store={store} />);
    add('a');
    expect(toastEl('a')).not.toHaveAttribute('data-mounted');
    expect(vars('a', '--y')).toBe('100%');
    expect(vars('a', '--opacity')).toBe('0');
    await act(settle);
    expect(toastEl('a')).toHaveAttribute('data-mounted');
    expect(vars('a', '--y')).toBe('0');
    expect(vars('a', '--opacity')).toBe('1');
  });

  it('has the start style before anything reads its layout, so the enter transitions from it', () => {
    // The first style read of a toast resolves its transition start: it must already be hidden
    // and a full height down, or the toast shows in place and the enter never plays.
    const seen: (string | undefined)[][] = [];
    const spy = rs.spyOn(window, 'getComputedStyle');
    const stubbed = defined(spy.getMockImplementation(), 'the real getComputedStyle');
    spy.mockImplementation((el: Element, pseudo?: string | null) => {
      if (el instanceof HTMLElement && el.dataset.testid === 'a' && !seen.length) {
        seen.push([el.style.getPropertyValue('--opacity'), el.style.getPropertyValue('--y')]);
      }
      return stubbed(el, pseudo);
    });
    render(<Region store={store} />);
    add('a');
    expect(seen).toEqual([['0', '100%']]);
  });

  it('renders Zag ghosts: the bridge above across the gap, the keeper on a closing front toast', () => {
    rs.useFakeTimers();
    render(<Region store={store} />);
    add('a');
    const [before, after] = queryAll(toastAt('a'), ':scope > [data-ghost]', HTMLElement);
    if (!before || !after) throw new Error('No ghosts');
    expect(after.style.bottom).toBe('100%');
    expect(after.style.getPropertyValue('height')).toBe('calc(var(--gap) + 2px)');
    expect(before.style.pointerEvents).toBe('none');
    act(() => store.dismiss('a'));
    expect(before.style.pointerEvents).toBe('auto');
    expect(before.style.getPropertyValue('height')).toBe('calc(var(--initial-height) + 80%)');
  });

  it('a pointer moving from one expanded toast across the gap onto the bridge stays expanded and paused', () => {
    rs.useFakeTimers();
    render(<Region store={store} />);
    add('a');
    add('b');
    fireEvent.pointerEnter(region());
    const bridge = query(toastAt('a'), '[data-ghost=after]', HTMLElement);
    fireEvent.pointerMove(toastAt('b'));
    fireEvent.pointerMove(bridge);
    expect(toastEl('a')).toHaveAttribute('data-stack');
    expect(toastEl('a')).toHaveAttribute('data-paused');
    rs.advanceTimersByTime(10_000);
    expect(store.isVisible('a')).toBe(true);
  });

  it('hover expands and pauses every toast; leave collapses and resumes with the time left', () => {
    rs.useFakeTimers();
    render(<Region store={store} />);
    add('a', { title: 'a' }, 4000);
    add('b', { title: 'b' }, 4000);
    rs.advanceTimersByTime(1000);
    fireEvent.pointerEnter(region());
    expect(toastEl('a')).toHaveAttribute('data-paused');
    expect(toastEl('b')).toHaveAttribute('data-paused');
    rs.advanceTimersByTime(10_000);
    expect(store.isVisible('a')).toBe(true);
    fireEvent.pointerLeave(region());
    expect(toastEl('a')).not.toHaveAttribute('data-stack');
    expect(toastEl('a')).not.toHaveAttribute('data-paused');
    act(() => rs.advanceTimersByTime(2999));
    expect(store.isVisible('a')).toBe(true);
    act(() => rs.advanceTimersByTime(1));
    expect(store.isVisible('a')).toBe(false);
    expect(store.isVisible('b')).toBe(false);
  });

  it('api.remaining: the time left, frozen while paused, full again after a timer restart', () => {
    rs.useFakeTimers();
    let api: ToastRegionApi | undefined;
    function Probe() {
      // oxlint-disable-next-line react/globals -- the probe hands the hook's value to the test
      api = useToastRegionState((_state, regionApi) => regionApi);
      return null;
    }
    render(
      <ToastRegion data-testid='region' store={store}>
        <Probe />
      </ToastRegion>,
    );
    add('a', { title: 'a' }, 4000);
    expect(api?.remaining('a')).toBe(4000);
    rs.advanceTimersByTime(1000);
    expect(api?.remaining('a')).toBe(3000);
    fireEvent.pointerEnter(region());
    rs.advanceTimersByTime(1000);
    expect(api?.remaining('a')).toBe(3000);
    fireEvent.pointerLeave(region());
    act(() => {
      store.update('a', { duration: 6000 });
    });
    expect(api?.remaining('a')).toBe(6000);
    expect(api?.remaining('missing')).toBe(0);
  });

  it('removing toasts down to one collapses the region (Zag collapsedIfEmpty)', () => {
    rs.useFakeTimers();
    render(<Region store={store} />);
    add('a');
    add('b');
    fireEvent.pointerEnter(region());
    expect(toastEl('a')).toHaveAttribute('data-stack');
    act(() => store.dismiss('b'));
    act(() => rs.advanceTimersByTime(REMOVE_DELAY));
    expect(toastEl('b')).toBeNull();
    expect(toastEl('a')).not.toHaveAttribute('data-stack');
  });

  it('ignores the pointer for one frame after a removal', async () => {
    render(<Region store={store} />);
    add('a');
    add('b');
    // Hold the frames, so a slow runner can't end the ignored frame before the pointer comes.
    const frames: FrameRequestCallback[] = [];
    const raf = rs
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation(callback => 1e6 + frames.push(callback));
    act(() => {
      store.dismiss('a');
    });
    await act(() => new Promise(resolve => setTimeout(resolve, REMOVE_DELAY + 10)));
    fireEvent.pointerEnter(region());
    expect(toastEl('b')).not.toHaveAttribute('data-stack');
    raf.mockRestore();
    act(() => {
      for (const frame of frames.splice(0)) frame(performance.now());
    });
    await act(settle);
    fireEvent.pointerEnter(region());
    expect(toastEl('b')).toHaveAttribute('data-stack');
  });

  it('focus in pauses and expands; blur with the pointer out restores focus to where it came from', async () => {
    render(
      <>
        <button type='button'>page</button>
        <Region store={store} />
      </>,
    );
    add('a');
    add('b');
    const page = screen.getByRole('button', { name: 'page' });
    page.focus();
    fireEvent.keyDown(document.body, { key: 'Tab' });
    act(() => toastAt('b').focus());
    expect(toastEl('b')).toHaveAttribute('data-paused');
    expect(toastEl('b')).toHaveAttribute('data-stack');
    const other = document.createElement('button');
    document.body.append(other);
    act(() => other.focus());
    await act(settle);
    expect(page).toHaveFocus();
    expect(toastEl('b')).not.toHaveAttribute('data-paused');
    expect(toastEl('b')).not.toHaveAttribute('data-stack');
    other.remove();
  });

  it('blur with the pointer still inside keeps the stack expanded and focus where it went (Zag)', async () => {
    render(
      <>
        <button type='button'>page</button>
        <Region store={store} />
      </>,
    );
    add('a');
    add('b');
    const page = screen.getByRole('button', { name: 'page' });
    page.focus();
    fireEvent.pointerEnter(region());
    act(() => toastAt('b').focus());
    const other = document.createElement('button');
    document.body.append(other);
    act(() => other.focus());
    await act(settle);
    expect(other).toHaveFocus();
    expect(toastEl('b')).toHaveAttribute('data-stack');
    other.remove();
  });

  it('a focused toast that leaves (no focusout on removal) resumes and restores focus', async () => {
    render(
      <>
        <button type='button'>page</button>
        <Region store={store} />
      </>,
    );
    add('a');
    const page = screen.getByRole('button', { name: 'page' });
    page.focus();
    fireEvent.keyDown(document.body, { key: 'Tab' });
    act(() => toastAt('a').focus());
    // A browser that fires no focusout when the focused element is removed.
    const stop = (event: Event) => event.stopImmediatePropagation();
    region().addEventListener('focusout', stop, true);
    fireEvent.keyDown(toastAt('a'), { key: 'Escape' });
    await act(() => new Promise(resolve => setTimeout(resolve, REMOVE_DELAY + 10)));
    expect(toastEl('a')).toBeNull();
    await act(settle);
    expect(page).toHaveFocus();
    add('b', { title: 'b' });
    expect(toastEl('b')).not.toHaveAttribute('data-paused');
    region().removeEventListener('focusout', stop, true);
  });

  it('a hidden page pauses every toast (O2)', () => {
    rs.useFakeTimers();
    render(<Region store={store} />);
    add('a', { title: 'a' }, 1000);
    const hidden = rs.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(toastEl('a')).toHaveAttribute('data-paused');
    act(() => rs.advanceTimersByTime(5000));
    expect(store.isVisible('a')).toBe(true);
    hidden.mockReturnValue('visible');
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    act(() => rs.advanceTimersByTime(1000));
    expect(store.isVisible('a')).toBe(false);
  });

  it('Alt+T focuses the region', async () => {
    render(<Region store={store} />);
    add('a');
    fireEvent.keyDown(document.body, { key: '†', code: 'KeyT', altKey: true });
    await act(settle);
    expect(region()).toHaveFocus();
  });

  it('closing: data-state closed, then removed at 200 ms', () => {
    rs.useFakeTimers();
    render(<Region store={store} />);
    add('a');
    fireEvent.click(screen.getByTestId('a--close'));
    expect(toastEl('a')).toHaveAttribute('data-state', 'closed');
    expect(vars('a', '--opacity')).toBe('0');
    expect(toastEl('a')?.style.pointerEvents).toBe('none');
    act(() => rs.advanceTimersByTime(REMOVE_DELAY - 1));
    expect(toastEl('a')).not.toBeNull();
    act(() => rs.advanceTimersByTime(1));
    expect(toastEl('a')).toBeNull();
  });

  it('a 4th toast waits hidden at its stack place with its timer stopped until one leaves (O6)', () => {
    rs.useFakeTimers();
    render(<Region store={store} />);
    add('a', { title: 'a' }, 1000);
    add('b', { title: 'b' }, 60_000);
    add('c', { title: 'c' }, 60_000);
    add('d', { title: 'd' }, 60_000);
    act(() => rs.advanceTimersByTime(16));
    const a = toastAt('a');
    expect(a).toHaveAttribute('data-mounted');
    expect(a.style.visibility).toBe('hidden');
    expect(vars('a', '--opacity')).toBe('0');
    expect(a.style.pointerEvents).toBe('none');
    // Zag's geometry by index: the 4th slot, higher and smaller.
    expect(vars('a', '--index')).toBe('3');
    expect(vars('a', '--y')).toBe('calc(var(--lift-amount) * var(--index))');
    expect(vars('a', '--scale')).toBe('calc(-1 * var(--base-scale))');
    expect(toastEl('b')?.style.visibility).toBe('');
    act(() => rs.advanceTimersByTime(5000));
    expect(store.isVisible('a')).toBe(true);
    act(() => store.dismiss('d'));
    act(() => rs.advanceTimersByTime(REMOVE_DELAY));
    act(() => rs.advanceTimersByTime(999));
    expect(store.isVisible('a')).toBe(true);
    act(() => rs.advanceTimersByTime(1));
    expect(store.isVisible('a')).toBe(false);
  });

  it('the 4th shows as soon as the front one starts closing, from its own slot', () => {
    rs.useFakeTimers();
    render(<Region store={store} />);
    for (const id of ['a', 'b', 'c', 'd']) add(id, { title: id }, 60_000);
    act(() => rs.advanceTimersByTime(16));
    act(() => store.dismiss('d'));
    expect(toastEl('d')).toHaveAttribute('data-state', 'closed');
    expect(toastEl('a')?.style.visibility).toBe('');
    expect(vars('a', '--opacity')).toBe('1');
    expect(toastEl('a')?.style.pointerEvents).toBe('auto');
    expect(vars('a', '--index')).toBe('3');
    act(() => rs.advanceTimersByTime(REMOVE_DELAY));
    expect(toastEl('d')).toBeNull();
    expect(vars('a', '--index')).toBe('2');
    // A newer toast pushes the 4th back behind three open ones.
    add('e');
    expect(toastEl('a')?.style.visibility).toBe('hidden');
    expect(toastEl('e')).not.toHaveAttribute('data-mounted');
  });

  it('in StrictMode an entered toast binds again mounted, a new one still waits a frame (rebind)', () => {
    rs.useFakeTimers();
    render(
      <StrictMode>
        <Region store={store} />
      </StrictMode>,
    );
    for (const id of ['a', 'b', 'c', 'd']) add(id, { title: id }, 60_000);
    act(() => rs.advanceTimersByTime(16));
    expect(toastEl('a')).toHaveAttribute('data-mounted');
    act(() => store.dismiss('d'));
    act(() => rs.advanceTimersByTime(REMOVE_DELAY));
    expect(toastEl('a')).toHaveAttribute('data-mounted');
    expect(vars('a', '--opacity')).toBe('1');
    add('e');
    expect(toastEl('e')).not.toHaveAttribute('data-mounted');
  });

  it('Escape on a focused toast dismisses it; not a non-closable one, not when prevented (O4)', () => {
    render(<Region store={store} />);
    add('a');
    add('b', { title: 'b', closable: false });
    fireEvent.keyDown(toastAt('b'), { key: 'Escape' });
    expect(store.isVisible('b')).toBe(true);
    const prevent = (event: Event) => event.preventDefault();
    document.addEventListener('keydown', prevent, true);
    fireEvent.keyDown(toastAt('a'), { key: 'Escape' });
    document.removeEventListener('keydown', prevent, true);
    expect(store.isVisible('a')).toBe(true);
    fireEvent.keyDown(toastAt('a'), { key: 'Escape' });
    expect(store.isVisible('a')).toBe(false);
  });

  it('a press in a toast keeps an open kernel popover open (persistent layer)', async () => {
    const onPopover = rs.fn();
    render(
      <>
        <PopoverParts.Root defaultOpen onOpenChange={onPopover}>
          <PopoverParts.Positioner>
            <PopoverParts.Content aria-label='Pop'>pop</PopoverParts.Content>
          </PopoverParts.Positioner>
        </PopoverParts.Root>
        <Region store={store} />
      </>,
    );
    add('a');
    await act(settle);
    fireEvent.pointerDown(toastAt('a'));
    fireEvent.pointerUp(toastAt('a'));
    fireEvent.click(toastAt('a'));
    await act(settle);
    expect(onPopover).not.toHaveBeenCalled();
  });

  it('a focused toast removed under the pointer over a modal: focus back in the modal at once (B7)', async () => {
    render(
      <>
        <Region store={store} />
        <DialogParts.Root defaultOpen>
          <Portal>
            <DialogParts.Positioner>
              <DialogParts.Content aria-label='Modal'>
                <button type='button'>inside</button>
              </DialogParts.Content>
            </DialogParts.Positioner>
          </Portal>
        </DialogParts.Root>
      </>,
    );
    add('a');
    await act(settle);
    const inside = screen.getByRole('button', { name: 'inside' });
    act(() => inside.focus());
    fireEvent.pointerEnter(region(), { pointerType: 'mouse' });
    act(() => screen.getByTestId('a--close').focus());
    expect(screen.getByTestId('a--close')).toHaveFocus();
    // A mouse Close: the toast leaves with the pointer still over the region.
    const stop = (event: Event) => event.stopImmediatePropagation();
    region().addEventListener('focusout', stop, true);
    act(() => store.dismiss('a'));
    await act(() => new Promise(resolve => setTimeout(resolve, REMOVE_DELAY + 10)));
    expect(toastEl('a')).toBeNull();
    await act(settle);
    expect(inside).toHaveFocus();
    region().removeEventListener('focusout', stop, true);
  });

  it('a modal dialog frozen first, then a toast created: the region is not inert', async () => {
    render(
      <>
        <button type='button'>page</button>
        <Region store={store} />
        <DialogParts.Root defaultOpen>
          <Portal>
            <DialogParts.Positioner>
              <DialogParts.Content aria-label='Modal'>
                <button type='button'>inside</button>
              </DialogParts.Content>
            </DialogParts.Positioner>
          </Portal>
        </DialogParts.Root>
      </>,
    );
    await act(settle);
    expect(
      screen.getByRole('button', { name: 'page', hidden: true }).closest('[inert]'),
    ).not.toBeNull();
    add('a');
    await act(settle);
    expect(region().closest('[inert]')).toBeNull();
    expect(toastAt('a').closest('[inert]')).toBeNull();
  });

  // UI SDK ea96a17d (`toast-attention.test.ts`).
  it('a toast closing under the pointer keeps the stack expanded and paused until it is removed', () => {
    rs.useFakeTimers();
    render(<Region store={store} />);
    add('a');
    add('b');
    add('c');
    fireEvent.pointerEnter(region(), { pointerType: 'mouse' });
    fireEvent.pointerEnter(toastAt('c'), { pointerType: 'mouse' });
    expect(toastEl('a')).toHaveAttribute('data-stack');
    act(() => store.dismiss('c'));
    // The pointer falls through the closing toast, out of the region.
    fireEvent.pointerLeave(toastAt('c'), { pointerType: 'mouse' });
    fireEvent.pointerLeave(region(), { pointerType: 'mouse' });
    expect(toastEl('a')).toHaveAttribute('data-stack');
    expect(toastEl('a')).toHaveAttribute('data-paused');
    act(() => rs.advanceTimersByTime(REMOVE_DELAY));
    expect(toastEl('c')).toBeNull();
    expect(toastEl('a')).not.toHaveAttribute('data-stack');
    expect(toastEl('a')).not.toHaveAttribute('data-paused');
  });

  it('focus from a pointer press neither expands nor pauses, and keyboard focus does', async () => {
    render(<Region store={store} />);
    add('a');
    add('b');
    await act(settle);
    await act(() => click(toastAt('a')));
    expect(toastEl('a')).toHaveFocus();
    expect(toastEl('a')).not.toHaveAttribute('data-stack');
    expect(toastEl('a')).not.toHaveAttribute('data-paused');
    fireEvent.keyDown(document.body, { key: 'Tab' });
    act(() => toastAt('b').focus());
    expect(toastEl('a')).toHaveAttribute('data-stack');
    expect(toastEl('a')).toHaveAttribute('data-paused');
  });

  it('a mouse press in a toast, then the pointer leaving: the timers run again', async () => {
    render(<Region store={store} />);
    add('a');
    add('b');
    await act(settle);
    fireEvent.pointerEnter(region(), { pointerType: 'mouse' });
    await act(() => click(toastAt('a')));
    fireEvent.pointerLeave(region(), { pointerType: 'mouse' });
    expect(toastEl('a')).not.toHaveAttribute('data-paused');
    expect(toastEl('a')).not.toHaveAttribute('data-stack');
  });

  it('Alt+T expands the stack after a pointer press', async () => {
    render(<Region store={store} />);
    add('a');
    add('b');
    await act(settle);
    await act(() => click(toastAt('a')));
    fireEvent.keyDown(document.body, { key: '†', code: 'KeyT', altKey: true });
    await act(settle);
    expect(region()).toHaveFocus();
    expect(toastEl('a')).toHaveAttribute('data-stack');
    expect(toastEl('a')).toHaveAttribute('data-paused');
  });

  it('keyboard focus coming back from a popup expands the stack', async () => {
    render(<Region store={store} />);
    add('a');
    add('b');
    const opener = document.body.appendChild(document.createElement('button'));
    await act(settle);
    await act(() => click(opener));
    fireEvent.keyDown(document.body, { key: 'Escape' });
    act(() => restoreFocus(screen.getByTestId('a--close')));
    expect(toastEl('a')).toHaveAttribute('data-stack');
    opener.remove();
  });

  // UI SDK e086404b.
  it('pauseOnHover={false}: hover expands but the timers run; turning it on while hovered pauses', () => {
    rs.useFakeTimers();
    const { rerender } = render(<Region store={store} pauseOnHover={false} />);
    add('a', { title: 'a' }, 4000);
    add('b', { title: 'b' }, 4000);
    fireEvent.pointerEnter(region(), { pointerType: 'mouse' });
    expect(toastEl('a')).toHaveAttribute('data-stack');
    expect(toastEl('a')).not.toHaveAttribute('data-paused');
    rerender(<Region store={store} pauseOnHover />);
    expect(toastEl('a')).toHaveAttribute('data-paused');
    rerender(<Region store={store} pauseOnHover={false} />);
    expect(toastEl('a')).not.toHaveAttribute('data-paused');
    act(() => rs.advanceTimersByTime(4000));
    expect(store.isVisible('a')).toBe(false);
  });

  it('pauseOnWindowBlur: off by default; on, the window losing focus pauses, and turning it off resumes', () => {
    rs.useFakeTimers();
    const { rerender } = render(<Region store={store} />);
    add('a', { title: 'a' }, 4000);
    act(() => {
      window.dispatchEvent(new FocusEvent('blur'));
      rs.advanceTimersByTime(0);
    });
    expect(toastEl('a')).not.toHaveAttribute('data-paused');
    rerender(<Region store={store} pauseOnWindowBlur />);
    expect(toastEl('a')).toHaveAttribute('data-paused');
    rerender(<Region store={store} pauseOnWindowBlur={false} />);
    expect(toastEl('a')).not.toHaveAttribute('data-paused');
    rerender(<Region store={store} pauseOnWindowBlur />);
    act(() => {
      window.dispatchEvent(new FocusEvent('focus'));
    });
    expect(toastEl('a')).not.toHaveAttribute('data-paused');
  });
});
