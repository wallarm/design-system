import {
  type ComponentProps,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
  StrictMode,
  useState,
} from 'react';

import { describe, expect, it } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { definePrimitive } from '../kernel/definePrimitive';
import type { SlotEventContext } from '../kernel/types';
import { defined } from '../tests/dom';
import { connected, toggle, unbound } from '../tests/togglePrimitive';
import { createParts } from './createParts';
import { TestIdProvider } from './testId';
import { usePrimitive, useSlotState } from './usePrimitive';

const { Root, Item } = createParts(toggle, { root: 'button', item: 'span' });

function Controlled() {
  const [pressed, setPressed] = useState(true);
  return <Root pressed={pressed} onPressedChange={setPressed} aria-label='controlled' />;
}

function Readout({ pressed }: { pressed?: boolean }) {
  const handle = usePrimitive(toggle, { pressed });
  const state = useSlotState(handle, current => (current.pressed ? 'on' : 'off'));
  const onClick = () => handle.api.toggle();
  return (
    <button type='button' onClick={onClick}>
      {state}
    </button>
  );
}

// Children come from above, so only the Root re-renders when `pressed` changes (no memo needed).
function ControlledShell({ children }: { children: ReactNode }) {
  const [pressed, setPressed] = useState(false);
  return (
    <Root pressed={pressed} onPressedChange={setPressed} aria-label='shell'>
      {children}
    </Root>
  );
}

const renders: string[] = [];

let bound: SlotEventContext<unknown, null> | undefined;
const keeper = definePrimitive({
  name: 'keeper',
  state: (_options: Record<never, never>) => ({}),
  api: () => null,
  slots: {
    root: {
      bind: (_el, ctx) => {
        bound = ctx;
      },
    },
  },
});
const Keeper = createParts(keeper, { root: 'div' }).Root;

// A root whose `value` option is state: the root's view must not take it as its key.
const keyed = definePrimitive({
  name: 'keyed',
  state: (options: { value?: string }) => ({ value: options.value ?? null }),
  api: () => null,
  slots: {
    root: {
      attrs: (_state, view) => ({ 'data-key': view.key, 'data-id': view.id('root', view.key) }),
    },
  },
});
const Keyed = createParts(keyed, { root: 'div' }).Root;

// Rendered through `asChild`: Slot clones it with new props on every Item render, so each entry
// is one Item render. (Profiler can't count these: it skips renders reached through context.)
function Counter({ name, ...props }: { name: string }) {
  renders.push(name);
  return <span {...props}>{name}</span>;
}

function Frozen() {
  return <Root pressed={false} aria-label='frozen' />;
}

describe('createParts', () => {
  it('renders root with data-slot and role', () => {
    render(<Root data-testid='t'>Bold</Root>);
    const root = screen.getByRole('button', { name: 'Bold' });
    expect(root).toHaveAttribute('data-slot', 'toggle');
    expect(root).toHaveAttribute('aria-pressed', 'false');
    // Options are not DOM attributes.
    render(<Root defaultPressed data-testid='d' aria-label='Italic' />);
    expect(screen.getByTestId('d')).not.toHaveAttribute('defaultpressed');
  });

  it('uncontrolled press toggles state; controlled value is honored', async () => {
    render(
      <>
        <Root>Plain</Root>
        <Controlled />
        <Frozen />
      </>,
    );
    const plain = screen.getByRole('button', { name: 'Plain' });
    await userEvent.click(plain);
    expect(plain).toHaveAttribute('aria-pressed', 'true');

    const controlled = screen.getByRole('button', { name: 'controlled' });
    expect(controlled).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(controlled);
    expect(controlled).toHaveAttribute('aria-pressed', 'false');

    const frozen = screen.getByRole('button', { name: 'frozen' });
    await userEvent.click(frozen);
    expect(frozen).toHaveAttribute('aria-pressed', 'false');
  });

  it('wires on handlers after the consumer and binds the element in its ref', async () => {
    unbound.length = 0;
    const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
      if (event.ctrlKey) event.preventDefault();
    };
    const { unmount } = render(<Root onKeyDown={onKeyDown}>k</Root>);
    const root = screen.getByRole('button', { name: 'k' });
    expect(root.dataset.bound).toBeTruthy();

    act(() => root.focus());
    await userEvent.keyboard('p');
    expect(root).toHaveAttribute('aria-pressed', 'true');
    await userEvent.keyboard('{Control>}p{/Control}');
    expect(root).toHaveAttribute('aria-pressed', 'true');

    unmount();
    expect(unbound).toEqual([root.dataset.bound]);
  });

  // `mount` binds in the same order (mount.test.ts), so a primitive behaves alike in both.
  it('parts bind children first, then their parent', () => {
    const order: string[] = [];
    const probe = definePrimitive({
      name: 'probe',
      state: () => ({}),
      api: () => ({}),
      slots: {
        root: {
          bind: () => {
            order.push('root');
          },
        },
        item: {
          bind: () => {
            order.push('item');
          },
        },
      },
    });
    const Probe = createParts(probe, { root: 'div', item: 'div' });
    render(
      <Probe.Root>
        <Probe.Item />
        <Probe.Item />
      </Probe.Root>,
    );
    expect(order).toEqual(['item', 'item', 'root']);
  });

  it('useSlotState reads the store with controlled options over it', async () => {
    render(
      <>
        <Readout />
        <Readout pressed />
      </>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'off' }));
    expect(screen.getAllByRole('button', { name: 'on' })).toHaveLength(2);
    await userEvent.click(defined(screen.getAllByRole('button', { name: 'on' })[1], 'second on'));
    expect(screen.getAllByRole('button', { name: 'on' })).toHaveLength(2);
  });

  it('cascades data-testid to parts and renders none without a base', () => {
    render(
      <>
        <Root data-testid='x'>
          <Item value='a'>a</Item>
          <Item value='b' data-testid='own'>
            b
          </Item>
        </Root>
        <Root>
          <Item value='c'>c</Item>
        </Root>
      </>,
    );
    expect(screen.getByText('a')).toHaveAttribute('data-testid', 'x--item');
    expect(screen.getByText('b')).toHaveAttribute('data-testid', 'own');
    expect(screen.getByText('c')).not.toHaveAttribute('data-testid');
    expect(screen.getByText('c')).toHaveAttribute('data-slot', 'toggle-item');
  });

  // build-a-component.md: a part repeated inside a repeated part (a column's title) takes the
  // outer part's id as its base.
  it('a TestIdProvider inside a part re-bases the parts within it', () => {
    render(
      <Root data-testid='x'>
        <TestIdProvider value='x--column-todo'>
          <Item value='a'>a</Item>
        </TestIdProvider>
      </Root>,
    );
    expect(screen.getByText('a')).toHaveAttribute('data-testid', 'x--column-todo--item');
  });

  it('a root with no element renders only its children and still cascades the test id', () => {
    const Bare = createParts(toggle, { root: null, item: 'span' });
    const { container } = render(
      <Bare.Root data-testid='x'>
        <Bare.Item value='a'>a</Bare.Item>
      </Bare.Root>,
    );
    expect(container.innerHTML).toBe(
      '<span data-slot="toggle-item" data-testid="x--item">a</span>',
    );
  });

  it('a { as, slot } spec replaces the data-slot; the test-id slot and a consumer data-slot do not change it', () => {
    const Renamed = createParts(toggle, {
      root: { as: 'div', slot: 'panel' },
      item: { as: 'span', slot: 'panel-item' },
    });
    const ref: { current: HTMLDivElement | null } = { current: null };
    render(
      <Renamed.Root data-testid='x' className='box' tabIndex={0} ref={ref}>
        <Renamed.Item value='a' data-slot='mine'>
          a
        </Renamed.Item>
      </Renamed.Root>,
    );
    expect(screen.getByTestId('x')).toHaveAttribute('data-slot', 'panel');
    expect(screen.getByTestId('x')).toHaveClass('box');
    expect(ref.current).toBe(screen.getByTestId('x'));
    expect(screen.getByText('a')).toHaveAttribute('data-slot', 'panel-item');
    expect(screen.getByText('a')).toHaveAttribute('data-testid', 'x--item');
  });

  it('sets displayName from primitive and slot names', () => {
    expect(Root.displayName).toBe('ToggleRoot');
    expect(Item.displayName).toBe('ToggleItem');
  });

  it('throws a readable error when a part renders outside its root', () => {
    const { error } = console;
    console.error = () => undefined;
    try {
      expect(() => render(<Item value='a' />)).toThrow(
        '[behaviors] ToggleItem must be inside <ToggleRoot>',
      );
    } finally {
      console.error = error;
    }
  });

  it('re-renders only the parts whose attributes changed', async () => {
    renders.length = 0;
    render(
      <Root aria-label='r'>
        <Item value='a' asChild data-testid='item-a'>
          <Counter name='a' />
        </Item>
        <Item value='b' asChild data-testid='item-b'>
          <Counter name='b' />
        </Item>
      </Root>,
    );
    renders.length = 0;
    await userEvent.click(screen.getByRole('button', { name: 'r' }));
    expect(screen.getByTestId('item-a')).toHaveAttribute('data-on', '');
    expect(renders).toEqual(['a']);
  });

  it('keeps non-state options and slot props off the DOM', () => {
    const errors: unknown[] = [];
    const { error } = console;
    console.error = (...args: unknown[]) => errors.push(args);
    try {
      render(
        <Root activationMode='manual' defaultPressed data-testid='o'>
          <Item value='a'>a</Item>
        </Root>,
      );
    } finally {
      console.error = error;
    }
    expect(screen.getByTestId('o')).not.toHaveAttribute('activationmode');
    expect(screen.getByTestId('o')).not.toHaveAttribute('activationMode');
    expect(screen.getByText('a')).not.toHaveAttribute('value');
    expect(errors).toEqual([]);
  });

  it('does not unbind when a controlled value changes', async () => {
    render(<Controlled />);
    unbound.length = 0;
    const root = screen.getByRole('button', { name: 'controlled' });
    await userEvent.click(root);
    await userEvent.click(root);
    expect(root).toHaveAttribute('aria-pressed', 'true');
    expect(unbound).toEqual([]);
  });

  it('re-renders only the affected part when a controlled value changes', async () => {
    renders.length = 0;
    render(
      <ControlledShell>
        <Item value='a' asChild data-testid='item-a'>
          <Counter name='a' />
        </Item>
        <Item value='b' asChild data-testid='item-b'>
          <Counter name='b' />
        </Item>
      </ControlledShell>,
    );
    renders.length = 0;
    await userEvent.click(screen.getByRole('button', { name: 'shell' }));
    expect(screen.getByTestId('item-a')).toHaveAttribute('data-on', '');
    expect(renders).toEqual(['a']);
  });

  it('keeps one instance per mounted root in StrictMode', async () => {
    connected.clear();
    const { unmount } = render(
      <StrictMode>
        <Root aria-label='s' />
      </StrictMode>,
    );
    const root = screen.getByRole('button', { name: 's' });
    await userEvent.click(root);
    expect(root).toHaveAttribute('aria-pressed', 'true');
    expect(connected.size).toBe(1);

    unmount();
    expect(connected.size).toBe(0);
  });

  it('a ctx kept by bind sees the latest committed props', () => {
    const { rerender } = render(<Keeper title='one' />);
    const kept = bound;
    rerender(<Keeper title='two' />);
    expect(bound).toBe(kept);
    expect(kept?.props.title).toBe('two');
  });

  it('the root view takes no key from its value option', () => {
    render(<Keyed value='x' data-testid='keyed' />);
    const root = screen.getByTestId('keyed');
    expect(root).not.toHaveAttribute('data-key');
    expect(root.getAttribute('data-id')).toMatch(/-root$/);
  });
});

// An uncompiled consumer: a new inline ref and new children on every render.
function Uncompiled({ asChild, log }: { asChild?: boolean; log: unknown[] }) {
  'use no memo';
  const [count, setCount] = useState(0);
  const onClick = () => setCount(count + 1);
  const ref = (el: HTMLElement | null) => {
    log.push(el ? 'el' : null);
  };
  return (
    <>
      <button type='button' onClick={onClick}>
        bump {count}
      </button>
      {asChild ? (
        <Root asChild tabIndex={0} aria-label='u'>
          <span ref={ref}>u</span>
        </Root>
      ) : (
        <Root aria-label='u' ref={ref} />
      )}
    </>
  );
}

describe('createParts without React Compiler in the consumer', () => {
  it('keeps the element bound across re-renders with an inline ref', async () => {
    for (const asChild of [false, true]) {
      const log: unknown[] = [];
      const { unmount } = render(<Uncompiled asChild={asChild} log={log} />);
      unbound.length = 0;
      await userEvent.click(screen.getByRole('button', { name: /bump/ }));
      await userEvent.click(screen.getByRole('button', { name: /bump/ }));
      expect(unbound).toEqual([]);
      // Each new inline ref gets the element, the old one gets null (what React does for host refs).
      expect(log.at(-1)).toBe('el');
      unmount();
      expect(unbound).toHaveLength(1);
    }
  });

  it('swaps a changed consumer ref without rebinding', () => {
    const first: unknown[] = [];
    const second: unknown[] = [];
    const a = (el: HTMLElement | null) => {
      first.push(el ? 'el' : null);
    };
    const b = (el: HTMLElement | null) => {
      second.push(el ? 'el' : null);
    };
    const { rerender } = render(<Root aria-label='s' ref={a} />);
    unbound.length = 0;
    rerender(<Root aria-label='s' ref={b} />);
    expect(first).toEqual(['el', null]);
    expect(second).toEqual(['el']);
    expect(unbound).toEqual([]);
  });
});

function preventBlur(event: FocusEvent<HTMLElement>) {
  event.preventDefault();
}

function preventSpace(event: KeyboardEvent<HTMLElement>) {
  if (event.key === ' ') event.preventDefault();
}

const events: string[] = [];
const noisy = definePrimitive({
  name: 'noisy',
  state: (_options: { stop?: boolean }) => ({}),
  options: { stop: 'boolean' },
  api: ctx => ({ stop: () => ctx.options().stop ?? false }),
  slots: {
    root: {
      press: () => events.push('press'),
      on: {
        click: (event, ctx) => {
          events.push('click');
          if (ctx.api.stop()) event.preventDefault();
        },
        focus: () => events.push('focus'),
        blur: () => events.push('blur'),
        focusin: () => events.push('focusin'),
      },
    },
  },
});
const Noisy = createParts(noisy, { root: 'div' }).Root;

describe('createParts events', () => {
  it('runs on.click, then press unless it was prevented', async () => {
    events.length = 0;
    const { rerender } = render(<Noisy data-testid='n' />);
    await userEvent.click(screen.getByTestId('n'));
    expect(events).toEqual(['click', 'press']);
    events.length = 0;
    rerender(<Noisy data-testid='n' stop />);
    await userEvent.click(screen.getByTestId('n'));
    expect(events).toEqual(['click']);
  });

  it('fires focus and blur only for the part itself; focusin bubbles', () => {
    render(
      <Noisy data-testid='n' tabIndex={-1}>
        <input aria-label='inner' />
      </Noisy>,
    );
    events.length = 0;
    act(() => screen.getByLabelText('inner').focus());
    act(() => screen.getByLabelText('inner').blur());
    expect(events).toEqual(['focusin']);
    act(() => screen.getByTestId('n').focus());
    act(() => screen.getByTestId('n').blur());
    expect(events).toEqual(['focusin', 'focus', 'focusin', 'blur']);
  });

  it('throws for an event React has no prop for', () => {
    const odd = definePrimitive({
      name: 'odd',
      state: (_options: Record<never, never>) => ({}),
      api: () => null,
      slots: { root: { on: { securitypolicyviolation: () => undefined } } },
    });
    expect(() => createParts(odd, { root: 'div' })).toThrow(
      '[behaviors] odd-root: unknown event "securitypolicyviolation"',
    );
  });

  it('presses a non-native element on Enter and Space, a native button once', async () => {
    render(
      <>
        <Root asChild tabIndex={0}>
          <span>span</span>
        </Root>
        <Root>native</Root>
      </>,
    );
    const span = screen.getByRole('button', { name: 'span' });
    act(() => span.focus());
    await userEvent.keyboard('{Enter}');
    expect(span).toHaveAttribute('aria-pressed', 'true');
    await userEvent.keyboard(' ');
    expect(span).toHaveAttribute('aria-pressed', 'false');

    // An anchor with a non-link role: Space is not native, Enter is (no double press).
    render(
      <Root asChild>
        <a href='#a' role='button'>
          anchor
        </a>
      </Root>,
    );
    const anchor = screen.getByRole('button', { name: 'anchor' });
    act(() => anchor.focus());
    await userEvent.keyboard(' ');
    expect(anchor).toHaveAttribute('aria-pressed', 'true');
    await userEvent.keyboard('{Enter}');
    expect(anchor).toHaveAttribute('aria-pressed', 'false');

    const native = screen.getByRole('button', { name: 'native' });
    act(() => native.focus());
    await userEvent.keyboard('{Enter}');
    expect(native).toHaveAttribute('aria-pressed', 'true');
    await userEvent.keyboard(' ');
    expect(native).toHaveAttribute('aria-pressed', 'false');
  });

  it('gives a link (no role or role="link") no keyboard press', () => {
    const pressed: string[] = [];
    const link = definePrimitive({
      name: 'link',
      state: (_options: Record<never, never>) => ({}),
      api: () => null,
      slots: { root: { press: ctx => pressed.push(ctx.id('root')) } },
    });
    const { Root: Link } = createParts(link, { root: 'a' });
    render(
      <>
        <Link href='#a'>plain</Link>
        <Link asChild>
          {/* oxlint-disable-next-line jsx-a11y/no-redundant-roles -- an explicit link role is the case under test */}
          <a href='#b' role='link'>
            explicit
          </a>
        </Link>
      </>,
    );
    const plain = screen.getByRole('link', { name: 'plain' });
    expect(fireEvent.keyDown(plain, { key: ' ' })).toBe(true);
    fireEvent.keyUp(plain, { key: ' ' });
    fireEvent.keyDown(plain, { key: 'Enter' });
    expect(pressed).toEqual([]);

    const explicit = screen.getByRole('link', { name: 'explicit' });
    expect(fireEvent.keyDown(explicit, { key: ' ' })).toBe(true);
    fireEvent.keyUp(explicit, { key: ' ' });
    expect(pressed).toEqual([]);
  });

  it('cancels a pending Space press when focus leaves before keyup', () => {
    render(
      <Root asChild tabIndex={0}>
        <span>span</span>
      </Root>,
    );
    const span = screen.getByRole('button', { name: 'span' });
    act(() => span.focus());
    fireEvent.keyDown(span, { key: ' ' });
    act(() => span.blur());
    fireEvent.keyUp(span, { key: ' ' });
    expect(span).toHaveAttribute('aria-pressed', 'false');
  });

  it('cancels a pending Space press on blur even when a blur handler prevents it', () => {
    render(
      <Root asChild tabIndex={0} onBlur={preventBlur}>
        <span>span</span>
      </Root>,
    );
    const span = screen.getByRole('button', { name: 'span' });
    act(() => span.focus());
    fireEvent.keyDown(span, { key: ' ' });
    act(() => span.blur());
    act(() => span.focus());
    fireEvent.keyUp(span, { key: ' ' });
    expect(span).toHaveAttribute('aria-pressed', 'false');
  });

  it('does not press on Space keyup when the consumer prevented Space keydown', async () => {
    render(
      <Root asChild tabIndex={0} onKeyDown={preventSpace}>
        <span>span</span>
      </Root>,
    );
    const span = screen.getByRole('button', { name: 'span' });
    act(() => span.focus());
    await userEvent.keyboard(' ');
    expect(span).toHaveAttribute('aria-pressed', 'false');
  });
});

const lockable = definePrimitive({
  name: 'lockable',
  state: (_options: Record<never, never>) => ({}),
  api: () => null,
  slots: { root: {}, item: { attrs: () => ({ disabled: true }) } },
});
function Plain(props: ComponentProps<'button'>) {
  return <button type='button' {...props} />;
}
function PlainSpan(props: ComponentProps<'span'>) {
  return <span {...props} />;
}
// Drops the ref, so the part never binds and the host stays unknown.
function NoRef({ ref: _ref, ...props }: ComponentProps<'button'>) {
  return <button type='button' {...props} />;
}
const Locked = createParts(lockable, { root: 'div', item: 'span' });
const LockedButton = createParts(lockable, { root: 'div', item: 'button' });

describe('createParts disabled', () => {
  it('maps disabled to aria-disabled on elements without a disabled attribute', () => {
    render(
      <Locked.Root data-testid='l'>
        <Locked.Item value='span'>span</Locked.Item>
        <Locked.Item value='link' asChild>
          <a href='#x'>link</a>
        </Locked.Item>
      </Locked.Root>,
    );
    render(
      <LockedButton.Root>
        <LockedButton.Item value='button'>button</LockedButton.Item>
      </LockedButton.Root>,
    );
    for (const name of ['span', 'link']) {
      const el = screen.getByText(name);
      expect(el).not.toHaveAttribute('disabled');
      expect(el).toHaveAttribute('aria-disabled', 'true');
    }
    const button = screen.getByText('button');
    expect(button).toBeDisabled();
    expect(button).not.toHaveAttribute('aria-disabled');
  });

  // A component child's tag is unknown until it binds; then its rendered element decides (R127).
  it('maps a component asChild child by the element it renders, once bound', () => {
    render(
      <Locked.Root>
        <Locked.Item value='c' asChild>
          <Plain>component</Plain>
        </Locked.Item>
        <Locked.Item value='s' asChild>
          <PlainSpan>span component</PlainSpan>
        </Locked.Item>
      </Locked.Root>,
    );
    const button = screen.getByText('component');
    expect(button).toHaveAttribute('disabled');
    expect(button).not.toHaveAttribute('aria-disabled');
    const span = screen.getByText('span component');
    expect(span).not.toHaveAttribute('disabled');
    expect(span).toHaveAttribute('aria-disabled', 'true');
  });

  it('gives a component child that never binds both (tag unknown)', () => {
    render(
      <Locked.Root>
        <Locked.Item value='c' asChild>
          <NoRef>unbound</NoRef>
        </Locked.Item>
      </Locked.Root>,
    );
    const el = screen.getByText('unbound');
    expect(el).toHaveAttribute('disabled');
    expect(el).toHaveAttribute('aria-disabled', 'true');
  });
});

const typed = definePrimitive({
  name: 'typed',
  state: (_options: Record<never, never>) => ({}),
  api: () => null,
  slots: {
    root: {},
    item: { attrs: () => ({ type: 'button' }), typeOnButtonHost: true },
  },
});
const Typed = createParts(typed, { root: 'div', item: 'button' });

describe('createParts typeOnButtonHost', () => {
  it('keeps the built-in type only on a button host, the bound element deciding for a component', () => {
    render(
      <Typed.Root>
        <Typed.Item value='part'>part</Typed.Item>
        <Typed.Item value='button' asChild>
          <button type='button'>button</button>
        </Typed.Item>
        <Typed.Item value='span' asChild>
          <span>span</span>
        </Typed.Item>
        <Typed.Item value='link' asChild>
          <a href='#x'>link</a>
        </Typed.Item>
        <Typed.Item value='c' asChild>
          <Plain>component</Plain>
        </Typed.Item>
        <Typed.Item value='cs' asChild>
          <PlainSpan>span component</PlainSpan>
        </Typed.Item>
      </Typed.Root>,
    );
    for (const name of ['part', 'button', 'component']) {
      expect(screen.getByText(name)).toHaveAttribute('type', 'button');
    }
    for (const name of ['span', 'link', 'span component']) {
      expect(screen.getByText(name)).not.toHaveAttribute('type');
    }
  });
});

const seen: unknown[] = [];
function Recorder(props: { 'data-on'?: string; id?: string }) {
  seen.push(props['data-on'] ?? props.id);
  return <span {...props}>rec</span>;
}

const labelled = definePrimitive({
  name: 'labelled',
  state: (_options: Record<never, never>) => ({}),
  api: () => null,
  slots: { root: {}, item: { attrs: (_state, view) => ({ id: view.id('item', view.key) }) } },
});
const Labelled = createParts(labelled, { root: 'div', item: 'span' });

function Owner({ pressed }: { pressed: boolean }) {
  'use no memo';
  const options = { pressed };
  const handle = usePrimitive(toggle, options);
  seen.push(useSlotState(handle, state => state.pressed, options));
  return null;
}

describe('createParts reads this render’s options', () => {
  it('a part renders the controlled value of the same render, never the previous one', () => {
    const tree = (pressed: boolean) => (
      <Root pressed={pressed}>
        <Item value='a' asChild>
          <Recorder />
        </Item>
      </Root>
    );
    const { rerender } = render(tree(false));
    seen.length = 0;
    rerender(tree(true));
    expect(seen).toEqual(['']);
  });

  it('a part takes a changed Root `ids` without a store change', () => {
    const tree = (prefix: string) => (
      <Labelled.Root ids={{ item: key => `${prefix}-${key}` }}>
        <Labelled.Item value='x' asChild>
          <Recorder />
        </Labelled.Item>
      </Labelled.Root>
    );
    const { rerender } = render(tree('a'));
    seen.length = 0;
    rerender(tree('b'));
    expect(seen).toEqual(['b-x']);
    expect(screen.getByText('rec')).toHaveAttribute('id', 'b-x');
  });

  it('useSlotState given the options reads them in the same render', () => {
    const { rerender } = render(<Owner pressed={false} />);
    seen.length = 0;
    rerender(<Owner pressed />);
    // It renders again when `setOptions` writes the value into the store; never with `false`.
    expect(seen).not.toContain(false);
    expect(seen.at(-1)).toBe(true);
  });

  it('does not re-render parts when Root re-renders with the same options', () => {
    let itemRenders = 0;
    const counted = definePrimitive({
      name: 'counted',
      state: (_options: { mode?: string }) => ({}),
      options: { mode: 'string' },
      api: () => null,
      slots: {
        root: {},
        item: {
          attrs: () => {
            itemRenders += 1;
            return {};
          },
        },
      },
    });
    const Counted = createParts(counted, { root: 'div', item: 'span' });
    // Compiled, so the item element is memoized: only a context change re-renders it.
    const App = ({ tick, mode }: { tick: number; mode: string }) => (
      <Counted.Root mode={mode}>
        <Counted.Item />
        <span>{tick}</span>
      </Counted.Root>
    );
    const { rerender } = render(<App tick={0} mode='a' />);
    const before = itemRenders;
    rerender(<App tick={1} mode='a' />);
    expect(itemRenders).toBe(before);
    rerender(<App tick={2} mode='b' />);
    expect(itemRenders).toBeGreaterThan(before);
  });
});

// A field with a clear button that is present only while the field has text (K5).
const clearable = definePrimitive({
  name: 'clearable',
  state: (options: { defaultValue?: string }) => ({ value: options.defaultValue ?? '' }),
  api: ctx => ({ clear: () => ctx.store.set({ value: '' }) }),
  slots: {
    root: {},
    clear: {
      role: 'button',
      focus: 'native',
      present: state => state.value !== '',
      press: ctx => ctx.api.clear(),
    },
  },
});
const Clearable = createParts(clearable, { root: 'div', clear: 'button' });

describe('createParts keepMounted', () => {
  it('unmounts a part that is not present unless it is kept', async () => {
    render(
      <Clearable.Root defaultValue='text'>
        <Clearable.Clear data-testid='gone' aria-label='Clear' />
        <Clearable.Clear data-testid='hidden' aria-label='Clear' keepMounted />
        <Clearable.Clear data-testid='inert' aria-label='Clear' keepMounted='inert' />
      </Clearable.Root>,
    );
    for (const id of ['gone', 'hidden', 'inert']) {
      expect(screen.getByTestId(id)).not.toHaveAttribute('data-hidden');
      expect(screen.getByTestId(id)).not.toHaveAttribute('keepmounted');
    }
    await userEvent.click(screen.getByTestId('gone'));
    expect(screen.queryByTestId('gone')).toBeNull();
    const hidden = screen.getByTestId('hidden');
    expect(hidden).toHaveAttribute('hidden');
    expect(hidden).toHaveAttribute('data-hidden', '');
    expect(hidden).toHaveAttribute('data-slot', 'clearable-clear');
    const inert = screen.getByTestId('inert');
    expect(inert).not.toHaveAttribute('hidden');
    expect(inert).toHaveAttribute('inert');
    expect(inert).toHaveAttribute('aria-hidden', 'true');
    expect(inert).toHaveAttribute('data-hidden', '');
  });

  it('a slot with a keepMounted prop of its own keeps that meaning', () => {
    const own = definePrimitive({
      name: 'own',
      state: (_options: Record<never, never>) => ({}),
      api: () => null,
      slots: {
        root: {},
        // Present while kept, as combobox's clear: never hidden by the adapter.
        clear: {
          props: ['keepMounted'],
          present: (_state, view) => Boolean(view.props.keepMounted),
        },
      },
    });
    const Own = createParts(own, { root: 'div', clear: 'span' });
    render(
      <Own.Root>
        <Own.Clear data-testid='kept' keepMounted />
      </Own.Root>,
    );
    expect(screen.getByTestId('kept')).not.toHaveAttribute('data-hidden');
  });
});

describe('createParts ignores composing and keyless keys (K6)', () => {
  it('runs no slot key handler and no keyboard press for an IME key or a keyless keydown', () => {
    render(
      <Root data-testid='t' asChild tabIndex={0}>
        <span>t</span>
      </Root>,
    );
    const el = screen.getByTestId('t');
    // `p` toggles through the slot's `on.keydown`; Enter presses a non-native element.
    fireEvent.keyDown(el, { key: 'p', isComposing: true });
    fireEvent.keyDown(el, { key: 'p', keyCode: 229 });
    fireEvent.keyDown(el, { key: 'Enter', keyCode: 229 });
    expect(el).toHaveAttribute('aria-pressed', 'false');
    expect(() => el.dispatchEvent(new Event('keydown', { bubbles: true }))).not.toThrow();
    expect(el).toHaveAttribute('aria-pressed', 'false');
    fireEvent.keyDown(el, { key: 'p' });
    expect(el).toHaveAttribute('aria-pressed', 'true');
    fireEvent.keyDown(el, { key: 'Enter' });
    expect(el).toHaveAttribute('aria-pressed', 'false');
  });
});
