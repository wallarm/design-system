// The behavior every framework adapter owes the kernel, as one suite. Framework-agnostic: an
// adapter test renders the two contract primitives below with its own parts and calls
// `adapterContract`; the scenarios only touch the DOM. No React here.
import { afterEach, beforeEach, describe, expect, it } from '@rstest/core';

import { createRovingFocus } from '../behaviors/focus-and-keys/rovingFocus';
import { createChange } from '../kernel/createChange';
import { definePrimitive, type Primitive, slotProps } from '../kernel/definePrimitive';
import type { ChangeDetails } from '../kernel/types';
import { autocomplete } from '../primitives/autocomplete/autocompletePrimitive';
import { checkbox } from '../primitives/checkbox/checkboxPrimitive';
import { combobox } from '../primitives/combobox/comboboxPrimitive';
import { dateInput } from '../primitives/dateInput/dateInputPrimitive';
import { dateRangeInput } from '../primitives/dateInput/dateRangeInputPrimitive';
import { numberInput } from '../primitives/numberInput/numberInputPrimitive';
import { otpInput } from '../primitives/otpInput/otpInputPrimitive';
import { radioGroup } from '../primitives/radioGroup/radioGroupPrimitive';
import { select } from '../primitives/select/selectPrimitive';
import { slider } from '../primitives/slider/sliderPrimitive';
import { switchPrimitive } from '../primitives/switch/switchPrimitive';
import { tokenInput } from '../primitives/tokenInput/tokenInputPrimitive';
import { checkPattern, type PatternOptions } from '../testing/checkPattern';
import { mount as mountPrimitive } from '../testing/mount';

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
  state: (_options: ContractListOptions): { stop: string | null; disabled: boolean } => ({
    stop: null,
    disabled: false,
  }),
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

/** A value primitive in a form: what a reset must put back, and when it reports it. */
interface ValueControl {
  name: string;
  /** Inside the form's `reset` event, as Zag, or a task later. */
  when: 'inside' | 'after';
  mount: () => {
    form: HTMLFormElement;
    set: () => void;
    value: () => unknown;
    reasons: () => string[];
    unmount: () => void;
  };
}

function valueControl<O, S, A, Slots>(
  primitive: Primitive<O, S, A, Slots>,
  when: ValueControl['when'],
  options: O,
  markup: string,
  key: keyof S & string,
  set: (api: A) => unknown,
): ValueControl {
  return {
    name: primitive.name,
    when,
    mount() {
      const mounted = mountPrimitive(primitive, options, `<form>${markup}</form>`);
      const form = mounted.container.querySelector('form');
      if (!form) throw new Error(`${primitive.name}: the contract markup has no form`);
      return {
        form,
        set: () => {
          set(mounted.api);
        },
        value: () => mounted.state[key],
        reasons: () =>
          mounted.changes.filter(change => change.key === key).map(change => change.reason),
        unmount: mounted.unmount,
      };
    },
  };
}

const dateSegments = (end = '') =>
  ['month', 'day', 'year'].map(type => `<segment type="${type}"${end}></segment>`).join('');
const options = [
  { value: 'a', label: 'A' },
  { value: 'b', label: 'B' },
];

const VALUE_CONTROLS = [
  valueControl(
    checkbox,
    'inside',
    { defaultChecked: true },
    '<root><input aria-label="Terms"></input></root>',
    'checked',
    api => api.setChecked(false),
  ),
  valueControl(
    switchPrimitive,
    'inside',
    { defaultChecked: true },
    '<root><input aria-label="Wi-Fi"></input></root>',
    'checked',
    api => api.setChecked(false),
  ),
  valueControl(
    radioGroup,
    'inside',
    { defaultValue: 'a' },
    '<root aria-label="Size"><item value="a"><item-input aria-label="A"></item-input></item><item value="b"><item-input aria-label="B"></item-input></item></root>',
    'value',
    api => api.selection.set(['b']),
  ),
  valueControl(
    numberInput,
    'inside',
    { defaultValue: 2 },
    '<root><control><input aria-label="Count"></input></control></root>',
    'value',
    api => api.setValue(5),
  ),
  valueControl(
    dateInput,
    'inside',
    { defaultValue: '2026-01-15', locale: 'en-US' },
    `<root aria-label="Date">${dateSegments()}<hidden-input></hidden-input></root>`,
    'value',
    api => api.setValue('2026-02-01'),
  ),
  valueControl(
    dateRangeInput,
    'inside',
    { defaultValue: ['2026-01-15', '2026-01-20'], locale: 'en-US' },
    `<root aria-label="Dates"><field>${dateSegments()}</field><field end>${dateSegments(' end')}</field><hidden-input></hidden-input><hidden-input end></hidden-input></root>`,
    'value',
    api => api.setValue(['2026-02-01', '2026-02-02']),
  ),
  valueControl(
    select,
    'inside',
    { defaultValue: [['a']], items: () => options },
    '<root><trigger aria-label="Plan"></trigger><hidden-select as="select"></hidden-select></root>',
    'value',
    api => api.setValue([['b']]),
  ),
  valueControl(
    slider,
    'inside',
    { defaultValue: [40] },
    '<root><control><thumb index="0" aria-label="Volume"></thumb></control></root>',
    'value',
    api => api.setValue([60]),
  ),
  valueControl(
    combobox,
    'after',
    { defaultValue: 'a', items: options },
    '<root><input as="input" aria-label="Plan"></input></root>',
    'value',
    api => api.setValue('b'),
  ),
  valueControl(
    autocomplete,
    'after',
    { defaultValue: 'Rome' },
    '<root><input as="input" aria-label="City"></input></root>',
    'value',
    api => api.setValue('Paris'),
  ),
  valueControl(
    tokenInput,
    'after',
    { defaultValue: ['Ask Ada'] },
    '<root><editor aria-label="Prompt"></editor><form-input as="textarea"></form-input></root>',
    'value',
    api => api.setValue(['Ask Bob']),
  ),
];

const OTP_INPUT = valueControl(
  otpInput,
  'inside',
  { count: 2, defaultValue: ['1', '2'] },
  '<root><control><input index="0"></input><input index="1"></input></control><hidden-input></hidden-input></root>',
  'value',
  api => api.setValue(['3', '4']),
);

/**
 * Registers what every value primitive owes its form. The parts are wired by the testing kit, not by
 * an adapter: a reset reaches a primitive through its slots' `bind`.
 */
export function valueContract() {
  describe('value contract', () => {
    const takesReset = async (control: ValueControl) => {
      const { form, set, value, reasons, unmount } = control.mount();
      try {
        const initial = value();
        set();
        expect(value()).not.toEqual(initial);
        form.reset();
        await new Promise(resolve => setTimeout(resolve, 0));
        expect(value()).toEqual(initial);
        expect(reasons().at(-1)).toBe('reset');
      } finally {
        unmount();
      }
    };

    it.each(VALUE_CONTROLS)('every value primitive takes a form reset: $name', takesReset);

    // R288: DS InputOTP (Zag pin-input) keeps what was typed.
    it.skip('every value primitive takes a form reset: pin-input', () => takesReset(OTP_INPUT));

    it.each(VALUE_CONTROLS.filter(control => control.when === 'inside'))(
      'a twin primitive reports reset inside the event: $name',
      ({ mount }) => {
        const { form, set, reasons, unmount } = mount();
        try {
          set();
          let heard: string | undefined;
          form.addEventListener('reset', () => {
            heard = reasons().at(-1);
          });
          form.reset();
          expect(heard).toBe('reset');
        } finally {
          unmount();
        }
      },
    );
  });
}
