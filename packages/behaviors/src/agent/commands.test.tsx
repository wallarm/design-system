// Agent commands for a trigger menu (L2-05, ours): the page's components and their actions as
// trigger menu items, filtered by a sync `permits` and never by `allow`.
import { useState } from 'react';

import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, cleanup, render, screen } from '@testing-library/react';

import type { TriggerMenuDataItem } from '../primitives/triggerMenu/triggerMenuPrimitive';
import * as Checkbox from '../react/parts/checkbox/Checkbox';
import * as Dialog from '../react/parts/dialog/Dialog';
import * as Select from '../react/parts/select/Select';
import * as Tabs from '../react/parts/tabs/Tabs';
import {
  AGENT_ACTION_EVENT,
  type AgentAction,
  agentCommands,
  commandStep,
  createAgent,
} from './index';
import { offPage } from './registry';

afterEach(() => {
  cleanup();
  offPage.clear();
});

const settle = () => act(async () => undefined);

const plans = () => [
  { value: 'a', label: 'A' },
  { value: 'b', label: 'B' },
];

function Page({ onValueChange }: { onValueChange?: (value: unknown, details: unknown) => void }) {
  const [tab, setTab] = useState('general');
  const show = (value: unknown) => setTab(String(value));
  return (
    <>
      <Select.Root items={plans} data-testid='plan' onValueChange={onValueChange}>
        <Select.Trigger aria-label='Plan' />
        <Select.Positioner>
          <Select.Content />
        </Select.Positioner>
      </Select.Root>
      <div data-agent-confirm='Deletes the rule'>
        <Dialog.Root>
          <Dialog.Trigger>Delete rule</Dialog.Trigger>
        </Dialog.Root>
      </div>
      <Checkbox.Root data-testid='digest'>
        <Checkbox.Control />
        <Checkbox.Label>Send a digest</Checkbox.Label>
        <Checkbox.Input />
      </Checkbox.Root>
      <Tabs.Root value={tab} onValueChange={show}>
        <Tabs.List aria-label='Settings'>
          <Tabs.Trigger value='general' data-testid='tab-general'>
            General
          </Tabs.Trigger>
          <Tabs.Trigger value='advanced' data-testid='tab-advanced'>
            Advanced
          </Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value='general'>
          {tab === 'general' && (
            <Checkbox.Root>
              <Checkbox.Control />
              <Checkbox.Label>Public project</Checkbox.Label>
              <Checkbox.Input />
            </Checkbox.Root>
          )}
        </Tabs.Content>
        <Tabs.Content value='advanced'>Advanced settings</Tabs.Content>
      </Tabs.Root>
    </>
  );
}

// Mounts the page and closes the General tab, so its checkbox leaves the page.
async function mount(
  agent: ReturnType<typeof createAgent>,
  props: Parameters<typeof Page>[0] = {},
) {
  render(<Page {...props} />);
  await settle();
  const offRef = agent.snapshot().find(component => component.label === 'Public project')?.ref;
  expect(offRef).toBeDefined();
  await act(async () => {
    screen.getByTestId('tab-advanced').click();
  });
  expect(agent.snapshot().find(component => component.ref === offRef)?.offPage).toBe(true);
  return offRef;
}

describe('agentCommands', () => {
  it('listing commands never calls allow and leaves off-page components out', async () => {
    const allow = rs.fn(() => true);
    const agent = createAgent({ allow });
    const offRef = await mount(agent);
    const list = agentCommands(agent);
    expect(allow).not.toHaveBeenCalled();
    expect(list.length).toBeGreaterThan(0);
    expect(list.some(command => command.step.ref === offRef)).toBe(false);
    const setValue = list.find(
      command => command.step.action === 'setValue' && command.keywords.includes('select'),
    );
    expect(setValue?.value).toBe(`${setValue?.step.ref}.setValue`);
    expect(setValue?.label).toBe('Plan — setValue');
    expect(setValue?.keywords).toEqual(['select', 'setValue']);
    const digest = list.find(command => command.label === 'Send a digest — setChecked');
    expect(digest?.keywords).toEqual(['checkbox', 'setChecked', 'digest']);
    expect(setValue?.arguments?.[0]?.items).toEqual([
      { value: 'a', label: 'A' },
      { value: 'b', label: 'B' },
    ]);
  });

  it('permits filters, and a confirm mark is passed through', async () => {
    const agent = createAgent();
    await mount(agent);
    const permits = rs.fn((step: AgentAction) => step.action !== 'setOpen');
    const list = agentCommands(agent, { permits });
    expect(permits).toHaveBeenCalled();
    expect(permits).toHaveBeenCalledWith(expect.objectContaining({ args: [] }));
    for (const [step] of permits.mock.calls) {
      expect(step.args).toEqual([]);
    }
    expect(list.some(command => command.step.action === 'setOpen')).toBe(false);
    expect(agentCommands(agent).some(command => command.step.action === 'setOpen')).toBe(true);
    const dialog = agentCommands(agent).find(command => command.keywords.includes('dialog'));
    expect(dialog?.confirm).toBe('Deletes the rule');
    expect(agentCommands(agent, { actions: ['setChecked'] }).map(c => c.step.action)).toEqual(
      expect.arrayContaining(['setChecked']),
    );
    expect(
      agentCommands(agent, { actions: ['setChecked'] }).every(c => c.step.action === 'setChecked'),
    ).toBe(true);
  });

  it('a chosen command runs through act and allow', async () => {
    const allow = rs.fn(() => true);
    const agent = createAgent({ allow });
    const onValueChange = rs.fn();
    await mount(agent, { onValueChange });
    const heard: Event[] = [];
    const listener = (event: Event) => heard.push(event);
    document.addEventListener(AGENT_ACTION_EVENT, listener);
    try {
      const command = agentCommands(agent).find(
        c => c.step.action === 'setValue' && c.keywords.includes('select'),
      );
      if (!command) throw new Error('no setValue command');
      expect(commandStep(command)).toEqual(command.step);
      let outcome: unknown;
      await act(async () => {
        outcome = await agent.act({ steps: [commandStep(command, { value: 'b' })] });
      });
      expect(outcome).toEqual(expect.objectContaining({ ok: true }));
      expect(allow).toHaveBeenCalledTimes(1);
      expect(onValueChange).toHaveBeenCalledTimes(1);
      expect(onValueChange.mock.calls[0]?.[0]).toEqual([['b']]);
      expect(onValueChange.mock.calls[0]?.[1]).toEqual(
        expect.objectContaining({ source: 'agent' }),
      );
      expect(heard).toHaveLength(1);
    } finally {
      document.removeEventListener(AGENT_ACTION_EVENT, listener);
    }
  });

  it('commands are trigger menu items', async () => {
    const agent = createAgent();
    render(<Page />);
    await settle();
    const list: TriggerMenuDataItem[] = agentCommands(agent);
    expect(list.every(item => typeof item.value === 'string')).toBe(true);
  });
});
