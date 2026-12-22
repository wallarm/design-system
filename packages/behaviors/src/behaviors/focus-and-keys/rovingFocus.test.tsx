// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
import { StrictMode, useState } from 'react';
import { describe, expect, it, rs } from '@rstest/core';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import { createParts } from '../../react/createParts';
import { createRovingFocus } from './rovingFocus';

interface ListOptions {
  value?: string | null;
  defaultValue?: string | null;
  orientation?: 'horizontal' | 'vertical' | 'both';
  loop?: boolean;
  skipDisabled?: boolean;
  typeahead?: boolean;
}

// A toolbar of buttons with one tab stop; `value` is the preferred item.
const list = definePrimitive({
  name: 'list',
  state: (options: ListOptions) => ({
    stop: null as string | null,
    value: options.defaultValue ?? null,
  }),
  options: {
    orientation: 'string',
    loop: 'boolean',
    skipDisabled: 'boolean',
    typeahead: 'boolean',
  },
  api: ctx => ({
    roving: createRovingFocus(ctx, {
      key: 'stop',
      orientation: () => ctx.options().orientation ?? 'horizontal',
      loop: () => ctx.options().loop ?? false,
      skipDisabled: ctx.options().skipDisabled,
      preferred: state => state.value,
      typeahead: () => ctx.options().typeahead ?? false,
    }),
  }),
  slots: {
    root: { role: 'toolbar' },
    item: {
      role: 'button',
      focus: 'roving',
      props: slotProps<{ value: string; disabled?: boolean; label?: string; fallback?: string }>({
        value: true,
        disabled: true,
        label: true,
        fallback: true,
      }),
      attrs: (state, view) => ({
        tabIndex: view.api.roving.tabIndex(
          state.stop,
          String(view.key),
          Boolean(view.props.disabled),
        ),
        'aria-disabled': view.props.disabled ? true : undefined,
      }),
      on: { keydown: (event, ctx) => ctx.api.roving.keydown(event) },
      bind: (el, ctx) =>
        ctx.api.roving.register(String(ctx.key), el, {
          disabled: Boolean(ctx.props.disabled),
          label: ctx.props.label,
          fallback: ctx.props.fallback,
        }),
      update: (_el, ctx) =>
        ctx.api.roving.update(String(ctx.key), {
          disabled: Boolean(ctx.props.disabled),
          label: ctx.props.label,
          fallback: ctx.props.fallback,
        }),
    },
  },
});

const { Root, Item } = createParts(list, { root: 'div', item: 'button' });

const button = (name: string) => screen.getByRole('button', { name });
const stops = () => screen.getAllByRole('button').filter(el => el.tabIndex === 0);

function Items({
  disabled = [],
  only,
  fallback = {},
}: {
  disabled?: string[];
  only?: string[];
  fallback?: Record<string, string>;
}) {
  return (only ?? ['a', 'b', 'c']).map(key => (
    <Item key={key} value={key} disabled={disabled.includes(key)} fallback={fallback[key]}>
      {key}
    </Item>
  ));
}

async function press(start: string, keys: string) {
  act(() => button(start).focus());
  await userEvent.keyboard(keys);
  return document.activeElement;
}

describe('createRovingFocus', () => {
  it('exactly one item has tabindex 0 and it is the preferred one', () => {
    render(
      <StrictMode>
        <Root defaultValue='b'>
          <Items />
        </Root>
      </StrictMode>,
    );
    expect(stops()).toEqual([button('b')]);
    expect(button('a')).toHaveAttribute('tabindex', '-1');
  });

  it('ArrowRight/ArrowLeft move in horizontal, Home/End jump', async () => {
    render(
      <Root>
        <Items />
      </Root>,
    );
    expect(await press('a', '{ArrowRight}')).toBe(button('b'));
    expect(stops()).toEqual([button('b')]);
    expect(await press('b', '{ArrowLeft}')).toBe(button('a'));
    expect(await press('a', '{ArrowDown}')).toBe(button('a'));
    expect(await press('a', '{End}')).toBe(button('c'));
    expect(await press('c', '{Home}')).toBe(button('a'));
    expect(stops()).toEqual([button('a')]);
  });

  it('loop wraps at the ends, no loop clamps', async () => {
    const { unmount } = render(
      <Root loop>
        <Items />
      </Root>,
    );
    expect(await press('c', '{ArrowRight}')).toBe(button('a'));
    expect(await press('a', '{ArrowLeft}')).toBe(button('c'));
    unmount();

    render(
      <Root>
        <Items />
      </Root>,
    );
    expect(await press('c', '{ArrowRight}')).toBe(button('c'));
    expect(await press('a', '{ArrowLeft}')).toBe(button('a'));
  });

  it('skips disabled items when skipDisabled', async () => {
    const { unmount } = render(
      <Root>
        <Items disabled={['a', 'b']} />
      </Root>,
    );
    expect(stops()).toEqual([button('c')]);
    expect(await press('c', '{Home}')).toBe(button('c'));
    unmount();

    render(
      <Root skipDisabled={false}>
        <Items disabled={['b']} />
      </Root>,
    );
    expect(await press('a', '{ArrowRight}')).toBe(button('b'));
  });

  it('swaps arrows in rtl', async () => {
    render(
      <div dir='rtl'>
        <Root>
          <Items />
        </Root>
      </div>,
    );
    expect(await press('a', '{ArrowLeft}')).toBe(button('b'));
    expect(await press('b', '{ArrowRight}')).toBe(button('a'));
  });

  it('stop falls back to first enabled when the stop item unmounts', async () => {
    const { rerender } = render(
      <Root>
        <Items disabled={['a']} />
      </Root>,
    );
    await press('b', '{ArrowRight}');
    expect(stops()).toEqual([button('c')]);

    rerender(
      <Root>
        <Items disabled={['a']} only={['a', 'b']} />
      </Root>,
    );
    expect(stops()).toEqual([button('b')]);
  });

  it('does not prevent default when focus stays at a clamped end', () => {
    render(
      <Root>
        <Items />
      </Root>,
    );
    const keydown = (name: string, key: string) => {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
      act(() => {
        button(name).focus();
        button(name).dispatchEvent(event);
      });
      return event.defaultPrevented;
    };
    expect(keydown('c', 'ArrowRight')).toBe(false);
    expect(keydown('c', 'End')).toBe(false);
    expect(keydown('a', 'ArrowLeft')).toBe(false);
    expect(keydown('a', 'Home')).toBe(false);
    expect(keydown('a', 'ArrowRight')).toBe(true);
  });

  it('leaves keys typed in a descendant alone', async () => {
    render(
      <Root>
        <Item value='a'>
          a <input aria-label='field' />
        </Item>
        <Item value='b'>b</Item>
      </Root>,
    );
    act(() => screen.getByRole('textbox', { name: 'field' }).focus());
    await userEvent.keyboard('{ArrowRight}{End}');
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'field' }));
  });

  it('a disabled change moves the stop', () => {
    const { rerender } = render(
      <Root>
        <Items disabled={['a', 'b', 'c']} />
      </Root>,
    );
    expect(stops()).toEqual([]);
    rerender(
      <Root>
        <Items disabled={['a', 'c']} />
      </Root>,
    );
    expect(stops()).toEqual([button('b')]);
    rerender(
      <Root>
        <Items disabled={['b']} />
      </Root>,
    );
    expect(stops()).toEqual([button('a')]);
  });

  it('keys() lists the reachable items in document order, without the disabled ones', () => {
    const instance = list.create({}, 'l1');
    instance.connect();
    const { roving } = instance.api;
    const [a, b, c] = ['a', 'b', 'c'].map(() => document.createElement('button'));
    document.body.append(a as HTMLElement, b as HTMLElement, c as HTMLElement);
    roving.register('c', c as HTMLElement, { disabled: false });
    roving.register('b', b as HTMLElement, { disabled: true });
    roving.register('a', a as HTMLElement, { disabled: false });
    expect(roving.keys()).toEqual(['a', 'c']);
    roving.update('b', { disabled: false });
    expect(roving.keys()).toEqual(['a', 'b', 'c']);
    for (const el of [a, b, c]) el?.remove();
  });

  it('items that join before the group connects take their stop, in document order, on connect', () => {
    const instance = list.create({}, 'l1');
    const { roving } = instance.api;
    const [a, b] = ['a', 'b'].map(() => document.createElement('button'));
    document.body.append(a as HTMLElement, b as HTMLElement);
    roving.register('b', b as HTMLElement, { disabled: false });
    roving.register('a', a as HTMLElement, { disabled: false });
    expect(instance.store.get().stop).toBeNull();
    instance.connect();
    expect(instance.store.get().stop).toBe('a');
    for (const el of [a, b]) el?.remove();
  });

  it('focus() ignores an item that cannot take focus', () => {
    const instance = list.create({}, 'l1');
    instance.connect();
    const { roving } = instance.api;
    const a = document.createElement('button');
    const b = document.createElement('button');
    document.body.append(a, b);
    roving.register('a', a, { disabled: false });
    roving.register('b', b, { disabled: true });
    roving.focus('b');
    expect(instance.store.get().stop).toBe('a');
    expect(document.activeElement).not.toBe(b);
    a.remove();
    b.remove();
  });

  it('follows the preferred item and reads disabled lazily', async () => {
    const { rerender } = render(
      <Root value='a'>
        <Items />
      </Root>,
    );
    rerender(
      <Root value='c'>
        <Items />
      </Root>,
    );
    expect(stops()).toEqual([button('c')]);

    // `a` became disabled after it registered: Home skips it on the next key press.
    rerender(
      <Root value='c'>
        <Items disabled={['a']} />
      </Root>,
    );
    expect(await press('c', '{Home}')).toBe(button('b'));
  });

  it('no tab stop when every item is disabled', () => {
    render(
      <Root>
        <Items disabled={['a', 'b', 'c']} />
      </Root>,
    );
    expect(stops()).toEqual([]);
  });

  it('ignores keydown with modifier keys or during composition', async () => {
    render(
      <Root>
        <Items />
      </Root>,
    );
    expect(await press('a', '{Control>}{ArrowRight}{/Control}')).toBe(button('a'));
    expect(await press('a', '{Alt>}{ArrowRight}{/Alt}')).toBe(button('a'));
    expect(await press('a', '{Meta>}{ArrowRight}{/Meta}')).toBe(button('a'));

    const composing = new KeyboardEvent('keydown', {
      key: 'ArrowRight',
      bubbles: true,
      cancelable: true,
      isComposing: true,
    });
    act(() => {
      button('a').dispatchEvent(composing);
    });
    expect(composing.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(button('a'));
  });
  it('moves focus to the new stop when the focused item unmounts', async () => {
    const { rerender } = render(
      <Root>
        <Items />
      </Root>,
    );
    expect(await press('a', '{ArrowRight}')).toBe(button('b'));
    rerender(
      <Root>
        <Items only={['a', 'c']} />
      </Root>,
    );
    await act(() => Promise.resolve());
    expect(stops()).toEqual([button('a')]);
    expect(document.activeElement).toBe(button('a'));
  });

  // Ours: like an event dragged to another day of a calendar.
  it('keeps focus on an item that remounts elsewhere under the same key', async () => {
    const split = (left: string[], right: string[]) => (
      <Root>
        <div>
          <Items only={left} />
        </div>
        <section>
          <Items only={right} />
        </section>
      </Root>
    );
    const { rerender } = render(split(['a', 'b'], ['c']));
    expect(await press('a', '{ArrowRight}')).toBe(button('b'));
    rerender(split(['a'], ['b', 'c']));
    await act(() => Promise.resolve());
    expect(document.activeElement).toBe(button('b'));
    expect(stops()).toEqual([button('b')]);
  });

  it('moves focus to the fallback when the focused item unmounts', async () => {
    const { rerender } = render(
      <Root>
        <Items fallback={{ b: 'c' }} />
      </Root>,
    );
    expect(await press('a', '{ArrowRight}')).toBe(button('b'));
    rerender(
      <Root>
        <Items only={['a', 'c']} />
      </Root>,
    );
    await act(() => Promise.resolve());
    expect(document.activeElement).toBe(button('c'));
    expect(stops()).toEqual([button('c')]);
  });

  it('falls back to the stop when the fallback unmounts too', async () => {
    const { rerender } = render(
      <Root>
        <Items fallback={{ b: 'c' }} />
      </Root>,
    );
    expect(await press('a', '{ArrowRight}')).toBe(button('b'));
    rerender(
      <Root>
        <Items only={['a']} />
      </Root>,
    );
    await act(() => Promise.resolve());
    expect(document.activeElement).toBe(button('a'));
  });

  it('does not take focus when an unfocused item unmounts', async () => {
    const { rerender } = render(
      <>
        <input aria-label='outside' />
        <Root>
          <Items />
        </Root>
      </>,
    );
    act(() => screen.getByRole('textbox', { name: 'outside' }).focus());
    rerender(
      <>
        <input aria-label='outside' />
        <Root>
          <Items only={['a', 'c']} />
        </Root>
      </>,
    );
    await act(() => Promise.resolve());
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'outside' }));
  });

  it('arrows step from a focused disabled item by its place in the group', async () => {
    const { unmount } = render(
      <Root>
        <Items disabled={['b']} />
      </Root>,
    );
    expect(await press('b', '{ArrowRight}')).toBe(button('c'));
    expect(await press('b', '{ArrowLeft}')).toBe(button('a'));
    expect(await press('b', '{End}')).toBe(button('c'));
    unmount();

    render(
      <Root>
        <Items disabled={['c']} />
      </Root>,
    );
    // Clamped at the end: nothing after `c` to move to.
    expect(await press('c', '{ArrowRight}')).toBe(button('c'));
  });

  it('loops from a focused disabled item at an end', async () => {
    render(
      <Root loop>
        <Items disabled={['c']} />
      </Root>,
    );
    expect(await press('c', '{ArrowRight}')).toBe(button('a'));
  });

  it('an item focused by a click takes the stop, and keeps it once focus leaves', async () => {
    render(
      <>
        <Root defaultValue='a'>
          <Items />
        </Root>
        <input aria-label='outside' />
      </>,
    );
    await userEvent.click(button('c'));
    expect(stops()).toEqual([button('c')]);
    await userEvent.tab();
    await userEvent.tab({ shift: true });
    expect(button('c')).toHaveFocus();
  });

  it('forgets the remembered item when it unregisters', async () => {
    const outside = <input aria-label='outside' />;
    const { rerender } = render(
      <>
        {outside}
        <Root>
          <Items />
        </Root>
      </>,
    );
    await press('a', '{ArrowRight}');
    act(() => screen.getByRole('textbox', { name: 'outside' }).focus());
    rerender(
      <>
        {outside}
        <Root>
          <Items only={['a', 'c']} />
        </Root>
      </>,
    );
    rerender(
      <>
        {outside}
        <Root>
          <Items />
        </Root>
      </>,
    );
    expect(stops()).toEqual([button('a')]);
  });

  it('orders detached items last, by registration order', () => {
    const instance = list.create({}, 'l2');
    instance.connect();
    const { roving } = instance.api;
    const x = document.createElement('button');
    const y = document.createElement('button');
    const z = document.createElement('button');
    roving.register('x', x, { disabled: false });
    roving.register('y', y, { disabled: false });
    expect(instance.store.get().stop).toBe('x');
    document.body.append(z);
    roving.register('z', z, { disabled: false });
    expect(instance.store.get().stop).toBe('z');
    z.remove();
  });

  it('without a stop every enabled item is tabbable until items register (SSR)', () => {
    const html = document.createElement('div');
    html.innerHTML = renderToString(
      <Root>
        <Items disabled={['c']} />
      </Root>,
    );
    const tabbable = [...html.querySelectorAll('button[tabindex="0"]')].map(el => el.textContent);
    expect(tabbable).toEqual(['a', 'b']);

    render(
      <Root>
        <Items disabled={['c']} />
      </Root>,
    );
    expect(stops()).toEqual([button('a')]);
  });
  it('recovers focus when the focused item was removed before it unregistered', async () => {
    const instance = list.create({}, 'l3');
    instance.connect();
    const { roving } = instance.api;
    const a = document.createElement('button');
    const b = document.createElement('button');
    document.body.append(a, b);
    roving.register('a', a, { disabled: false });
    const cleanupB = roving.register('b', b, { disabled: false });
    roving.focus('b');
    b.remove();
    expect(document.activeElement).toBe(document.body);
    cleanupB();
    await Promise.resolve();
    expect(document.activeElement).toBe(a);
    a.remove();
  });

  it('ArrowDown skips a hidden toolbar button', async () => {
    render(
      <Root orientation='vertical'>
        <Items only={['a', 'b', 'c', 'd']} />
      </Root>,
    );
    button('b').setAttribute('hidden', '');
    expect(await press('a', '{ArrowDown}')).toBe(button('c'));
    expect(await press('c', '{ArrowUp}')).toBe(button('a'));
  });

  it('End, Home and typeahead skip a button inside [inert]', async () => {
    render(
      <Root typeahead>
        <Items only={['a', 'b', 'c', 'd']} />
      </Root>,
    );
    button('a').setAttribute('inert', '');
    button('d').setAttribute('inert', '');
    expect(await press('b', '{End}')).toBe(button('c'));
    expect(await press('c', '{Home}')).toBe(button('b'));
    expect(await press('b', 'd')).toBe(button('b'));
  });

  describe('typeahead', () => {
    const fruits = ['apple', 'banana', 'blueberry', 'cherry'];
    function Fruits({ disabled = [] }: { disabled?: string[] }) {
      return fruits.map(key => (
        <Item key={key} value={key} disabled={disabled.includes(key)}>
          {key}
        </Item>
      ));
    }

    it('typing "b" focuses the next item starting with b', async () => {
      render(
        <Root typeahead>
          <Fruits />
        </Root>,
      );
      expect(await press('apple', 'b')).toBe(button('banana'));
      expect(stops()).toEqual([button('banana')]);
      expect(await press('banana', 'b')).toBe(button('blueberry'));
    });

    it('typeahead skips disabled', async () => {
      render(
        <Root typeahead>
          <Fruits disabled={['banana']} />
        </Root>,
      );
      expect(await press('apple', 'b')).toBe(button('blueberry'));
    });

    it('typeahead off by default', async () => {
      render(
        <Root>
          <Fruits />
        </Root>,
      );
      expect(await press('apple', 'b')).toBe(button('apple'));
    });

    it('matches a registered label over the text', async () => {
      render(
        <Root typeahead>
          <Item value='a'>a</Item>
          <Item value='z' label='zebra'>
            icon
          </Item>
        </Root>,
      );
      expect(await press('a', 'z')).toBe(button('icon'));
    });

    it('prevents default only for a key the search used', () => {
      render(
        <Root typeahead>
          <Fruits />
        </Root>,
      );
      const keydown = (key: string) => {
        const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
        act(() => button('apple').dispatchEvent(event));
        return event.defaultPrevented;
      };
      act(() => button('apple').focus());
      expect(keydown(' ')).toBe(false);
      expect(keydown('c')).toBe(true);
      expect(keydown('x')).toBe(false);
    });
  });

  describe('custom move', () => {
    // UI SDK (roving-focus.ts) bails only on Alt: Ctrl and ⌘ keys go to a custom `move`.
    const jump = definePrimitive({
      name: 'jump',
      state: () => ({ stop: null as string | null }),
      api: ctx => ({
        roving: createRovingFocus(ctx, {
          key: 'stop',
          // Ignores modifiers, so only the Alt bail keeps Alt+→ from jumping.
          move: (event, { items }) => (event.key === 'ArrowRight' ? items.at(-1)?.key : undefined),
        }),
      }),
      slots: {
        root: { role: 'toolbar' },
        item: {
          role: 'button',
          focus: 'roving',
          props: slotProps<{ value: string }>({ value: true }),
          attrs: (state, view) => ({
            tabIndex: view.api.roving.tabIndex(state.stop, String(view.key)),
          }),
          on: { keydown: (event, ctx) => ctx.api.roving.keydown(event) },
          bind: (el, ctx) => ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
        },
      },
    });
    const Jump = createParts(jump, { root: 'div', item: 'button' });

    it('hands Ctrl keys to `move`; Alt stays ignored', async () => {
      render(
        <Jump.Root>
          {['a', 'b', 'c'].map(key => (
            <Jump.Item key={key} value={key}>
              {key}
            </Jump.Item>
          ))}
        </Jump.Root>,
      );
      expect(await press('a', '{Alt>}{ArrowRight}{/Alt}')).toBe(button('a'));
      expect(await press('a', '{Control>}{ArrowRight}{/Control}')).toBe(button('c'));
    });

    it('without `move`, Ctrl and ⌘ arrows stay ignored', async () => {
      render(
        <Root>
          <Items />
        </Root>,
      );
      expect(await press('a', '{Control>}{ArrowRight}{/Control}')).toBe(button('a'));
      expect(await press('a', '{Meta>}{ArrowRight}{/Meta}')).toBe(button('a'));
    });
  });

  // R173: a calendar's move to a day of the next month, which mounts after the press.
  describe('custom move to a key that mounts later', () => {
    interface PageOptions {
      // Called by `move` for a key on another page, like a calendar turning its month.
      onPage?: (page: number) => void;
      onReveal?: (key: string) => void;
    }
    // The last group's api, for `focus()`.
    let pagedApi: { roving: ReturnType<typeof createRovingFocus> } | undefined;
    const pageOf = (key: string) => Number(key.split('-')[0]);
    const dayOf = (key: string) => Number(key.split('-')[1]);
    const paged = definePrimitive({
      name: 'paged',
      state: (_options: PageOptions) => ({ stop: null as string | null }),
      options: { onPage: 'callback', onReveal: 'callback' },
      api: ctx => {
        pagedApi = {
          roving: createRovingFocus(ctx, {
            key: 'stop',
            reveal: key => ctx.options().onReveal?.(key),
            // → past the last day goes to day 0 of the next page, ← before day 0 to day 30 of the
            // previous one; ↓ to day 1 of page 9 (no page turn).
            move: (event, { from, items }) => {
              const page = pageOf(from.key);
              if (event.key === 'ArrowDown') return '9-1';
              if (event.key === 'Home') return items[0]?.key;
              const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
              if (step === undefined) return undefined;
              const next = `${page}-${dayOf(from.key) + step}`;
              if (items.some(item => item.key === next)) return next;
              ctx.options().onPage?.(page + step);
              return step > 0 ? `${page + 1}-0` : `${page - 1}-30`;
            },
          }),
        };
        return pagedApi;
      },
      slots: {
        root: { role: 'grid' },
        item: {
          role: 'button',
          focus: 'roving',
          props: slotProps<{ value: string }>({ value: true }),
          attrs: (state, view) => ({
            tabIndex: view.api.roving.tabIndex(state.stop, String(view.key)),
          }),
          on: { keydown: (event, ctx) => ctx.api.roving.keydown(event) },
          bind: (el, ctx) => ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
        },
      },
    });
    const Paged = createParts(paged, { root: 'div', item: 'button' });
    const flush = () => act(() => Promise.resolve());

    function Page({
      page,
      keys = Array.from({ length: 31 }, (_, day) => `${page}-${day}`),
      onPage,
      onReveal,
    }: {
      page?: number;
      keys?: string[];
      onPage?: (page: number) => void;
      onReveal?: (key: string) => void;
    }) {
      return (
        <Paged.Root onPage={onPage} onReveal={onReveal}>
          {keys.map(key => (
            <Paged.Item key={key} value={key}>
              {key}
            </Paged.Item>
          ))}
        </Paged.Root>
      );
    }
    // Turns its page from inside `move`, so the old items unmount in the commit the new ones mount.
    function Calendar() {
      const [page, setPage] = useState(0);
      return <Page page={page} onPage={setPage} />;
    }

    it('focuses a target that mounts in the commit that unmounts every old item, once', async () => {
      render(<Calendar />);
      act(() => button('0-30').focus());
      const focused: string[] = [];
      const onFocusIn = (event: FocusEvent) =>
        focused.push(String(event.target && (event.target as Element).textContent));
      document.addEventListener('focusin', onFocusIn);
      try {
        await userEvent.keyboard('{ArrowRight}');
        await flush();
        expect(document.activeElement).toBe(button('1-0'));
        // Back to the last day: the stop is the target, not a first item recomputed when the old
        // items left (which the forward move can't tell apart).
        await userEvent.keyboard('{ArrowLeft}');
        await flush();
      } finally {
        document.removeEventListener('focusin', onFocusIn);
      }
      expect(document.activeElement).toBe(button('0-30'));
      expect(stops()).toEqual([button('0-30')]);
      expect(focused).toEqual(['1-0', '0-30']);
    });

    it('moves the stop at once and focuses the target when it registers later', async () => {
      const view = render(<Page page={0} />);
      act(() => button('0-3').focus());
      await userEvent.keyboard('{ArrowDown}');
      // Not mounted yet: focus stays, the stop already moved (no item holds it).
      expect(document.activeElement).toBe(button('0-3'));
      expect(stops()).toEqual([]);
      view.rerender(<Page page={9} />);
      await flush();
      expect(document.activeElement).toBe(button('9-1'));
      expect(stops()).toEqual([button('9-1')]);
    });

    it('does not take focus back when focus moved elsewhere before the target registered', async () => {
      const view = render(
        <>
          <Page page={0} />
          <input aria-label='outside' />
        </>,
      );
      act(() => button('0-3').focus());
      await userEvent.keyboard('{ArrowDown}');
      const outside = screen.getByRole('textbox', { name: 'outside' });
      act(() => outside.focus());
      // UI SDK 551f0d46: the move is given up and the stop goes back to the item it left.
      expect(stops()).toEqual([button('0-3')]);
      view.rerender(
        <>
          <Page page={9} />
          <input aria-label='outside' />
        </>,
      );
      await flush();
      expect(document.activeElement).toBe(outside);
    });

    // UI SDK 551f0d46 (roving-reveal.test.ts): a waiting move is given up once the person moves on.
    it('reveal runs with the key that is not mounted', async () => {
      const onReveal = rs.fn();
      render(<Page page={0} onReveal={onReveal} />);
      act(() => button('0-3').focus());
      await userEvent.keyboard('{ArrowDown}');
      expect(onReveal).toHaveBeenLastCalledWith('9-1');
    });

    it('focus leaving the item for the page gives the move up', async () => {
      const view = render(<Page page={0} />);
      act(() => button('0-3').focus());
      await userEvent.keyboard('{ArrowDown}');
      await act(() => new Promise(resolve => setTimeout(resolve)));
      act(() => button('0-3').blur());
      await flush();
      expect(stops()).toEqual([button('0-3')]);
      view.rerender(<Page keys={['0-3', '9-1']} />);
      await flush();
      expect(document.activeElement).toBe(document.body);
    });

    // UI SDK c761da9f: a day shown again outside the next month, moved by the render the move
    // starts, is blurred but stays in the page.
    it("an item the move's own render blurs and keeps still hands focus to the item it waits for", async () => {
      const view = render(<Page page={0} />);
      act(() => button('0-3').focus());
      // Not userEvent: its key press waits a macrotask, after which a blur does count.
      fireEvent.keyDown(button('0-3'), { key: 'ArrowDown' });
      act(() => button('0-3').blur());
      view.rerender(<Page keys={['0-3', '9-1']} />);
      await flush();
      expect(document.activeElement).toBe(button('9-1'));
      expect(stops()).toEqual([button('9-1')]);
    });

    it('a newer key press that stays on the item gives the waiting move up', async () => {
      const view = render(<Page page={0} />);
      act(() => button('0-3').focus());
      await userEvent.keyboard('{ArrowDown}{Home}');
      expect(document.activeElement).toBe(button('0-0'));
      view.rerender(<Page keys={[...Array.from({ length: 31 }, (_, day) => `0-${day}`), '9-1']} />);
      await flush();
      expect(document.activeElement).toBe(button('0-0'));
      expect(stops()).toEqual([button('0-0')]);
    });

    it('focus() while a move waits gives the move up', async () => {
      const view = render(<Page page={0} />);
      act(() => button('0-3').focus());
      await userEvent.keyboard('{ArrowDown}');
      act(() => {
        pagedApi?.roving.focus('0-3');
      });
      view.rerender(<Page keys={['0-3', '9-1']} />);
      await flush();
      expect(document.activeElement).toBe(button('0-3'));
    });

    it('focus landing on another item while a move waits keeps the stop there', async () => {
      const view = render(<Page page={0} />);
      act(() => button('0-3').focus());
      await userEvent.keyboard('{ArrowDown}');
      act(() => button('0-2').focus());
      view.rerender(<Page keys={['0-2', '0-3', '9-1']} />);
      await flush();
      expect(document.activeElement).toBe(button('0-2'));
      expect(stops()).toEqual([button('0-2')]);
    });

    it.each([
      ['a press', () => document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))],
      [
        'a key',
        () =>
          document.body.dispatchEvent(
            new KeyboardEvent('keydown', { key: 'PageDown', bubbles: true }),
          ),
      ],
    ])(
      '%s on the page after the item focus left is removed gives the move up',
      async (_, pressPage) => {
        const view = render(<Page page={0} />);
        act(() => button('0-3').focus());
        await userEvent.keyboard('{ArrowDown}');
        view.rerender(<Page keys={['0-4']} />);
        await flush();
        expect(document.activeElement).toBe(document.body);
        act(() => {
          pressPage();
        });
        view.rerender(<Page keys={['0-4', '9-1']} />);
        await flush();
        expect(document.activeElement).toBe(document.body);
      },
    );

    it('an unmounted group stops waiting and leaves focus alone', async () => {
      const removed = rs.spyOn(document, 'removeEventListener');
      const view = render(<Page page={0} />);
      act(() => button('0-3').focus());
      await userEvent.keyboard('{ArrowDown}');
      view.unmount();
      expect(removed).toHaveBeenCalledWith('focusin', expect.any(Function), true);
      removed.mockRestore();
    });

    it('a StrictMode double register focuses the target once', async () => {
      const view = render(
        <StrictMode>
          <Page page={0} />
        </StrictMode>,
      );
      act(() => button('0-3').focus());
      await userEvent.keyboard('{ArrowDown}');
      const focusSpy = rs.fn();
      document.addEventListener('focusin', focusSpy);
      view.rerender(
        <StrictMode>
          <Page page={9} />
        </StrictMode>,
      );
      await flush();
      await flush();
      document.removeEventListener('focusin', focusSpy);
      expect(document.activeElement).toBe(button('9-1'));
      expect(focusSpy).toHaveBeenCalledTimes(1);
    });

    it('a second move before the mount replaces the pending key', async () => {
      // A page whose 0-30 → goes to 1-0 (unmounted, no page turn here), then ↓ to 9-1.
      const page = render(<Page page={0} />);
      act(() => button('0-30').focus());
      await userEvent.keyboard('{ArrowRight}{ArrowDown}');
      page.rerender(<Page keys={['1-0', '9-1']} />);
      await flush();
      expect(document.activeElement).toBe(button('9-1'));
      expect(stops()).toEqual([button('9-1')]);
    });

    it('a mounted target takes the existing path: focus moves in the press', async () => {
      render(<Page page={0} />);
      act(() => button('0-3').focus());
      await userEvent.keyboard('{ArrowRight}');
      expect(document.activeElement).toBe(button('0-4'));
      await userEvent.keyboard('{Home}');
      expect(document.activeElement).toBe(button('0-0'));
      expect(stops()).toEqual([button('0-0')]);
    });
  });

  describe('data mode', () => {
    type Datum = { key: string; disabled?: boolean; label?: string };
    interface DataOptions {
      items?: readonly Datum[];
      page?: number;
      onReveal?: (key: string, index: number) => void;
    }
    const data = definePrimitive({
      name: 'data',
      state: (_options: DataOptions) => ({ stop: null as string | null }),
      options: { items: 'value', page: 'number', onReveal: 'callback' },
      api: ctx => ({
        roving: createRovingFocus(ctx, {
          key: 'stop',
          typeahead: () => true,
          items: () => ctx.options().items,
          page: ctx.options().page,
          reveal: (key, details) => ctx.options().onReveal?.(key, details.index),
        }),
      }),
      slots: {
        root: { role: 'toolbar' },
        item: {
          role: 'button',
          focus: 'roving',
          props: slotProps<{ value: string }>({ value: true }),
          attrs: (state, view) => ({
            tabIndex: view.api.roving.tabIndex(state.stop, String(view.key)),
          }),
          on: { keydown: (event, ctx) => ctx.api.roving.keydown(event) },
          bind: (el, ctx) => ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
        },
      },
    });
    const Data = createParts(data, { root: 'div', item: 'button' });
    const ROWS: Datum[] = Array.from({ length: 100 }, (_, i) => ({
      key: `row-${i}`,
      label: `Row ${i}`,
    }));
    const flush = () => act(() => Promise.resolve());

    function Window({ from = 0, to = 10, ...props }: DataOptions & { from?: number; to?: number }) {
      const rows = props.items ?? ROWS;
      return (
        <Data.Root items={rows} {...props}>
          {rows.slice(from, to).map(row => (
            <Data.Item key={row.key} value={row.key}>
              {row.key}
            </Data.Item>
          ))}
        </Data.Root>
      );
    }

    it('End moves to the last data key and focuses it once it registers', async () => {
      const onReveal = rs.fn();
      const view = render(<Window onReveal={onReveal} />);
      await press('row-0', '{End}');
      expect(onReveal).toHaveBeenLastCalledWith('row-99', 99);
      expect(document.activeElement).toBe(button('row-0'));
      view.rerender(<Window onReveal={onReveal} from={90} to={100} />);
      await flush();
      expect(document.activeElement).toBe(button('row-99'));
      expect(stops()).toEqual([button('row-99')]);
    });

    it('typeahead reaches an unmounted key by its data label', async () => {
      const onReveal = rs.fn();
      const view = render(<Window onReveal={onReveal} />);
      await press('row-0', 'Row 42');
      expect(onReveal).toHaveBeenLastCalledWith('row-42', 42);
      view.rerender(<Window onReveal={onReveal} from={40} to={50} />);
      await flush();
      expect(document.activeElement).toBe(button('row-42'));
    });

    it('page steps by 10 only when the option is set', async () => {
      render(<Window page={10} to={30} />);
      expect(await press('row-3', '{PageDown}')).toBe(button('row-13'));
      expect(await press('row-13', '{PageUp}{PageUp}')).toBe(button('row-0'));
      cleanup();
      // A Tabs-style group without `page` leaves the key alone.
      render(
        <Root>
          <Items />
        </Root>,
      );
      expect(await press('a', '{PageDown}')).toBe(button('a'));
    });

    it('register and unregister do not resort in data mode', async () => {
      const spy = rs.spyOn(Node.prototype, 'compareDocumentPosition');
      try {
        const view = render(<Window to={50} />);
        view.rerender(<Window from={50} to={100} />);
        view.unmount();
        expect(spy).toHaveBeenCalledTimes(0);
      } finally {
        spy.mockRestore();
      }
    });

    it('new data moves the stop off a key it dropped, with no key press', () => {
      const view = render(<Window />);
      expect(stops()).toEqual([button('row-0')]);
      view.rerender(<Window items={ROWS.slice(1)} />);
      expect(stops()).toEqual([button('row-1')]);
    });

    it('a pointer press on a row keeps focus there while the stop is not mounted', async () => {
      const onReveal = rs.fn();
      const view = render(<Window onReveal={onReveal} />);
      await press('row-0', '{End}');
      // Focus leaves the group; the stop, row-99, stays unmounted.
      act(() => button('row-0').blur());
      view.rerender(<Window onReveal={onReveal} from={0} to={10} />);
      await userEvent.click(button('row-4'));
      expect(document.activeElement).toBe(button('row-4'));
      expect(onReveal).toHaveBeenCalledTimes(1);
    });

    it('a focused row that unmounts while in the data does not move focus; one removed from the data falls back', async () => {
      const view = render(<Window />);
      act(() => button('row-5').focus());
      view.rerender(<Window from={20} to={30} />);
      await flush();
      expect(document.activeElement).toBe(document.body);
      view.rerender(<Window />);
      act(() => button('row-5').focus());
      const left = ROWS.filter(row => row.key !== 'row-5');
      view.rerender(<Window items={left} />);
      await flush();
      expect(document.activeElement).toBe(button('row-0'));
    });

    // UI SDK 551f0d46: a move to a row scrolled in later is given up once the person moves on.
    it('a press on the page after the focused row scrolled out gives the waiting move up', async () => {
      const view = render(<Window />);
      await press('row-0', '{End}');
      view.rerender(<Window from={40} to={50} />);
      await flush();
      expect(document.activeElement).toBe(document.body);
      act(() => {
        document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
      });
      view.rerender(<Window from={90} to={100} />);
      await flush();
      expect(document.activeElement).toBe(document.body);
    });

    it('a focused row removed from the data reveals an unmounted new stop and focuses it once it mounts', async () => {
      const onReveal = rs.fn();
      const view = render(<Window onReveal={onReveal} from={40} to={60} />);
      expect(await press('row-49', '{ArrowDown}')).toBe(button('row-50'));
      const left = ROWS.filter(row => row.key !== 'row-50');
      // The stop goes back to row-0, whose row is scrolled out.
      view.rerender(<Window items={left} onReveal={onReveal} from={40} to={59} />);
      await flush();
      expect(onReveal).toHaveBeenLastCalledWith('row-0', 0);
      view.rerender(<Window items={left} onReveal={onReveal} from={0} to={10} />);
      await flush();
      expect(document.activeElement).toBe(button('row-0'));
    });
  });
});
