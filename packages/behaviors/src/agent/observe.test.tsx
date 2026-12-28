// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// `observe`: every change that goes through, from a person or an agent, named
// the way the agent's snapshot names the component. Ours: React parts stand in
// for `bind`, and a dial primitive is connected the way an adapter connects it.
import { Activity, StrictMode } from 'react';

import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { createChange } from '../kernel/createChange';
import { definePrimitive } from '../kernel/definePrimitive';
import { createCommit } from '../kernel/dispatch';
import { withSource } from '../kernel/source';
import type { ChangeDetails, CommitDetails } from '../kernel/types';
import * as Checkbox from '../react/parts/checkbox/Checkbox';
import * as Popover from '../react/parts/popover/Popover';
import * as Select from '../react/parts/select/Select';
import * as Slider from '../react/parts/slider/Slider';
import { useNativeField } from '../react/useNativeField';
import { trustedEvent } from '../testing/input';
import { byTestId } from '../tests/dom';
import { createAgent } from './agent';
import { type ObservedChange, observe } from './observe';
import { entries } from './registry';

const cleanups: (() => void)[] = [];
afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
});

const plans = () => [
  { value: 'free', label: 'Free' },
  { value: 'pro', label: 'Pro' },
];

function listen(live?: boolean) {
  const changes: ObservedChange[] = [];
  cleanups.push(observe(change => changes.push(change), { live }));
  return changes;
}

// A checkbox with its label, the way the lab renders one.
function Digest(props: {
  checked?: boolean;
  onCheckedChange?: (checked: unknown, details: ChangeDetails) => void;
}) {
  return (
    <Checkbox.Root data-testid='digest' {...props}>
      <Checkbox.Control />
      <Checkbox.Label>Send a weekly digest</Checkbox.Label>
      <Checkbox.Input data-testid='digest-input' />
    </Checkbox.Root>
  );
}

const clickDigest = () => fireEvent.click(screen.getByTestId('digest-input'));

function Password() {
  return (
    <input data-testid='password' type='password' aria-label='Password' ref={useNativeField()} />
  );
}

// What a person's typing sends: a trusted keydown, then the input.
function typeInto(el: HTMLInputElement, value: string) {
  fireEvent(el, trustedEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true })));
  el.value = value;
  fireEvent(el, trustedEvent(new Event('input', { bubbles: true })));
}

// A dial whose `value` a drag changes in steps and commits on release, and
// whose `turns` change without commits.
interface DialOptions {
  onValueChange?: (value: number, details: ChangeDetails<'drag' | 'imperative'>) => void;
  onValueCommit?: (value: number, details: CommitDetails<'drag'> & { handle: string }) => void;
}
const dial = definePrimitive({
  name: 'dial',
  options: { onValueChange: 'callback', onValueCommit: 'callback' },
  state: (_options: DialOptions) => ({ value: 0, turns: 0 }),
  commits: ['value'],
  api: ctx => {
    const change = createChange(ctx);
    const commit = createCommit(ctx);
    return {
      drag: (value: number) => change('value', value, { reason: 'drag' }),
      release: () => commit('value', ctx.store.get().value, { reason: 'drag', handle: 'outer' }),
      setValue: (value: number) => change('value', value, { reason: 'imperative' }),
      turn: () => change('turns', ctx.store.get().turns + 1, { reason: 'drag' }),
    };
  },
  slots: { root: {} },
});

// What a mouse does, without the trusted events jsdom can't send.
const withMouse = (run: () => void) => withSource('mouse', run);

function mountDial(options: DialOptions = {}) {
  const instance = dial.create(options, 'volume');
  instance.connect();
  cleanups.push(() => instance.disconnect());
  return instance.api;
}

describe('observe', () => {
  it("reports an agent's change with the source agent and the ref its snapshot uses", async () => {
    const changes = listen();
    const agent = createAgent();
    render(<Digest />);
    const [{ ref } = { ref: '' }] = agent.snapshot().filter(component => !component.offPage);
    await agent.act({
      steps: [{ ref: 'Send a weekly digest', action: 'setChecked', args: [true] }],
    });
    expect(changes).toEqual([
      expect.objectContaining({ ref, key: 'checked', value: true, source: 'agent' }),
    ]);
  });

  it("reports a person's change with the component's label, the reason and the source", () => {
    const changes = listen();
    render(<Digest />);
    clickDigest();
    expect(changes).toEqual([
      {
        ref: expect.stringMatching(/^c\d+$/),
        component: 'checkbox',
        id: expect.any(String),
        label: 'Send a weekly digest',
        key: 'checked',
        value: true,
        previous: false,
        reason: expect.any(String),
        source: expect.not.stringMatching(/^agent$/),
      },
    ]);
  });

  it("reports a controlled component's change when it's asked for, before the owner passes it back", () => {
    const changes = listen();
    render(<Digest checked={false} />);
    clickDigest();
    expect(changes).toEqual([expect.objectContaining({ key: 'checked', value: true })]);
  });

  it('leaves out a change the app canceled', () => {
    const changes = listen();
    const cancel = (_checked: unknown, details: ChangeDetails) => details.cancel();
    render(<Digest onCheckedChange={cancel} />);
    clickDigest();
    expect(changes).toEqual([]);
  });

  it("redacts a password field's value", async () => {
    const changes = listen();
    render(<Password />);
    // Input tracking installs a microtask after the instance is made.
    await act(async () => undefined);
    typeInto(byTestId('password', HTMLInputElement), 'hunter2');
    expect(changes).toEqual([
      expect.objectContaining({ label: 'Password', key: 'value', value: '[redacted]' }),
    ]);
  });

  // Ours: the agent's `redact` (3930e19a) applied to `observe` too.
  it("a secret list's open isn't redacted, and what it holds still is", async () => {
    const changes = listen();
    render(
      <div data-agent-secret=''>
        <Select.Root items={plans}>
          <Select.Trigger aria-label='Plan' />
          <Select.Positioner>
            <Select.Content />
          </Select.Positioner>
        </Select.Root>
      </div>,
    );
    createAgent().snapshot();
    await createAgent().act({
      steps: [
        { ref: 'Plan', action: 'setOpen', args: [true] },
        { ref: 'Plan', action: 'setValue', args: ['free'] },
      ],
    });
    expect(changes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ label: 'Plan', key: 'open', value: true, previous: false }),
        expect.objectContaining({ label: 'Plan', key: 'value', value: '[redacted]' }),
      ]),
    );
  });

  it('stops when the returned function runs', () => {
    const listener = rs.fn();
    const stop = observe(listener);
    render(<Digest />);
    stop();
    clickDigest();
    expect(listener).not.toHaveBeenCalled();
  });

  it('reports a key the component commits once per commit, from the value before the interaction', () => {
    const changes = listen();
    const volume = mountDial();
    withMouse(() => {
      volume.drag(10);
      volume.drag(20);
      volume.drag(30);
    });
    expect(changes).toEqual([]);
    withMouse(() => {
      volume.release();
      volume.drag(40);
      volume.release();
    });
    expect(changes).toEqual([
      expect.objectContaining({
        key: 'value',
        value: 30,
        previous: 0,
        reason: 'drag',
        source: 'mouse',
      }),
      expect.objectContaining({ key: 'value', value: 40, previous: 30 }),
    ]);
  });

  it('with live, reports every step and no commits', () => {
    const changes = listen(true);
    const volume = mountDial();
    withMouse(() => {
      volume.drag(10);
      volume.drag(20);
      volume.release();
    });
    expect(changes).toEqual([
      expect.objectContaining({ key: 'value', value: 10, previous: 0 }),
      expect.objectContaining({ key: 'value', value: 20, previous: 10 }),
    ]);
  });

  it('reports a committed key set from code as it changes, and the next commit starts from it', () => {
    const changes = listen();
    const volume = mountDial();
    volume.setValue(50);
    // A commit with no steps before it, like one a call from code makes, isn't reported again.
    volume.release();
    withMouse(() => {
      volume.drag(60);
      volume.release();
    });
    expect(changes).toEqual([
      expect.objectContaining({ value: 50, previous: 0, reason: 'imperative' }),
      expect.objectContaining({ value: 60, previous: 50, reason: 'drag', source: 'mouse' }),
    ]);
  });

  it('reports a call inside `withSource` to a key the component commits at once', () => {
    const changes = listen();
    const volume = mountDial();
    withSource('keyboard', () => volume.setValue(80));
    expect(changes).toEqual([
      expect.objectContaining({ key: 'value', value: 80, source: 'keyboard' }),
    ]);
  });

  it("reports every change to a key the component doesn't commit", () => {
    const changes = listen();
    const volume = mountDial();
    withMouse(() => {
      volume.turn();
      volume.turn();
    });
    expect(changes).toEqual([
      expect.objectContaining({ key: 'turns', value: 1, previous: 0 }),
      expect.objectContaining({ key: 'turns', value: 2, previous: 1 }),
    ]);
  });

  it("a slider's drag is one change when it ends, and onValueCommit names its thumb", async () => {
    const changes = listen(false);
    const steps = listen(true);
    const onValueCommit = rs.fn();
    render(
      <Slider.Root data-testid='slider' defaultValue={[0]} onValueCommit={onValueCommit}>
        <Slider.Control>
          <Slider.Track>
            <Slider.Range />
          </Slider.Track>
          <Slider.Thumb index={0} aria-label='Volume' data-testid='thumb' />
        </Slider.Control>
      </Slider.Root>,
    );
    await act(async () => undefined);
    // Ours: a trusted key step (a change, then its commit) stands in for upstream's drag.
    fireEvent(
      screen.getByTestId('thumb'),
      trustedEvent(new KeyboardEvent('keydown', { key: 'PageUp', bubbles: true })),
    );
    expect(steps).toEqual([
      expect.objectContaining({ component: 'slider', key: 'value', value: [10], previous: [0] }),
    ]);
    expect(changes).toEqual([
      expect.objectContaining({
        component: 'slider',
        label: 'Volume',
        key: 'value',
        value: [10],
        previous: [0],
        reason: 'step-key',
        source: 'keyboard',
      }),
    ]);
    expect(onValueCommit).toHaveBeenCalledWith(
      [10],
      expect.objectContaining({ reason: 'step-key', thumb: 0 }),
    );
  });

  it('StrictMode and Activity keep one entry and one ref per component', () => {
    const changes = listen();
    const tree = (mode: 'hidden' | 'visible') => (
      <StrictMode>
        <Activity mode={mode}>
          <Digest />
        </Activity>
      </StrictMode>
    );
    const { rerender } = render(tree('visible'));
    const checkboxes = () =>
      [...entries.values()].filter(entry => entry.component === 'checkbox').length;
    expect(checkboxes()).toBe(1);
    clickDigest();
    rerender(tree('hidden'));
    expect(checkboxes()).toBe(0);
    rerender(tree('visible'));
    expect(checkboxes()).toBe(1);
    // The snapshot names it by its old ref before any change does.
    // Earlier tests' components follow with offPage.
    const onPage = createAgent()
      .snapshot()
      .filter(component => !component.offPage);
    expect(onPage).toEqual([
      expect.objectContaining({ ref: changes[0]?.ref, label: 'Send a weekly digest' }),
    ]);
    clickDigest();
    expect(changes).toHaveLength(2);
    expect(changes[0]?.ref).toMatch(/^c\d+$/);
    expect(changes[1]?.ref).toBe(changes[0]?.ref);
    expect(checkboxes()).toBe(1);
  });

  it('agent.subscribe hears the same changes', () => {
    const agent = createAgent();
    const heard = rs.fn();
    cleanups.push(agent.subscribe(heard));
    const changes = listen();
    render(<Digest />);
    clickDigest();
    expect(heard).toHaveBeenCalledTimes(1);
    expect(heard).toHaveBeenCalledWith(changes[0]);
  });

  it('agent.subscribe leaves out a change to a hidden component, which observe reports', () => {
    const agent = createAgent();
    const heard = rs.fn();
    cleanups.push(agent.subscribe(heard));
    const changes = listen();
    render(<Digest />);
    cleanups.push(() => {
      document.body.hidden = false;
    });
    document.body.hidden = true;
    clickDigest();
    expect(heard).not.toHaveBeenCalled();
    expect(changes).toHaveLength(1);
    document.body.hidden = false;
    clickDigest();
    expect(heard).toHaveBeenCalledTimes(1);
    expect(heard).toHaveBeenCalledWith(changes[1]);
  });

  // Ours: the dial, connected with no element bound, stands in for upstream's unbound checkbox.
  it('agent.subscribe hears a component before its element binds', () => {
    const agent = createAgent();
    const heard = rs.fn();
    cleanups.push(agent.subscribe(heard));
    mountDial().setValue(3);
    expect(heard).toHaveBeenCalledTimes(1);
  });

  // Ours: a popover inside a hidden region stands in for upstream's hidden collapsible panel.
  it("agent.subscribe hears a panel open and close while it's hidden", () => {
    const agent = createAgent();
    const heard: unknown[] = [];
    cleanups.push(agent.subscribe(({ key, value }) => heard.push([key, value])));
    render(
      <div hidden>
        <Popover.Root>
          <Popover.Trigger data-testid='details'>Details</Popover.Trigger>
          <Popover.Positioner>
            <Popover.Content aria-label='Details'>More</Popover.Content>
          </Popover.Positioner>
        </Popover.Root>
      </div>,
    );
    fireEvent.click(screen.getByTestId('details'));
    fireEvent.click(screen.getByTestId('details'));
    expect(heard).toEqual([
      ['open', true],
      ['open', false],
    ]);
  });
});
