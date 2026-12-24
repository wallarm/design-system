// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// The history: undo, seek and staged changes, through the public entry.
// Ours: React parts stand in for `bind`, plain inputs join through
// `useNativeField`, a person's edit is an input or key event under
// `withSource`, and state is read back through the agent's `snapshot`.
import type { ComponentProps, ReactNode } from 'react';

import { afterEach, describe, expect, it } from '@rstest/core';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';

import { createController } from '../kernel/controller';
import * as Checkbox from '../react/parts/checkbox/Checkbox';
import { InputRoot } from '../react/parts/input/Input';
import * as NumberInput from '../react/parts/numberInput/NumberInput';
import * as Tabs from '../react/parts/tabs/Tabs';
import { useNativeField } from '../react/useNativeField';
import { ofType } from '../tests/dom';
import {
  type Agent,
  createAgent,
  createHistory,
  describeEntry,
  type ObservedChange,
  observe,
  stageChanges,
  withSource,
} from './index';
import { offPage } from './registry';

let cleanups: (() => void)[] = [];
afterEach(() => {
  for (const run of cleanups) run();
  cleanups = [];
  cleanup();
  offPage.clear();
});

type Details = { source: string; cancel(): void };

function Digest(props: {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: unknown, details: Details) => void;
}) {
  return (
    <Checkbox.Root {...props}>
      <Checkbox.Control />
      <Checkbox.Label>Weekly digest</Checkbox.Label>
      <Checkbox.Input />
    </Checkbox.Root>
  );
}

function Field(props: {
  label: string;
  type?: string;
  defaultValue?: string;
  'data-agent-human'?: string;
}) {
  const { label, ...rest } = props;
  const ref = useNativeField();
  return <input aria-label={label} ref={ref} {...rest} />;
}

const checkedOf = (agent: Agent, label: string) =>
  agent.snapshot().find(component => component.label === label && !component.offPage)?.checked;
const fieldValue = (label: string) => ofType(screen.getByLabelText(label), HTMLInputElement).value;

function deferred() {
  let resolve = (): void => undefined;
  const promise = new Promise<void>(done => {
    resolve = done;
  });
  return { promise, resolve };
}

// A checked checkbox the agent checked, whose change callback refuses once `refusing` is set.
async function checkedByAgent() {
  const agent = createAgent();
  const history = createHistory(agent);
  let refusing = false;
  const onCheckedChange = (_checked: unknown, details: Details) => {
    if (refusing) {
      details.cancel();
    }
  };
  render(<Digest onCheckedChange={onCheckedChange} />);
  cleanups.push(history.destroy);
  const [{ ref } = { ref: '' }] = agent.snapshot();
  await agent.act({ steps: [{ ref, action: 'setChecked', args: [true] }] });
  return {
    agent,
    history,
    refuse: () => {
      refusing = true;
    },
  };
}

describe('history', () => {
  it('undo puts back what the agent changed', async () => {
    const { agent, history } = await checkedByAgent();
    expect(await history.undoSource('agent')).toEqual([]);
    expect(checkedOf(agent, 'Weekly digest')).toBe(false);
    expect(history.entries()[0]?.reverted).toBe(true);
  });

  it('an undo a change callback refuses is reported, and its entry stays applied', async () => {
    const { agent, history, refuse } = await checkedByAgent();
    refuse();
    expect(await history.undoSource('agent')).toEqual([
      expect.objectContaining({ key: 'checked', value: false }),
    ]);
    expect(checkedOf(agent, 'Weekly digest')).toBe(true);
    expect(history.entries()[0]?.reverted).toBeUndefined();
  });

  it('a seek a change callback refuses is reported, and the position stays', async () => {
    const { agent, history, refuse } = await checkedByAgent();
    refuse();
    expect(await history.seek(0)).toEqual([
      expect.objectContaining({ key: 'checked', value: false }),
    ]);
    expect(checkedOf(agent, 'Weekly digest')).toBe(true);
    expect(history.position()).toBe(1);
  });

  it("an undo a controlled owner doesn't take is reported, and its entry stays applied", async () => {
    const agent = createAgent();
    const history = createHistory(agent);
    cleanups.push(history.destroy);
    const owner = { accepting: true };
    // Ours: a controlled owner re-renders with the value it takes, and with the old one when it doesn't.
    const { rerender } = render(<Digest checked={false} />);
    const onCheckedChange = (checked: unknown) => {
      rerender(
        <Digest
          checked={owner.accepting ? checked === true : true}
          onCheckedChange={onCheckedChange}
        />,
      );
    };
    rerender(<Digest checked={false} onCheckedChange={onCheckedChange} />);
    const [{ ref } = { ref: '' }] = agent.snapshot();
    await agent.act({ steps: [{ ref, action: 'setChecked', args: [true] }] });
    expect(checkedOf(agent, 'Weekly digest')).toBe(true);
    owner.accepting = false;
    expect(await history.undoSource('agent')).toEqual([
      expect.objectContaining({ key: 'checked', value: false }),
    ]);
    expect(checkedOf(agent, 'Weekly digest')).toBe(true);
    expect(history.entries()[0]?.reverted).toBeUndefined();
  });

  it('a replaced act method is rejected before restoring can bypass its guard', () => {
    const agent = createAgent();
    expect(() => createHistory({ ...agent, act: input => agent.act(input) })).toThrow(
      'createHistory requires an agent with the original act method returned by createAgent.',
    );
  });

  it('describes an entry in words', async () => {
    const { history } = await checkedByAgent();
    const [entry] = history.entries();
    expect(entry && describeEntry(entry)).toBe('Agent set Weekly digest to true');
  });

  for (const operation of ['undo', 'seek'] as const) {
    for (const target of ['same control', 'another control', 'no edit'] as const) {
      it(`${operation} preserves a human edit to ${target} while permission is pending`, async () => {
        let waiting = false;
        const started = deferred();
        const release = deferred();
        const agent = createAgent({
          allow: async () => {
            if (waiting) {
              started.resolve();
              await release.promise;
            }
            return true;
          },
        });
        const history = createHistory(agent, { coalesce: false });
        render(
          <>
            <Field label='First' defaultValue='initial' />
            <Field label='Second' defaultValue='untouched' />
          </>,
        );
        cleanups.push(history.destroy, release.resolve);
        expect(
          (await agent.act({ steps: [{ ref: 'First', action: 'setValue', args: ['agent'] }] })).ok,
        ).toBe(true);
        waiting = true;
        const work = operation === 'undo' ? history.undoSource('agent') : history.seek(0);
        await started.promise;
        if (target !== 'no edit') {
          const edited = target === 'same control' ? 'First' : 'Second';
          withSource('keyboard', () =>
            fireEvent.input(screen.getByLabelText(edited), { target: { value: 'human' } }),
          );
          expect(fieldValue(edited)).toBe('human');
        }
        release.resolve();
        const failed = await work;
        expect(fieldValue('First')).toBe(target === 'same control' ? 'human' : 'initial');
        expect(fieldValue('Second')).toBe(target === 'another control' ? 'human' : 'untouched');
        expect(failed).toHaveLength(target === 'same control' ? 1 : 0);
        if (target === 'same control' && operation === 'undo') {
          expect(history.entries()[0]?.reverted).toBeUndefined();
        }
        if (target !== 'no edit') {
          expect(history.entries()).toContainEqual(
            expect.objectContaining({ source: 'keyboard', value: 'human' }),
          );
        }
        expect(
          (await agent.act({ steps: [{ ref: 'First', action: 'setValue', args: ['later'] }] })).ok,
        ).toBe(true);
        expect(fieldValue('First')).toBe('later');
      });
    }

    for (const refusing of [false, true]) {
      it(`${operation} acknowledges decimal restoration with refusal ${refusing}`, async () => {
        let refuse = false;
        const onValueChange = (_value: unknown, details: { cancel(): void }) => {
          if (refuse) {
            details.cancel();
          }
        };
        render(
          <NumberInput.Root defaultValue={0.121} step={0.001} onValueChange={onValueChange}>
            <NumberInput.Input aria-label='Precision' />
          </NumberInput.Root>,
        );
        const agent = createAgent();
        const history = createHistory(agent, { coalesce: false });
        cleanups.push(history.destroy);
        expect(
          (await agent.act({ steps: [{ ref: 'Precision', action: 'setValue', args: [0.124] }] }))
            .ok,
        ).toBe(true);
        expect(fieldValue('Precision')).toBe('0.124');
        refuse = refusing;
        const failed =
          operation === 'undo' ? await history.undoSource('agent') : await history.seek(0);
        expect(fieldValue('Precision')).toBe(refusing ? '0.124' : '0.121');
        expect(failed).toHaveLength(refusing ? 1 : 0);
        if (operation === 'undo') {
          expect(!!history.entries()[0]?.reverted).toBe(!refusing);
        } else {
          expect(history.position()).toBe(refusing ? 1 : 0);
        }
      });
    }
  }
});

// Ported from history-live.test.ts.
describe('history with a live edit', () => {
  for (const operation of ['undo', 'seek'] as const) {
    for (const edited of [false, true]) {
      it(`${operation} preserves an unfinished human edit with default coalescing: ${edited}`, async () => {
        let waiting = false;
        const started = deferred();
        const permission = deferred();
        const agent = createAgent({
          allow: async () => {
            if (waiting) {
              started.resolve();
              await permission.promise;
            }
            return true;
          },
        });
        const history = createHistory(agent);
        const changes: ObservedChange[] = [];
        const stop = observe(change => changes.push(change), { live: true });
        render(
          <NumberInput.Root defaultValue={1}>
            <NumberInput.Input aria-label='Count' />
          </NumberInput.Root>,
        );
        cleanups.push(history.destroy, stop, permission.resolve);

        expect(
          (await agent.act({ steps: [{ ref: 'Count', action: 'setValue', args: [2] }] })).ok,
        ).toBe(true);
        waiting = true;
        const work = operation === 'undo' ? history.undoSource('agent') : history.seek(0);
        await started.promise;
        if (edited) {
          // Ours: the person's step is an ArrowUp on the input, not an api call.
          withSource('keyboard', () =>
            fireEvent.keyDown(screen.getByLabelText('Count'), { key: 'ArrowUp' }),
          );
          expect(fieldValue('Count')).toBe('3');
          expect(changes.at(-1)).toMatchObject({ source: 'keyboard', key: 'value', value: 3 });
          expect(history.entries()).toHaveLength(1);
        }
        permission.resolve();
        expect(await work).toHaveLength(edited ? 1 : 0);
        expect(fieldValue('Count')).toBe(edited ? '3' : '1');
        if (operation === 'undo') {
          expect(!!history.entries()[0]?.reverted).toBe(!edited);
        } else {
          expect(history.position()).toBe(edited ? 1 : 0);
        }
        expect(
          (await agent.act({ steps: [{ ref: 'Count', action: 'setValue', args: [4] }] })).ok,
        ).toBe(true);
        expect(fieldValue('Count')).toBe('4');
      });
    }
  }
});

// Ours (R282): what a person's undo keeps of the agent's rules.
describe("a person's undo", () => {
  it("a person's undo still can't put back a human-only or secret field", async () => {
    const agent = createAgent();
    const history = createHistory(agent);
    cleanups.push(history.destroy);
    render(
      <>
        <Field label='Owner' defaultValue='Ada' data-agent-human='' />
        <Field label='PIN' type='password' defaultValue='1234' />
        <Field label='Name' defaultValue='Edge' />
      </>,
    );
    for (const label of ['Owner', 'PIN', 'Name']) {
      withSource('keyboard', () =>
        fireEvent.input(screen.getByLabelText(label), { target: { value: 'new' } }),
      );
    }
    expect(history.entries()).toHaveLength(3);
    // Newest first, after UI SDK 956a58b2.
    expect(await history.seek(0, { by: 'person' })).toMatchObject([
      { key: 'value', value: '[redacted]' },
      { key: 'value', value: 'Ada' },
    ]);
    expect(['Owner', 'PIN', 'Name'].map(fieldValue)).toEqual(['new', 'new', 'Edge']);
  });

  for (const [who, source] of [
    ["a person's edit", 'keyboard'],
    ["the app's own change", 'programmatic'],
  ] as const) {
    it(`${who} during their undo wins`, async () => {
      let waiting = false;
      const started = deferred();
      const permission = deferred();
      const agent = createAgent({
        allow: async () => {
          if (waiting) {
            started.resolve();
            await permission.promise;
          }
          return true;
        },
      });
      const history = createHistory(agent);
      cleanups.push(history.destroy, permission.resolve);
      render(<Field label='Name' defaultValue='initial' />);
      await agent.act({ steps: [{ ref: 'Name', action: 'setValue', args: ['agent'] }] });
      waiting = true;
      const work = history.undoSource('agent', { by: 'person' });
      await started.promise;
      withSource(source, () =>
        fireEvent.input(screen.getByLabelText('Name'), { target: { value: 'later' } }),
      );
      permission.resolve();
      expect(await work).toHaveLength(1);
      expect(fieldValue('Name')).toBe('later');
      expect(history.entries()).toMatchObject([
        { source: 'agent', value: 'agent' },
        { source, value: 'later' },
      ]);
      expect(history.entries()[0]?.reverted).toBeUndefined();
    });
  }

  it('a change the undo causes on a control it puts back next leaves that one to the undo', async () => {
    const agent = createAgent();
    const history = createHistory(agent);
    cleanups.push(history.destroy);
    const seats =
      createController<
        Required<NonNullable<ComponentProps<typeof NumberInput.Root>['controller']>>
      >();
    const onCheckedChange = (checked: unknown) => {
      if (!checked) seats.setValue(0);
    };
    render(
      <>
        <Digest onCheckedChange={onCheckedChange} />
        <NumberInput.Root defaultValue={5} controller={seats}>
          <NumberInput.Input aria-label='Seats' />
        </NumberInput.Root>
      </>,
    );
    // The undo goes newest first (UI SDK 956a58b2), so the digest, set last, goes back first.
    await agent.act({
      steps: [
        { ref: 'Seats', action: 'setValue', args: [9] },
        { ref: 'Weekly digest', action: 'setChecked', args: [true] },
      ],
    });
    expect(await history.undoSource('agent', { by: 'person' })).toEqual([]);
    expect(fieldValue('Seats')).toBe('5');
  });

  it("the app's own change while a step of the undo settles wins", async () => {
    const agent = createAgent();
    const history = createHistory(agent);
    cleanups.push(history.destroy);
    const seats =
      createController<
        Required<NonNullable<ComponentProps<typeof NumberInput.Root>['controller']>>
      >();
    const onCheckedChange = (checked: unknown) => {
      if (!checked) setTimeout(() => seats.setValue(3), 1);
    };
    render(
      <>
        <Digest onCheckedChange={onCheckedChange} />
        <NumberInput.Root defaultValue={5} controller={seats}>
          <NumberInput.Input aria-label='Seats' />
        </NumberInput.Root>
      </>,
    );
    // The undo goes newest first (UI SDK 956a58b2), so the digest, set last, goes back first.
    await agent.act({
      steps: [
        { ref: 'Seats', action: 'setValue', args: [9] },
        { ref: 'Weekly digest', action: 'setChecked', args: [true] },
      ],
    });
    expect(await history.undoSource('agent', { by: 'person' })).toHaveLength(1);
    expect(fieldValue('Seats')).toBe('3');
    expect(history.entries().at(-1)).toMatchObject({
      source: 'programmatic',
      previous: 9,
      value: 3,
    });
  });
});

// Ported from canvas-blocks.test.ts ("stageChanges").
describe('stageChanges', () => {
  it('revert leaves a filled password field as staged and resolves with it', async () => {
    const agent = createAgent();
    render(
      <>
        <Field label='PIN' type='password' defaultValue='1234' />
        <Field label='Name' />
      </>,
    );
    const staged = await stageChanges(agent, [
      { ref: 'PIN', value: '9999' },
      { ref: 'Name', value: 'Ada' },
    ]);
    expect(staged.applied.map(change => change.before)).toEqual(['[redacted]', '']);
    expect(await staged.revert()).toMatchObject([
      { key: 'value', before: '[redacted]', value: '9999' },
    ]);
    expect([fieldValue('PIN'), fieldValue('Name')]).toEqual(['9999', '']);
  });

  it("finds a control by ref past the snapshot's limit", async () => {
    const agent = createAgent();
    const labels = Array.from({ length: 120 }, (_, i) => `Field ${i}`);
    render(
      <div>
        {labels.map(label => (
          <Field key={label} label={label} />
        ))}
      </div>,
    );
    const found = await agent.query({ text: 'Field 119' });
    const ref = Array.isArray(found) ? (found[0]?.ref ?? '') : '';
    const staged = await stageChanges(agent, [{ ref, value: 'Ada' }]);
    expect(staged.applied).toHaveLength(1);
    expect(fieldValue('Field 119')).toBe('Ada');
  });

  it('puts values on through the bridge and reverts them', async () => {
    const agent = createAgent();
    render(
      <Checkbox.Root>
        <Checkbox.Control />
        <Checkbox.Label>Wi-Fi</Checkbox.Label>
        <Checkbox.Input />
      </Checkbox.Root>,
    );
    const staged = await stageChanges(agent, [
      { ref: 'Wi-Fi', key: 'checked', value: true },
      { ref: 'Nothing here', value: 1 },
    ]);
    expect(checkedOf(agent, 'Wi-Fi')).toBe(true);
    expect(staged.applied).toHaveLength(1);
    await act(() => staged.revert());
    expect(checkedOf(agent, 'Wi-Fi')).toBe(false);
  });
});

// Tabs whose Notifications panel holds a "Weekly digest" checkbox, mounted while it's selected, as
// an adapter renders it. Ours: a tabs panel is in the page only while selected.
function Settings({ onSelect }: { onSelect?: (value: string) => void }) {
  return (
    <Tabs.Root defaultValue='general' onValueChange={onSelect}>
      <Tabs.List aria-label='Settings'>
        <Tabs.Trigger value='general'>General</Tabs.Trigger>
        <Tabs.Trigger value='members'>Members</Tabs.Trigger>
        <Tabs.Trigger value='notifications'>Notifications</Tabs.Trigger>
      </Tabs.List>
      <Tabs.Content value='general'>General settings</Tabs.Content>
      <Tabs.Content value='members'>Members settings</Tabs.Content>
      <Tabs.Content value='notifications'>
        <Digest defaultChecked />
      </Tabs.Content>
    </Tabs.Root>
  );
}

function mountSettings(onSelect?: (value: string) => void, extra?: ReactNode) {
  const agent = createAgent();
  const history = createHistory(agent);
  cleanups.push(history.destroy);
  render(
    <>
      <Settings onSelect={onSelect} />
      {extra}
    </>,
  );
  const tab = () =>
    agent.snapshot().find(component => component.label === 'Settings' && !component.offPage)?.value;
  return { agent, history, tab, digest: () => checkedOf(agent, 'Weekly digest') };
}

const turnOffDigest = {
  steps: [{ ref: 'Weekly digest', action: 'setChecked', args: [false] }],
};

describe('history behind a tab', () => {
  it('a step behind a closed tab records the tab it selects, not the tabs it looked behind', async () => {
    const { agent, history } = mountSettings();
    expect((await agent.act(turnOffDigest)).ok).toBe(true);
    expect(history.entries().map(({ key, previous, value }) => [key, previous, value])).toEqual([
      ['value', 'general', 'notifications'],
      ['checked', true, false],
    ]);
  });

  it("what a tab's change callback edits while the bridge looks behind it is recorded", async () => {
    const viewed =
      createController<Required<NonNullable<ComponentProps<typeof InputRoot>['controller']>>>();
    const onSelect = (value: string) => viewed.setValue(value);
    const { agent, history } = mountSettings(
      onSelect,
      <InputRoot aria-label='Last viewed' defaultValue='general' controller={viewed} />,
    );
    expect((await agent.act(turnOffDigest)).ok).toBe(true);
    const of = (label: string) =>
      history
        .entries()
        .filter(entry => entry.label === label)
        .map(({ value }) => value);
    expect(of('Settings')).toEqual(['notifications']);
    expect(of('Last viewed')).toEqual([
      'members',
      'general',
      'notifications',
      'general',
      'notifications',
    ]);
  });

  it('seeking back over a step behind a tab puts the control back before the tab', async () => {
    const { agent, history, tab, digest } = mountSettings();
    expect((await agent.act(turnOffDigest)).ok).toBe(true);
    expect(await act(() => history.seek(0))).toEqual([]);
    expect(tab()).toBe('general');
    expect(await act(() => history.seek(history.entries().length))).toEqual([]);
    expect(tab()).toBe('notifications');
    expect(digest()).toBe(false);
  });

  it('undoing a step behind a tab puts the control back before the tab', async () => {
    const { agent, history, tab } = mountSettings();
    expect((await agent.act(turnOffDigest)).ok).toBe(true);
    expect(await act(() => history.undoSource('agent'))).toEqual([]);
    expect(tab()).toBe('general');
  });
});
