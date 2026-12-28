// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// Previewing an option before choosing it: UI SDK's `createPreview` cases, then the slide, which it
// has no unit test for.
import { afterEach, beforeEach, describe, expect, rs, test } from '@rstest/core';

import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import { mount } from '../../testing/mount';
import { defined, ofType } from '../../tests/dom';
import { setAnnouncer } from '../platform/announce';
import { createPreview, type PreviewReason } from './preview';

describe('createPreview', () => {
  type PeekState = { value: string | null; preview: string | null };
  const peek = definePrimitive({
    name: 'peek',
    options: { onPreview: 'callback' },
    state: (_options: { onPreview?: (key: string | null, reason: string) => void }): PeekState => ({
      value: 'light',
      preview: null,
    }),
    api: context => ({
      preview: createPreview<PeekState>(context, {
        key: 'preview',
        slot: 'option',
        value: () => context.store.get().value,
        set: (value, details) => {
          context.options().onPreview?.(value, details.reason);
          context.store.set({ preview: value });
          return true;
        },
        choose: key => {
          context.store.set({ value: key });
          return true;
        },
        disabled: key => key === 'off',
      }),
    }),
    slots: {
      option: { props: slotProps<{ value: string }>({ value: true }) },
    },
  });

  test('shows an option without choosing it, and Enter keeps it', () => {
    const onPreview = rs.fn();
    const instance = peek.create({ onPreview }, 'p');
    instance.api.preview.show('dark', { reason: 'list-navigation' });
    expect(instance.store.get()).toEqual({ value: 'light', preview: 'dark' });
    instance.api.preview.keydown(
      new KeyboardEvent('keydown', { key: 'Enter', cancelable: true }),
      'dark',
    );
    expect(instance.store.get()).toEqual({ value: 'dark', preview: null });
    expect(onPreview.mock.calls.map(call => call[1])).toEqual(['list-navigation', 'item-press']);
  });

  test('Escape puts the page back; the chosen and disabled options preview as nothing', () => {
    const instance = peek.create({}, 'p');
    instance.api.preview.show('dark');
    instance.api.preview.keydown(
      new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }),
      'dark',
    );
    expect(instance.store.get().preview).toBeNull();
    expect(instance.api.preview.show('light')).toBe(false);
    expect(instance.api.preview.show('off')).toBe(false);
  });

  test('screen readers hear only what the keyboard previews', () => {
    const spoken = rs.fn();
    setAnnouncer(spoken);
    try {
      const { preview } = peek.create({}, 'p').api;
      preview.show('dark', { reason: 'item-hover' });
      preview.show('dim');
      preview.clear();
      expect(spoken).not.toHaveBeenCalled();
      preview.show('dark', { reason: 'list-navigation' });
      expect(spoken.mock.calls).toEqual([['Previewing dark. Enter to keep it.', 'polite']]);
    } finally {
      setAnnouncer(undefined);
    }
  });
});

describe('the slide', () => {
  type ThemeState = { value: string; preview: string | null };
  type ThemeOptions = {
    onPreviewChange?: (key: string | null, details: { reason: PreviewReason }) => void;
  };
  const theme = definePrimitive({
    name: 'theme',
    controlled: ['value', 'preview'],
    state: (_options: ThemeOptions): ThemeState => ({ value: 'light', preview: null }),
    api: ctx => {
      const change = createChange(ctx);
      return {
        preview: createPreview<ThemeState>(ctx, {
          key: 'preview',
          slot: 'option',
          value: () => ctx.store.get().value,
          set: (value, details) => change('preview', value, details),
          choose: (key, details) => change('value', key, details),
        }),
      };
    },
    slots: {
      root: {},
      option: {
        props: slotProps<{ value: string }>({ value: true }),
        on: {
          pointerdown: (event, { el, api, key }) =>
            api.preview.pointerdown(event, String(key), ofType(el.parentElement, HTMLElement)),
        },
      },
    },
  });

  let view: ReturnType<typeof setup>;
  // The kit stacks the options in a column, each 200 by 40, from the page's corner.
  const setup = () =>
    mount(
      theme,
      {},
      '<root><option value="light">Light</option><option value="dark">Dark</option><option value="dim">Dim</option></root>',
    );
  const previews = () => view.changes.map(({ key, value, reason }) => [key, value, reason]);

  beforeEach(() => {
    view = setup();
  });
  afterEach(async () => {
    view.unmount();
    // A drag's release arms a click swallower until the next task.
    await new Promise(resolve => setTimeout(resolve));
    rs.restoreAllMocks();
  });

  test('each option the pointer slides over previews, and letting go on one chooses it', async () => {
    await view.drag('option:light', { to: 'option:dim' });
    expect(view.state).toEqual({ value: 'dim', preview: null });
    expect(previews()).toEqual([
      ['preview', 'dim', 'item-hover'],
      ['value', 'dim', 'item-press'],
      ['preview', null, 'item-press'],
    ]);
    expect(view.changes.map(change => change.source)).toEqual(['mouse', 'mouse', 'mouse']);
    expect(view.api.preview.dragging()).toBe(false);
  });

  test('letting go off the options clears the preview and warns about nothing', async () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    await view.drag('option:dark', { by: { x: 0, y: 340 } });
    expect(view.state).toEqual({ value: 'light', preview: null });
    expect(previews()).toEqual([
      ['preview', 'dark', 'item-hover'],
      ['preview', null, 'item-hover'],
    ]);
    expect(warn).not.toHaveBeenCalled();
  });

  test('a slide cut short clears the preview and chooses nothing', () => {
    const option = defined(view.part('option', 'dark'), 'the dark option');
    const press = (type: string) =>
      option.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          cancelable: true,
          clientX: 100,
          clientY: 60,
          isPrimary: true,
          pointerId: 1,
        }),
      );
    press('pointerdown');
    expect(view.state.preview).toBe('dark');
    expect(view.api.preview.dragging()).toBe(true);
    press('pointercancel');
    expect(view.state).toEqual({ value: 'light', preview: null });
  });
});
