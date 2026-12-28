// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// Item labels on number-valued lists, and text that is one item's value and
// another item's label (3afbcab7). Ours: React parts stand in for `bind`, and our
// select's values are strings, so a test-local `stepper` primitive holds the
// number-valued cases, and the number-valued select cases are left out. Our
// command has no data `items` or `onAction`: its rendered items are its
// commands and an item's `onClick` its action.
import { afterEach, expect, it, rs } from '@rstest/core';
import { act, cleanup, render } from '@testing-library/react';

import { createChange } from '../kernel/createChange';
import { definePrimitive } from '../kernel/definePrimitive';
import { createParts } from '../react/createParts';
import * as Command from '../react/parts/command/Command';
import * as Select from '../react/parts/select/Select';
import * as Tabs from '../react/parts/tabs/Tabs';
import { type Agent, createAgent } from './index';
import { offPage } from './registry';

afterEach(() => {
  cleanup();
  offPage.clear();
  rs.useRealTimers();
});

type Item = { value: number; label: string };

const stepper = definePrimitive({
  name: 'stepper',
  state: (options: { items: Item[]; pending?: boolean; fails?: boolean }) => ({
    value: 1,
    pending: false,
    items: options.items,
  }),
  api: ctx => {
    const change = createChange(ctx);
    return {
      setValue: (value: number) => {
        if (ctx.options().fails) {
          throw new Error('The server is down.');
        }
        change('value', value, { reason: 'imperative' });
        ctx.store.set({ pending: ctx.options().pending ?? false });
        return true;
      },
    };
  },
  agent: {
    actions: { setValue: (api, value: number) => api.setValue(value) },
    items: (_api, state) => state.items,
  },
  slots: { root: {} },
});
const Stepper = createParts(stepper, { root: 'div' });

function mountStepper(
  items: Item[] = [
    { value: 1, label: 'Account' },
    { value: 2, label: 'Team' },
  ],
  options: { pending?: boolean; fails?: boolean } = {},
) {
  render(<Stepper.Root aria-label='Signup' items={items} {...options} />);
  const agent = createAgent();
  const value = () => agent.snapshot().find(found => found.label === 'Signup')?.value;
  return { agent, value };
}

function Project({ multiple }: { multiple?: boolean }) {
  const items = () => [
    { value: '2', label: 'Website' },
    { value: '3', label: '2' },
  ];
  return (
    <Select.Root items={items} multiple={multiple}>
      <Select.Trigger aria-label='Project' />
    </Select.Root>
  );
}

const readValue = (agent: Agent, label: string) =>
  agent.snapshot().find(found => found.label === label)?.value;

it("setValue names an item of a list that doesn't open, whose values are numbers, by its label", async () => {
  const { agent, value } = mountStepper();
  const outcome = await agent.act({
    steps: [{ ref: 'Signup', action: 'setValue', args: ['Team'] }],
  });
  expect(outcome.ok, outcome.error?.message).toBe(true);
  expect(value()).toBe(2);
});

it("setValue with a number as text still sets that number on a list that doesn't open", async () => {
  const { agent, value } = mountStepper();
  await agent.act({ steps: [{ ref: 'Signup', action: 'setValue', args: ['2'] }] });
  expect(value()).toBe(2);
});

const warning =
  /^"2" is the value of "Website", which this step chose, and the label of the item with value 3\.$/;

it("text that is one item's value and another item's label takes the value, with a warning", async () => {
  render(<Project />);
  const agent = createAgent();
  const outcome = await agent.act({ steps: [{ ref: 'Project', action: 'setValue', args: ['2'] }] });
  expect(outcome.ok, outcome.error?.message).toBe(true);
  expect(outcome.steps[0]?.warning).toMatch(warning);
  // Ours: a select reads back its item's label.
  expect(readValue(agent, 'Project')).toBe('Website');
});

it('a number the agent sends is a value, with no warning', async () => {
  render(<Project />);
  const agent = createAgent();
  const outcome = await agent.act({ steps: [{ ref: 'Project', action: 'setValue', args: [2] }] });
  expect(outcome.ok, outcome.error?.message).toBe(true);
  expect(outcome.steps[0]?.warning).toBeUndefined();
  // Ours: a select reads back its item's label.
  expect(readValue(agent, 'Project')).toBe('Website');
});

it("each value in a list that is another item's label takes the value, with a warning", async () => {
  render(<Project multiple />);
  const agent = createAgent();
  const outcome = await agent.act({
    steps: [{ ref: 'Project', action: 'setValue', args: [['2']] }],
  });
  expect(outcome.ok, outcome.error?.message).toBe(true);
  expect(outcome.steps[0]?.warning).toMatch(warning);
  expect(readValue(agent, 'Project')).toEqual(['Website']);
});

it('a number as text whose item has it as its label too stays a number', async () => {
  const { agent, value } = mountStepper([
    { value: 1, label: 'One' },
    { value: 2, label: '2' },
  ]);
  await agent.act({ steps: [{ ref: 'Signup', action: 'setValue', args: ['2'] }] });
  expect(value()).toBe(2);
});

it("a label that starts with another item's number names its own item on a list that doesn't open", async () => {
  const { agent, value } = mountStepper([
    { value: 2, label: 'Two' },
    { value: 5, label: '2 seats' },
  ]);
  const outcome = await agent.act({
    steps: [{ ref: 'Signup', action: 'setValue', args: ['2 seats'] }],
  });
  expect(outcome.ok, outcome.error?.message).toBe(true);
  expect(outcome.steps[0]?.warning).toBeUndefined();
  expect(value()).toBe(5);
});

it('a numeral written another way is a label, not the value it reads as', async () => {
  const { agent, value } = mountStepper([
    { value: 7, label: 'Seven' },
    { value: 12, label: '007' },
  ]);
  const outcome = await agent.act({
    steps: [{ ref: 'Signup', action: 'setValue', args: ['007'] }],
  });
  expect(outcome.ok, outcome.error?.message).toBe(true);
  expect(outcome.steps[0]?.warning).toBeUndefined();
  expect(value()).toBe(12);
});

it('a step that fails keeps its warning in its error', async () => {
  const { agent } = mountStepper(
    [
      { value: 1, label: 'One' },
      { value: 2, label: 'Two' },
      { value: 3, label: '2' },
    ],
    { fails: true },
  );
  const outcome = await agent.act({ steps: [{ ref: 'Signup', action: 'setValue', args: ['2'] }] });
  expect(outcome.error?.message).toMatch(
    /The server is down\. "2" is the value of "Two", which this step chose, and the label of the item with value 3\.$/,
  );
});

it('a step still running keeps its warning', async () => {
  rs.useFakeTimers();
  const { agent, value } = mountStepper(
    [
      { value: 1, label: 'One' },
      { value: 2, label: 'Two' },
      { value: 3, label: '2' },
    ],
    { pending: true },
  );
  const outcome = agent.act({ steps: [{ ref: 'Signup', action: 'setValue', args: ['2'] }] });
  await rs.advanceTimersByTimeAsync(16000);
  const { steps } = await outcome;
  expect(steps[0]?.result).toBe('setValue is still running.');
  expect(steps[0]?.warning).toBe(
    '"2" is the value of "Two", which this step chose, and the label of the item with value 3.',
  );
  expect(value()).toBe(2);
});

it("text that names no item of a list that doesn't open still takes a number", async () => {
  const { agent, value } = mountStepper();
  const outcome = await agent.act({
    steps: [{ ref: 'Signup', action: 'setValue', args: ['Billing'] }],
  });
  expect(outcome.error?.message).toMatch(/^stepper c\d+ takes a number\.$/);
  expect(value()).toBe(1);
});

it("a press of a tab by its label works when its value is another tab's label", async () => {
  const onValueChange = rs.fn();
  render(
    <Tabs.Root defaultValue='account' onValueChange={onValueChange}>
      <Tabs.List aria-label='Settings'>
        <Tabs.Trigger value='billing'>Account</Tabs.Trigger>
        <Tabs.Trigger value='account'>Billing</Tabs.Trigger>
      </Tabs.List>
    </Tabs.Root>,
  );
  const outcome = await createAgent().act({
    steps: [{ ref: 'Settings', action: 'press', args: ['Account'] }],
  });
  expect(outcome.ok, outcome.error?.message).toBe(true);
  expect(onValueChange).toHaveBeenLastCalledWith('billing', expect.anything());
});

function Commands({ onAction }: { onAction?: (value: string) => void }) {
  return (
    <Command.Root>
      <Command.Input aria-label='Search commands' />
      <Command.List>
        <Command.Item value='2' onClick={() => onAction?.('2')}>
          Website
        </Command.Item>
        <Command.Item value='3' onClick={() => onAction?.('3')}>
          2
        </Command.Item>
      </Command.List>
    </Command.Root>
  );
}

it("search text that is one item's value and another item's label is searched for", async () => {
  render(<Commands />);
  const outcome = await createAgent().act({
    steps: [{ ref: 'Search commands', action: 'setQuery', args: ['2'] }],
  });
  expect(outcome.ok, outcome.error?.message).toBe(true);
  expect(outcome.steps[0]?.warning).toBeUndefined();
});

it("a run with no command runs the highlighted one when its value is another command's label", async () => {
  const onAction = rs.fn();
  render(<Commands onAction={onAction} />);
  // Ours: the first command is highlighted once the list settles.
  await act(async () => undefined);
  const outcome = await createAgent().act({
    steps: [{ ref: 'Search commands', action: 'run' }],
  });
  expect(outcome.ok, outcome.error?.message).toBe(true);
  expect(outcome.steps[0]?.warning).toBeUndefined();
  expect(onAction.mock.calls[0]?.[0]).toBe('2');
});
