// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
import {
  type ReactNode,
  StrictMode,
  Suspense,
  startTransition,
  use,
  useEffect,
  useState,
} from 'react';

import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { createChange } from '../kernel/createChange';
import { definePrimitive } from '../kernel/definePrimitive';
import type { ChangeDetails } from '../kernel/types';
import { listbox } from '../primitives/listbox/listboxPrimitive';
import { popover } from '../primitives/popover/popoverPrimitive';
import { byTestId } from '../tests/dom';
import { createParts, useNearest, usePart } from './createParts';
import {
  ItemIndicator as ListboxItemIndicator,
  Root as ListboxRoot,
} from './parts/listbox/Listbox';
import {
  Content as PopoverContent,
  Root as PopoverRoot,
  Trigger as PopoverTrigger,
} from './parts/popover/Popover';
import { type PrimitiveHandle, usePrimitive, useSlotState } from './usePrimitive';

afterEach(() => {
  rs.restoreAllMocks();
});

// UI SDK `compose-popover.test.tsx`: an emoji picker that owns `open` and renders a Popover.
type PickReason = 'trigger-press' | 'item-press' | (string & {});
interface PickerOptions {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: ChangeDetails<PickReason>) => void;
  onPick?: (emoji: string) => void;
}

const emojiPicker = definePrimitive({
  name: 'emoji-picker',
  state: (options: PickerOptions) => ({ open: options.defaultOpen ?? false }),
  controlled: ['open'],
  options: { open: 'boolean' },
  api: ctx => {
    const change = createChange(ctx);
    return {
      setOpen: (open: boolean, details: { reason: string; event?: Event }) =>
        change('open', open, details),
      pick(emoji: string, event?: Event) {
        ctx.options().onPick?.(emoji);
        change('open', false, { reason: 'item-press', event });
      },
    };
  },
  slots: {
    root: {},
    emoji: {
      props: ['value'],
      attrs: () => ({ type: 'button' }),
      press: (ctx, event) => ctx.api.pick(String(ctx.props.value), event),
    },
  },
});

const { Emoji: EmojiPickerItem } = createParts(emojiPicker, { root: 'div', emoji: 'button' });

// The root renders our Popover, controlled by the picker's state.
function EmojiPicker({ children, ...options }: PickerOptions & { children: ReactNode }) {
  const picker = usePrimitive(emojiPicker, options);
  const open = useSlotState(picker, state => state.open, options);
  const onOpenChange = (next: boolean, details: ChangeDetails<string>) =>
    picker.api.setOpen(next, { reason: details.reason, event: details.event });
  const body = (
    <PopoverRoot open={open} onOpenChange={onOpenChange}>
      {children}
    </PopoverRoot>
  );
  return usePart(picker, 'root', {}, { children: body });
}

describe('usePart: compose a popover (UI SDK compose-popover)', () => {
  it("the picker owns open: the trigger opens it, and picking closes it with the picker's reason", () => {
    const picked: string[] = [];
    const reasons: string[] = [];
    const onPick = (emoji: string) => picked.push(emoji);
    const onOpenChange = (_open: boolean, details: ChangeDetails<string>) =>
      reasons.push(details.reason);
    render(
      <EmojiPicker onPick={onPick} onOpenChange={onOpenChange}>
        <PopoverTrigger data-testid='trigger'>React</PopoverTrigger>
        <PopoverContent aria-label='Emoji'>
          <EmojiPickerItem data-testid='party' value='🎉'>
            🎉
          </EmojiPickerItem>
        </PopoverContent>
      </EmojiPicker>,
    );
    const trigger = screen.getByTestId('trigger');
    act(() => trigger.click());
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    act(() => screen.getByTestId('party').click());
    expect(picked).toEqual(['🎉']);
    expect(reasons).toEqual(['trigger-press', 'item-press']);
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('a picker that refuses to open keeps the popover closed', () => {
    const refuse = (_open: boolean, details: ChangeDetails<string>) => details.cancel();
    render(
      <EmojiPicker onOpenChange={refuse}>
        <PopoverTrigger data-testid='trigger'>React</PopoverTrigger>
        <PopoverContent aria-label='Emoji'>
          <EmojiPickerItem value='🎉'>🎉</EmojiPickerItem>
        </PopoverContent>
      </EmojiPicker>,
    );
    const trigger = screen.getByTestId('trigger');
    act(() => trigger.click());
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });
});

// UI SDK `slot-events.test.tsx`.
const heard: string[] = [];
const probe = definePrimitive({
  name: 'probe',
  state: (_options: Record<never, never>) => ({}),
  api: () => ({}),
  slots: {
    root: {
      on: {
        focus: () => heard.push('focus'),
        blur: () => heard.push('blur'),
        wheel: () => heard.push('wheel'),
        keydown: () => heard.push('keydown'),
      },
    },
  },
});

function Probe() {
  return usePart(
    usePrimitive(probe, {}),
    'root',
    {},
    { children: 'Probe', 'data-testid': 'probe' },
    'button',
  );
}

describe('usePart: slot events (UI SDK slot-events)', () => {
  it("a slot's handlers run for event types React has no prop mapping for", () => {
    render(<Probe />);
    const button = screen.getByTestId('probe');
    act(() => button.focus());
    fireEvent.wheel(button);
    fireEvent.keyDown(button, { key: 'a' });
    act(() => button.blur());
    expect(heard).toEqual(['focus', 'wheel', 'keydown', 'blur']);
  });
});

// UI SDK `concurrent.test.tsx`, its `usePart` cases.
const never = new Promise<void>(() => undefined);
function Suspends({ until }: { until?: Promise<void> }) {
  if (until) use(until);
  return null;
}

const list = definePrimitive({
  name: 'list',
  state: (_options: Record<never, never>) => ({}),
  api: () => ({}),
  slots: { root: {}, item: { props: ['value'] } },
});

function Result({ value }: { value: string }) {
  return usePart(list, 'item', { value }, {}, 'li');
}

let search = (_query: string): void => undefined;
function Results() {
  const [query, setQuery] = useState('a');
  useEffect(() => {
    search = setQuery;
  }, []);
  return (
    <>
      {[0, 1, 2].map(i => (
        <Result key={`${query}${i}`} value={`${query}${i}`} />
      ))}
      {query === 'slow' ? <Suspends until={never} /> : null}
    </>
  );
}

let results: PrimitiveHandle<Record<never, never>, object, object> | undefined;
function List() {
  const handle = usePrimitive(list, {});
  useEffect(() => {
    results = handle;
  }, [handle]);
  const children = (
    <Suspense fallback={null}>
      <Results />
    </Suspense>
  );
  return usePart(handle, 'root', {}, { children }, 'ul');
}

const pressed = rs.fn();
const clicker = definePrimitive({
  name: 'clicker',
  state: (_options: Record<never, never>) => ({}),
  api: () => ({ press: pressed }),
  slots: {
    root: {
      props: ['disabled'],
      attrs: (_state, view) => ({ disabled: view.props.disabled ? true : undefined }),
      on: {
        click: (_event, ctx) => {
          if (!ctx.props.disabled) ctx.api.press();
        },
      },
    },
  },
});

let disable = (): void => undefined;
function Clicker() {
  const [disabled, setDisabled] = useState(false);
  useEffect(() => {
    disable = () => startTransition(() => setDisabled(true));
  }, []);
  const handle = usePrimitive(clicker, {});
  const button = usePart(
    handle,
    'root',
    { disabled },
    { children: 'Press', 'data-testid': 'press' },
    'button',
  );
  return (
    <>
      {button}
      {disabled && <Suspends until={never} />}
    </>
  );
}

describe('usePart under concurrent React (UI SDK concurrent)', () => {
  it("parts from a render React threw away don't stay with the instance", async () => {
    render(<List />);
    await act(async () => startTransition(() => search('slow')));
    await act(async () => search('b'));
    const items = [...(results?.instance.parts.values() ?? [])].filter(p => p.slot === 'item');
    expect(items.map(p => p.key).sort()).toEqual(['b0', 'b1', 'b2']);
  });

  it('usePart keeps committed props in event handlers while a transition suspends', async () => {
    render(
      <Suspense fallback={<p>Loading</p>}>
        <Clicker />
      </Suspense>,
    );
    await act(async () => disable());
    const button = byTestId('press', HTMLButtonElement);
    expect(button.disabled).toBe(false);
    act(() => button.click());
    expect(pressed).toHaveBeenCalledTimes(1);
  });
});

// Ours (R301).
function Star({ value, children }: { value: string; children?: ReactNode }) {
  return usePart(listbox, 'item', { value }, { 'data-testid': `star-${value}`, children }, 'li');
}

// `pass` only makes a rerender reach it.
function Keys(_props: { pass: number }) {
  return <span data-testid='keys'>{String(useNearest(listbox)?.api.roving.keys())}</span>;
}

const POPOVER = {
  root: null,
  trigger: 'button',
  positioner: 'div',
  content: 'div',
  title: 'h2',
  description: 'p',
  close: 'button',
} as const;
const setA = createParts(popover, POPOVER);
const setB = createParts(popover, POPOVER);
const openOf = (state: { open: boolean }) => (state.open ? 'open' : 'closed');
function ReadA() {
  return <span data-testid='read-a'>{setA.useRoot(openOf)}</span>;
}

// A hand-written trigger whose own handle is driven by a controlled `open`.
function ControlledTrigger({ open }: { open: boolean }) {
  const handle = usePrimitive(popover, { open });
  return usePart(handle, 'trigger', {}, { 'data-testid': 'controlled', children: 'T' }, 'button');
}

function ControlledOpen({ open }: { open: boolean }) {
  const handle = usePrimitive(popover, { open });
  return <span data-testid='controlled-state'>{useSlotState(handle, openOf)}</span>;
}

// A hand-written popover root: the generated parts inside belong to it.
function HandRoot({ children }: { children?: ReactNode }) {
  return usePart(usePrimitive(popover, {}), 'root', {}, { children });
}

function WrongRole() {
  return usePart(listbox, 'item', { value: 'a' }, { role: 'button', children: 'A' }, 'li');
}

describe('usePart and useNearest (R301)', () => {
  it('a hand-written item inside a generated Root binds like a generated one', () => {
    let handle: { instance: { parts: ReadonlyMap<string, unknown> } } | undefined;
    function Grab() {
      const nearest = useNearest(listbox);
      useEffect(() => {
        handle = nearest;
      }, [nearest]);
      return null;
    }
    render(
      <StrictMode>
        <ListboxRoot data-testid='stars' aria-label='Stars'>
          <Grab />
          <Star value='a'>
            A<ListboxItemIndicator data-testid='ind-a' />
          </Star>
          <Star value='b'>B</Star>
        </ListboxRoot>
      </StrictMode>,
    );
    const a = screen.getByTestId('star-a');
    expect(a).toHaveAttribute('role', 'option');
    act(() => a.focus());
    fireEvent.keyDown(a, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(screen.getByTestId('star-b'));
    expect([...(handle?.instance.parts.keys() ?? [])]).toEqual(
      expect.arrayContaining(['item:a', 'item:b']),
    );
    expect(screen.getByTestId('ind-a')).toHaveAttribute('data-state', 'unchecked');
    fireEvent.click(a);
    expect(a).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByTestId('ind-a')).toHaveAttribute('data-state', 'checked');
  });

  it('useNearest returns the enclosing instance and undefined outside', () => {
    const tree = (pass: number) => (
      <>
        <ListboxRoot aria-label='Letters'>
          <Star value='a'>A</Star>
          <Star value='b'>B</Star>
          <Keys pass={pass} />
        </ListboxRoot>
        <div data-testid='outside'>
          <Keys pass={pass} />
        </div>
      </>
    );
    // The options register when they bind, after the first render reads the keys.
    const { rerender } = render(tree(0));
    rerender(tree(1));
    const [inside, outside] = screen.getAllByTestId('keys');
    expect(inside).toHaveTextContent('a,b');
    expect(outside).toHaveTextContent('undefined');
  });

  it("a generated part inside another part set's Root of the same primitive still binds to its own Root", () => {
    render(
      <setA.Root>
        <setA.Trigger data-testid='a-outer'>A</setA.Trigger>
        <setB.Root>
          <setB.Trigger data-testid='b'>B</setB.Trigger>
          <setA.Trigger data-testid='a-inner'>A inside B</setA.Trigger>
          <ReadA />
        </setB.Root>
      </setA.Root>,
    );
    act(() => screen.getByTestId('a-inner').click());
    expect(screen.getByTestId('a-outer')).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByTestId('b')).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByTestId('read-a')).toHaveTextContent('open');
  });

  it("a usePrimitive handle's controlled option reaches its part on every render", () => {
    const { rerender } = render(<ControlledTrigger open={false} />);
    expect(screen.getByTestId('controlled')).toHaveAttribute('aria-expanded', 'false');
    rerender(<ControlledTrigger open />);
    rerender(<ControlledTrigger open />);
    expect(screen.getByTestId('controlled')).toHaveAttribute('aria-expanded', 'true');
  });

  it("useSlotState without options follows the handle's controlled option", () => {
    const { rerender } = render(<ControlledOpen open={false} />);
    rerender(<ControlledOpen open />);
    rerender(<ControlledOpen open />);
    expect(screen.getByTestId('controlled-state')).toHaveTextContent('open');
  });

  it('a generated part inside a usePart root nested in a generated Root binds to the closer one', () => {
    render(
      <setA.Root>
        <setA.Trigger data-testid='outer'>Outer</setA.Trigger>
        <HandRoot>
          <setA.Trigger data-testid='inner'>Inner</setA.Trigger>
          <ReadA />
        </HandRoot>
      </setA.Root>,
    );
    act(() => screen.getByTestId('inner').click());
    expect(screen.getByTestId('inner')).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByTestId('outer')).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByTestId('read-a')).toHaveTextContent('open');
  });

  it('usePart outside a Root throws WDS-B026', () => {
    rs.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<Star value='a' />)).toThrow('(WDS-B026)');
  });

  it("a role other than the slot's warns WDS-B028 once", () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { rerender } = render(
      <ListboxRoot aria-label='Letters'>
        <WrongRole />
      </ListboxRoot>,
    );
    rerender(
      <ListboxRoot aria-label='Letters' disabled>
        <WrongRole />
      </ListboxRoot>,
    );
    const b028 = warn.mock.calls.filter(call => String(call[0]).includes('(WDS-B028)'));
    expect(b028).toHaveLength(1);
  });
});
