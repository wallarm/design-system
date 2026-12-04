// The behavior every framework adapter owes the kernel, as one suite. Framework-agnostic: an
// adapter test renders the two contract primitives below with its own parts and calls
// `adapterContract`; the scenarios only touch the DOM. No React here.
import { afterEach, beforeEach, describe, expect, it } from '@rstest/core';
import { createRovingFocus } from '../behaviors/rovingFocus';
import { createChange } from '../kernel/createChange';
import { definePrimitive, slotProps } from '../kernel/definePrimitive';
import type { ChangeDetails } from '../kernel/types';
import { checkPattern, type PatternOptions } from '../testing/checkPattern';

/** `connect:<id>` / `disconnect:<id>`, in order, from every contract primitive instance. */
const connections: string[] = [];

export interface ContractToggleOptions {
  pressed?: boolean;
  defaultPressed?: boolean;
  onPressedChange?(pressed: boolean, details: ChangeDetails): void;
  /** A non-state option: listed in `options`, so it never reaches the DOM. */
  mode?: 'a' | 'b';
}

/** A pressable root (`aria-pressed`) with keyed items. */
export const contractToggle = definePrimitive({
  name: 'contract-toggle',
  state: (options: ContractToggleOptions) => ({ pressed: options.defaultPressed ?? false }),
  controlled: ['pressed'],
  options: { mode: 'string', pressed: 'boolean' },
  api: ctx => {
    const change = createChange(ctx);
    ctx.onConnect(() => {
      connections.push(`connect:${ctx.id}`);
      return () => connections.push(`disconnect:${ctx.id}`);
    });
    return {
      toggle: (event?: Event) =>
        change('pressed', !ctx.store.get().pressed, { reason: 'press', event }),
    };
  },
  slots: {
    root: {
      role: 'button',
      focus: 'native',
      attrs: state => ({ 'aria-pressed': state.pressed }),
      press: (ctx, event) => ctx.api.toggle(event),
    },
    item: {
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => ({ 'data-on': state.pressed ? '' : undefined, 'data-key': view.key }),
    },
  },
});

export interface ContractListOptions {
  loop?: boolean;
  disabled?: boolean;
}

/** A horizontal toolbar of items with one roving tab stop; disabled items are skipped. */
export const contractList = definePrimitive({
  name: 'contract-list',
  state: (_options: ContractListOptions) => ({ stop: null as string | null, disabled: false }),
  sync: options => ({ disabled: options.disabled ?? false }),
  options: { loop: 'boolean', disabled: 'boolean' },
  api: ctx => ({
    roving: createRovingFocus(ctx, {
      key: 'stop',
      orientation: () => 'horizontal',
      loop: () => ctx.options().loop ?? false,
    }),
  }),
  slots: {
    root: {
      role: 'toolbar',
      attrs: () => ({ 'aria-orientation': 'horizontal' }),
    },
    item: {
      focus: 'roving',
      props: slotProps<{ value: string; disabled?: boolean }>({ value: true, disabled: true }),
      attrs: (state, view) => ({
        tabIndex: view.api.roving.tabIndex(state.stop, String(view.key), view.props.disabled),
        disabled: view.props.disabled ? true : undefined,
      }),
      on: { keydown: (event, ctx) => ctx.api.roving.keydown(event) },
      bind: (el, ctx) =>
        ctx.api.roving.register(String(ctx.key), el, {
          disabled: ctx.store.get().disabled || Boolean(ctx.props.disabled),
        }),
      update: (_el, ctx) =>
        ctx.api.roving.update(String(ctx.key), {
          disabled: ctx.store.get().disabled || Boolean(ctx.props.disabled),
        }),
    },
  },
});

export type ContractFixture = 'toggle' | 'list';

/**
 * Framework-neutral props for either fixture; the adapter maps them onto its parts. Root: the
 * options, `testId` (its `data-testid`), `attrs` (spread on it) and `onClick` (the consumer's,
 * given the native event). `items` render as item parts; `hidden` hides the tree the way the
 * framework keeps an instance alive while off screen (React: `<Activity mode="hidden">`).
 */
export interface ContractProps extends ContractToggleOptions, ContractListOptions {
  testId?: string;
  attrs?: Record<string, string>;
  onClick?(event: Event): void;
  items?: { value: string; disabled?: boolean }[];
  hidden?: boolean;
}

export interface Mounted {
  container: HTMLElement;
  rerender(props: ContractProps): void;
  /** Unmounts and removes the container. */
  unmount(): void;
}

export interface ContractAdapter {
  name: string;
  /**
   * Mounts `fixture` with `props`. The scenarios assume this markup: the toggle root is a
   * `<button>` and its items render no text; list items are `<button>`s whose text is their
   * `value`; `hidden` is a keep-alive hide (the same instance disconnects, then reconnects).
   */
  render(fixture: ContractFixture, props: ContractProps): Mounted;
  /** Wraps every event and focus move (React: Testing Library's `act`). */
  act?: PatternOptions['act'];
}

const items = (...values: string[]) => values.map(value => ({ value }));

/** Registers the contract suite for `adapter` with `@rstest/core`. */
export function adapterContract(adapter: ContractAdapter) {
  const act = adapter.act ?? (fn => fn());
  let mounts: Mounted[] = [];
  const mount = (fixture: ContractFixture, props: ContractProps) => {
    const mounted = adapter.render(fixture, props);
    mounts.push(mounted);
    return mounted;
  };
  // Runs `fn`, then lets what it scheduled (microtasks, a timer turn) settle.
  const run = (fn?: () => void) =>
    act(async () => {
      fn?.();
      await new Promise(resolve => setTimeout(resolve, 0));
    });
  const byTestId = (root: ParentNode, id: string) => {
    const el = root.querySelector<HTMLElement>(`[data-testid="${id}"]`);
    if (!el) throw new Error(`no [data-testid="${id}"]`);
    return el;
  };
  const press = (el: HTMLElement) => run(() => el.click());
  const key = (key: string) =>
    run(() =>
      document.activeElement?.dispatchEvent(
        new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
      ),
    );
  const stops = (root: HTMLElement) =>
    [...root.querySelectorAll<HTMLElement>('[data-slot="contract-list-item"]')]
      .filter(el => el.tabIndex === 0)
      .map(el => el.textContent);

  describe(`adapter contract (${adapter.name})`, () => {
    beforeEach(() => {
      connections.length = 0;
    });
    afterEach(() => {
      for (const mounted of mounts) mounted.unmount();
      mounts = [];
    });

    it('renders data-slot, the role, slot attrs and consumer attrs on the part', () => {
      const { container } = mount('toggle', {
        testId: 't',
        attrs: { 'data-analytics-id': 'cta', 'aria-label': 'Bold' },
        items: items('a'),
      });
      const root = byTestId(container, 't');
      expect(root.tagName).toBe('BUTTON');
      expect(root.getAttribute('data-slot')).toBe('contract-toggle');
      expect(root.getAttribute('role')).toBe('button');
      expect(root.getAttribute('aria-pressed')).toBe('false');
      expect(root.getAttribute('data-analytics-id')).toBe('cta');
      expect(root.getAttribute('aria-label')).toBe('Bold');
      expect(byTestId(container, 't--item').getAttribute('data-slot')).toBe('contract-toggle-item');
      expect(byTestId(container, 't--item').getAttribute('data-key')).toBe('a');
    });

    it('cascades data-testid from the root to every part, and renders none without one', () => {
      const { container } = mount('list', { testId: 'l', items: items('a', 'b') });
      expect(container.querySelectorAll('[data-testid="l--item"]')).toHaveLength(2);
      const bare = mount('toggle', { items: items('a') }).container;
      expect(bare.querySelector('[data-testid]')).toBeNull();
    });

    it('keeps options and part inputs off the DOM', () => {
      const { container } = mount('toggle', {
        testId: 't',
        defaultPressed: false,
        mode: 'a',
        onPressedChange: () => undefined,
        items: items('a'),
      });
      const root = byTestId(container, 't');
      for (const attr of ['mode', 'pressed', 'defaultpressed', 'onpressedchange', 'ids']) {
        expect(root.hasAttribute(attr)).toBe(false);
      }
      expect(byTestId(container, 't--item').hasAttribute('value')).toBe(false);
    });

    it('uncontrolled: a press changes state and reports it', async () => {
      const changes: boolean[] = [];
      const { container } = mount('toggle', {
        testId: 't',
        onPressedChange: pressed => changes.push(pressed),
      });
      await press(byTestId(container, 't'));
      expect(byTestId(container, 't').getAttribute('aria-pressed')).toBe('true');
      expect(changes).toEqual([true]);
    });

    it('controlled: a press only reports; the state follows the prop', async () => {
      const changes: boolean[] = [];
      const props: ContractProps = {
        testId: 't',
        pressed: false,
        onPressedChange: pressed => changes.push(pressed),
      };
      const mounted = mount('toggle', props);
      await press(byTestId(mounted.container, 't'));
      expect(changes).toEqual([true]);
      expect(byTestId(mounted.container, 't').getAttribute('aria-pressed')).toBe('false');
      await act(async () => mounted.rerender({ ...props, pressed: true }));
      expect(byTestId(mounted.container, 't').getAttribute('aria-pressed')).toBe('true');
    });

    it('runs the consumer handler first; its preventDefault skips the built-in one', async () => {
      const order: string[] = [];
      let prevent = false;
      const props: ContractProps = {
        testId: 't',
        onClick: event => {
          order.push('consumer');
          if (prevent) event.preventDefault();
        },
        onPressedChange: () => order.push('change'),
      };
      const { container } = mount('toggle', props);
      await press(byTestId(container, 't'));
      expect(order).toEqual(['consumer', 'change']);
      prevent = true;
      await press(byTestId(container, 't'));
      expect(order).toEqual(['consumer', 'change', 'consumer']);
      expect(byTestId(container, 't').getAttribute('aria-pressed')).toBe('true');
    });

    it('roving: one tab stop that arrows move, skipping disabled items', async () => {
      const { container } = mount('list', {
        testId: 'l',
        items: [{ value: 'a' }, { value: 'b', disabled: true }, { value: 'c' }],
      });
      await run();
      expect(stops(container)).toEqual(['a']);
      const [a, , c] = container.querySelectorAll<HTMLElement>('[data-testid="l--item"]');
      await run(() => a?.focus());
      await key('ArrowRight');
      expect(document.activeElement).toBe(c);
      expect(stops(container)).toEqual(['c']);
      await key('ArrowRight');
      expect(document.activeElement).toBe(c);
    });

    it('roving: removing the focused item moves focus to the new stop', async () => {
      const props: ContractProps = { testId: 'l', items: items('a', 'b', 'c') };
      const mounted = mount('list', props);
      const a = mounted.container.querySelector<HTMLElement>('[data-testid="l--item"]');
      await run(() => a?.focus());
      await key('ArrowRight');
      expect(stops(mounted.container)).toEqual(['b']);
      expect(document.activeElement?.textContent).toBe('b');
      await run(() => mounted.rerender({ ...props, items: items('a', 'c') }));
      expect(stops(mounted.container)).toHaveLength(1);
      expect(document.activeElement?.getAttribute('data-testid')).toBe('l--item');
      expect(document.activeElement?.textContent).toBe(stops(mounted.container)[0]);
      // Mounting it again keeps a single stop.
      await run(() => mounted.rerender(props));
      expect(stops(mounted.container)).toHaveLength(1);
    });

    it("parts' `update` sees the options of the same commit", async () => {
      const props: ContractProps = { testId: 'l', disabled: true, items: items('a', 'b') };
      const mounted = mount('list', props);
      await run();
      // 'c' binds in the commit that enables the list, so its `bind` reads the options before it.
      await run(() => mounted.rerender({ ...props, disabled: false, items: items('c', 'a', 'b') }));
      expect(stops(mounted.container)).toEqual(['c']);
    });

    it('passes checkPattern toolbar', async () => {
      const { container } = mount('list', { testId: 'l', items: items('a', 'b', 'c') });
      await run();
      await checkPattern(byTestId(container, 'l'), 'toolbar', { act });
    });

    it('disconnects while hidden and connects the same instance again', async () => {
      const props: ContractProps = { testId: 't' };
      const mounted = mount('toggle', props);
      await run();
      expect(connections).toHaveLength(1);
      const [connected] = connections;
      const id = connected?.slice('connect:'.length);
      await press(byTestId(mounted.container, 't'));
      await run(() => mounted.rerender({ ...props, hidden: true }));
      expect(connections).toEqual([`connect:${id}`, `disconnect:${id}`]);
      await run(() => mounted.rerender(props));
      expect(connections).toEqual([`connect:${id}`, `disconnect:${id}`, `connect:${id}`]);
      // Same instance: its uncontrolled state survived.
      expect(byTestId(mounted.container, 't').getAttribute('aria-pressed')).toBe('true');
      mounted.unmount();
      mounts = mounts.filter(other => other !== mounted);
      expect(connections.at(-1)).toBe(`disconnect:${id}`);
    });
  });
}
