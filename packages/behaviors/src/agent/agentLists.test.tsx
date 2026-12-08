// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// The agent bridge on lists and popups through their `agent` keys: select, tree, tabs,
// accordion, listbox, radio group, toggle group, menu, popover, pagination and combobox
// (75c3588f, 7cfedda2). Ours: React parts
// stand in for `bind`, a component's state is read back through `snapshot` or its callbacks, and
// item values are strings, so the object-valued cases are left out.
import { type ComponentProps, type ReactNode, useEffect, useState } from 'react';
import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, cleanup, render } from '@testing-library/react';
import * as Accordion from '../react/parts/accordion/Accordion';
import * as Checkbox from '../react/parts/checkbox/Checkbox';
import * as Combobox from '../react/parts/combobox/Combobox';
import * as Listbox from '../react/parts/listbox/Listbox';
import * as Menu from '../react/parts/menu/Menu';
import * as Pagination from '../react/parts/pagination/Pagination';
import * as Popover from '../react/parts/popover/Popover';
import * as RadioGroup from '../react/parts/radioGroup/RadioGroup';
import * as Select from '../react/parts/select/Select';
import * as Tabs from '../react/parts/tabs/Tabs';
import * as ToggleGroup from '../react/parts/toggleGroup/ToggleGroup';
import * as Tree from '../react/parts/tree/Tree';
import type { PathNode } from '../text/pathSearch';
import { type Agent, type AgentComponent, createAgent } from './index';
import { offPage } from './registry';

afterEach(() => {
  // Ours: the registry is realm-global, so one test's off-page components would reach the next.
  cleanup();
  offPage.clear();
});

const settle = () => act(async () => undefined);

// A component's state as the agent reads it now, by its label.
const stateOf = (agent: Agent, label: string) =>
  agent.snapshot().find(component => component.label === label && !component.offPage);

// A checkbox with its label, the way the lab renders one.
function Terms({ text, onCheckedChange }: { text: string; onCheckedChange?: () => void }) {
  return (
    <Checkbox.Root onCheckedChange={onCheckedChange}>
      <Checkbox.Control />
      <Checkbox.Label>{text}</Checkbox.Label>
      <Checkbox.Input />
    </Checkbox.Root>
  );
}

// A closed select labelled `label`, whose options are its data; `rendered` gives the options it
// renders while open instead, with no data.
function Region({
  label = 'Region',
  items,
  rendered,
  multiple,
  defaultOpen,
  onValueChange,
  onOpenChange,
}: {
  label?: string;
  items?: (PathNode | string)[];
  rendered?: PathNode[];
  multiple?: boolean;
  defaultOpen?: boolean;
  onValueChange?: (value: string[][]) => void;
  onOpenChange?: (open: boolean) => void;
}) {
  const nodes = (items ?? []).map(item =>
    typeof item === 'string' ? { value: item, label: item } : item,
  );
  const data = () => nodes;
  return (
    <Select.Root
      items={data}
      multiple={multiple}
      defaultOpen={defaultOpen}
      onValueChange={onValueChange}
      onOpenChange={onOpenChange}
    >
      <Select.Trigger aria-label={label} />
      <Select.Positioner>
        <Select.Content>
          {(rendered ?? []).map(node => (
            <Select.Item key={node.value} value={node.value} disabled={node.disabled}>
              <Select.ItemText>{node.label}</Select.ItemText>
            </Select.Item>
          ))}
        </Select.Content>
      </Select.Positioner>
    </Select.Root>
  );
}

describe('agent lists', () => {
  it("setValue refuses an item a select doesn't have, and lists its items", async () => {
    const agent = createAgent();
    const onValueChange = rs.fn();
    render(
      <Region
        items={[
          { value: 'fra', label: 'Frankfurt' },
          { value: 'sin', label: 'Singapore' },
        ]}
        onValueChange={onValueChange}
      />,
    );
    const outcome = await agent.act({
      steps: [{ ref: 'Region', action: 'setValue', args: ['Tokyo'] }],
    });
    expect(outcome.error?.message).toMatch(
      /^No item "Tokyo" in Region \(c\d+\)\. Its items: Frankfurt, Singapore\.$/,
    );
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('a label two items share is refused, with their values', async () => {
    const agent = createAgent();
    render(
      <Region
        items={[
          { value: 'fra-1', label: 'Frankfurt' },
          { value: 'fra-2', label: 'Frankfurt' },
        ]}
      />,
    );
    const outcome = await agent.act({
      steps: [{ ref: 'Region', action: 'setValue', args: ['Frankfurt'] }],
    });
    expect(outcome.error?.message).toMatch(
      /"Frankfurt" names 2 items in Region \(c\d+\): fra-1, fra-2\./,
    );
  });

  it("opening a select names no item, so a disabled empty placeholder doesn't stop it", async () => {
    const agent = createAgent();
    const onValueChange = rs.fn();
    render(
      <Region
        items={[
          { value: '', label: 'Choose a region', disabled: true },
          { value: 'tyo', label: 'Tokyo' },
        ]}
        onValueChange={onValueChange}
      />,
    );
    const outcome = await agent.act({
      steps: [{ ref: 'Region', action: 'setValue', args: ['Tokyo'] }],
    });
    expect(outcome.ok).toBe(true);
    expect(onValueChange).toHaveBeenCalledWith([['tyo']], expect.anything());
    // Ours: the snapshot reads the value as its leaf's label (D3).
    expect(stateOf(agent, 'Region')?.value).toBe('Tokyo');
  });

  it('setValue refuses a disabled option that renders only while its select is open', async () => {
    const agent = createAgent();
    const onValueChange = rs.fn();
    render(
      <Region
        rendered={[
          { value: 'fra', label: 'Frankfurt', disabled: true },
          { value: 'tyo', label: 'Tokyo' },
        ]}
        onValueChange={onValueChange}
      />,
    );
    const outcome = await agent.act({
      steps: [{ ref: 'Region', action: 'setValue', args: ['Frankfurt'] }],
    });
    expect(outcome.ok).toBe(false);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('setValue refuses a list of values holding a disabled option that renders only while open', async () => {
    const agent = createAgent();
    const onValueChange = rs.fn();
    render(
      <Region
        multiple
        rendered={[
          { value: 'fra', label: 'Frankfurt', disabled: true },
          { value: 'tyo', label: 'Tokyo' },
        ]}
        onValueChange={onValueChange}
      />,
    );
    const outcome = await agent.act({
      steps: [{ ref: 'Region', action: 'setValue', args: [['fra']] }],
    });
    expect(outcome.ok).toBe(false);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('an item enabled after a failed step can be chosen, since disabled items are read anew each step', async () => {
    const agent = createAgent();
    const onValueChange = rs.fn();
    const rendered = (disabled: boolean) => [
      { value: 'fra', label: 'Frankfurt', disabled },
      { value: 'tyo', label: 'Tokyo' },
    ];
    const { rerender } = render(<Region rendered={rendered(true)} onValueChange={onValueChange} />);
    const failed = await agent.act({
      steps: [{ ref: 'Region', action: 'setValue', args: ['Nowhere'] }],
    });
    expect(failed.ok).toBe(false);
    // Ours: the app re-renders the option enabled; upstream also opens the select by hand.
    rerender(<Region rendered={rendered(false)} onValueChange={onValueChange} />);
    const outcome = await agent.act({
      steps: [{ ref: 'Region', action: 'setValue', args: ['Frankfurt'] }],
    });
    expect(outcome.error).toBeUndefined();
    expect(onValueChange).toHaveBeenLastCalledWith([['fra']], expect.anything());
  });

  it("a select keeps its trigger's name when its popup's search field mounts", () => {
    const agent = createAgent();
    const fruit = () => [
      { value: 'Apple', label: 'Apple' },
      { value: 'Pear', label: 'Pear' },
    ];
    // Ours: our select has no search part, so a plain search field sits in its open content.
    render(
      <Select.Root items={fruit} defaultOpen>
        <Select.Trigger aria-label='Fruit' />
        <Select.Positioner>
          <Select.Content>
            <input aria-label='Search fruit' />
          </Select.Content>
        </Select.Positioner>
      </Select.Root>,
    );
    expect(agent.snapshot().find(component => component.component === 'select')?.label).toBe(
      'Fruit',
    );
  });

  it("a list whose items show only while it's open is opened for a label only once allow lets the step", async () => {
    const onOpenChange = rs.fn();
    const onValueChange = rs.fn();
    const rendered = [
      { value: 'de', label: 'Germany' },
      { value: 'fr', label: 'France' },
    ];
    render(
      <Region rendered={rendered} onOpenChange={onOpenChange} onValueChange={onValueChange} />,
    );
    const refusal = await createAgent({ allow: () => false }).act({
      steps: [{ ref: 'Region', action: 'setValue', args: ['Germany'] }],
    });
    expect(refusal.ok).toBe(false);
    expect(onOpenChange).not.toHaveBeenCalled();

    const asked: unknown[][] = [];
    const allow = (step: { args: unknown[] }) => asked.push(step.args) > 0;
    const outcome = await createAgent({ allow }).act({
      steps: [{ ref: 'Region', action: 'setValue', args: ['Germany'] }],
    });
    expect(outcome.ok).toBe(true);
    expect(onValueChange).toHaveBeenCalledWith([['de']], expect.anything());
    // Before it opens, with the label the agent gave, and then with the item's value.
    expect(asked).toEqual([['Germany'], ['de']]);
  });

  it("query on a list whose items show only while it's open leaves it closed and says how act reaches them", async () => {
    const onOpenChange = rs.fn();
    render(<Region rendered={[{ value: 'de', label: 'Germany' }]} onOpenChange={onOpenChange} />);
    const [region] = (await createAgent().query({ within: 'Region' })) as AgentComponent[];
    expect(region).toMatchObject({
      items: [],
      note: expect.stringMatching(/act's setValue takes an item's label/),
    });
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("a closed select's items come from its data, without opening it", async () => {
    const agent = createAgent();
    const onOpenChange = rs.fn();
    // Ours: a branch stands in for upstream's group; only its leaves are items.
    render(
      <Region
        items={[
          { value: 'eu', label: 'Europe', children: [{ value: 'fra', label: 'Frankfurt' }] },
          'Tokyo',
        ]}
        onOpenChange={onOpenChange}
      />,
    );
    const [{ ref } = { ref: '' }] = agent.snapshot();
    expect(await agent.query({ within: ref })).toEqual([
      expect.objectContaining({
        ref,
        items: [
          { value: 'fra', label: 'Frankfurt' },
          { value: 'Tokyo', label: 'Tokyo' },
        ],
      }),
    ]);
    expect(await agent.query({ within: ref, text: 'frank' })).toEqual([
      expect.objectContaining({ items: [{ value: 'fra', label: 'Frankfurt' }] }),
    ]);
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('a select with a few items shows them', () => {
    const agent = createAgent();
    render(<Region label='Visibility' items={['Private', 'Internal', 'Public']} />);
    expect(stateOf(agent, 'Visibility')?.items).toEqual([
      { value: 'Private', label: 'Private' },
      { value: 'Internal', label: 'Internal' },
      { value: 'Public', label: 'Public' },
    ]);
  });

  it("a tree's items reach inside collapsed branches, and come from paths too", async () => {
    const agent = createAgent();
    const onValueChange = rs.fn();
    // Ours: no `paths` option, so only the data half; the rows aren't rendered at all.
    render(
      <Tree.Root
        aria-label='Files'
        selectable
        onValueChange={onValueChange}
        items={[
          {
            value: 'src',
            label: 'src',
            children: [{ value: 'src/index.ts', label: 'index.ts' }],
          },
          { value: 'README.md', label: 'README.md' },
        ]}
      />,
    );
    expect(await agent.query({ within: 'Files', text: 'index' })).toEqual([
      expect.objectContaining({
        label: 'Files',
        items: [{ value: 'src/index.ts', label: 'index.ts' }],
      }),
    ]);
    // A label inside a collapsed branch names its node.
    await agent.act({ steps: [{ ref: 'Files', action: 'setValue', args: ['index.ts'] }] });
    expect(onValueChange).toHaveBeenLastCalledWith('src/index.ts', expect.anything());
    // Text that names no node is refused, not stored as a value.
    const refused = await agent.act({
      steps: [{ ref: 'Files', action: 'setValue', args: ['index'] }],
    });
    expect(refused.error?.message).toContain('No item "index" in Files');
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it("item labels read as text: spaces collapsed, and without a nested item's text", () => {
    const agent = createAgent();
    render(
      <>
        <Tabs.Root>
          <Tabs.List aria-label='Views'>
            {(['active', 12, 'activity', 2] as const).map((value, index, all) =>
              index % 2 ? null : (
                <Tabs.Trigger key={value} value={String(value)}>
                  {`\n  ${value}\n  `}
                  <span>{all[index + 1]}</span>
                </Tabs.Trigger>
              ),
            )}
          </Tabs.List>
        </Tabs.Root>
        <Tree.Root aria-label='Files'>
          <Tree.Item value='src' branch>
            <Tree.Row>src</Tree.Row>
            <Tree.Group>
              <Tree.Item value='src/index.ts'>
                <Tree.Row>index.ts</Tree.Row>
              </Tree.Item>
            </Tree.Group>
          </Tree.Item>
        </Tree.Root>
      </>,
    );
    const screen = agent.snapshot();
    expect(screen.find(component => component.component === 'tabs')?.items).toEqual([
      { value: 'active', label: 'active 12' },
      { value: 'activity', label: 'activity 2' },
    ]);
    expect(screen.find(component => component.label === 'Files')?.items).toEqual([
      { value: 'src', label: 'src' },
      { value: 'src/index.ts', label: 'index.ts' },
    ]);
  });

  it("an item's label leaves out text a screen reader skips, like its check mark", async () => {
    const agent = createAgent();
    const onValueChange = rs.fn();
    render(
      <Listbox.Root aria-label='People' multiple onValueChange={onValueChange}>
        {['Ada Lovelace', 'Alan Turing'].map(name => (
          <Listbox.Item key={name} value={name}>
            <Listbox.ItemIndicator value={name}>✓</Listbox.ItemIndicator>
            <Listbox.ItemText value={name}>{name}</Listbox.ItemText>
          </Listbox.Item>
        ))}
      </Listbox.Root>,
    );
    expect(stateOf(agent, 'People')?.items).toEqual([
      { value: 'Ada Lovelace', label: 'Ada Lovelace' },
      { value: 'Alan Turing', label: 'Alan Turing' },
    ]);
    const outcome = await agent.act({
      steps: [{ ref: 'People', action: 'setValue', args: [['Ada Lovelace']] }],
    });
    expect(outcome.ok).toBe(true);
    expect(onValueChange).toHaveBeenCalledWith(['Ada Lovelace'], expect.anything());
  });

  it("a tab's setValue takes its label, and a label it doesn't have is refused", async () => {
    const agent = createAgent();
    render(
      <Tabs.Root defaultValue='general'>
        <Tabs.List aria-label='Settings'>
          <Tabs.Trigger value='general'>General</Tabs.Trigger>
          <Tabs.Trigger value='billing'>Billing</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value='general'>General settings</Tabs.Content>
        <Tabs.Content value='billing'>Billing settings</Tabs.Content>
      </Tabs.Root>,
    );
    const outcome = await agent.act({
      steps: [{ ref: 'tabs', action: 'setValue', args: ['Billing'] }],
    });
    expect(outcome.ok).toBe(true);
    expect(agent.snapshot().find(component => component.component === 'tabs')?.value).toBe(
      'billing',
    );
    const refused = await agent.act({
      steps: [{ ref: 'tabs', action: 'setValue', args: ['Team'] }],
    });
    expect(refused.error?.message).toMatch(/No item "Team" in .*Its items: General, Billing\./);
  });

  it("a radio group's and a toggle group's setValue take their items' labels", async () => {
    const agent = createAgent();
    const onPlan = rs.fn();
    const onFormat = rs.fn();
    render(
      <>
        <RadioGroup.Root aria-label='Plan' onValueChange={onPlan}>
          {[
            ['free', 'Free'],
            ['pro', 'Pro'],
          ].map(([value, text]) => (
            <RadioGroup.Item key={value} value={value as string}>
              <RadioGroup.ItemControl value={value as string} />
              <RadioGroup.ItemText value={value as string}>{text}</RadioGroup.ItemText>
              <RadioGroup.ItemInput value={value as string} />
            </RadioGroup.Item>
          ))}
        </RadioGroup.Root>
        <ToggleGroup.Root aria-label='Format' multiple onValueChange={onFormat}>
          <ToggleGroup.Item value='bold'>Bold</ToggleGroup.Item>
          <ToggleGroup.Item value='italic'>Italic</ToggleGroup.Item>
        </ToggleGroup.Root>
      </>,
    );
    const outcome = await agent.act({
      steps: [
        { ref: 'Plan', action: 'setValue', args: ['Pro'] },
        { ref: 'Format', action: 'setValue', args: [['Bold', 'Italic']] },
      ],
    });
    expect(outcome.ok).toBe(true);
    expect(onPlan).toHaveBeenCalledWith('pro', expect.objectContaining({ source: 'agent' }));
    expect(onFormat).toHaveBeenCalledWith(
      ['bold', 'italic'],
      expect.objectContaining({ source: 'agent' }),
    );
  });

  it('a number option given text takes the number', async () => {
    const agent = createAgent();
    const onPageChange = rs.fn();
    render(
      <Pagination.Root aria-label='Results' total={100} onPageChange={onPageChange}>
        <Pagination.Previous>Previous</Pagination.Previous>
        <Pagination.Next>Next</Pagination.Next>
      </Pagination.Root>,
    );
    await agent.act({ steps: [{ ref: 'Results', action: 'setPage', args: ['3'] }] });
    expect(onPageChange).toHaveBeenCalledWith(3, expect.objectContaining({ reason: 'imperative' }));
  });

  // UI SDK 357fa1ce. Ours: a listbox's `items` data stands in for upstream's ticket-list agent key.
  it('an item on the page goes by the label its agent key gives, which act takes', async () => {
    const tickets = [
      { value: 't1', label: 'Fix the login form' },
      { value: 't2', label: 'Update the docs' },
    ];
    const onValueChange = rs.fn();
    render(
      <Listbox.Root aria-label='Tickets' items={tickets} onValueChange={onValueChange}>
        {tickets.map(({ value, label }, index) => (
          <Listbox.Item key={value} value={value}>
            <span>T-{index + 1}</span> <p>{label}</p>
          </Listbox.Item>
        ))}
      </Listbox.Root>,
    );
    await settle();
    const agent = createAgent();
    const [{ ref, items } = { ref: '', items: [] }] = agent.snapshot();
    expect(items).toEqual(tickets);
    const outcome = await agent.act({
      steps: [{ ref, action: 'setValue', args: [items?.[1]?.label] }],
    });
    expect(outcome.ok).toBe(true);
    expect(onValueChange).toHaveBeenLastCalledWith('t2', expect.anything());
  });
});

// A closed select of plans, its options in the page only while it's open, "Pro" marked; with
// `late`, the options after the first mount a moment after it opens.
function Plans({ late, onValueChange }: { late?: boolean; onValueChange?: () => void }) {
  return (
    <Select.Root
      items={() => [
        { value: 'free', label: 'Free' },
        { value: 'pro', label: 'Pro' },
      ]}
      onValueChange={onValueChange}
    >
      <Select.Trigger aria-label='Plan' />
      <Select.Positioner>
        <Select.Content>
          <Select.Item value='free'>
            <Select.ItemText>Free</Select.ItemText>
          </Select.Item>
          <LateItem late={late} />
        </Select.Content>
      </Select.Positioner>
    </Select.Root>
  );
}

function LateItem({ late }: { late?: boolean }) {
  const [shown, setShown] = useState(!late);
  useEffect(() => {
    if (shown) return;
    const timer = setTimeout(() => setShown(true), 30);
    return () => clearTimeout(timer);
  }, [shown]);
  return shown ? (
    <Select.Item value='pro' data-agent-confirm='Charges $20 a month'>
      <Select.ItemText>Pro</Select.ItemText>
    </Select.Item>
  ) : null;
}

describe('agent marks on options shown only while open', () => {
  // UI SDK b6db62a2.
  it("a select with items data still reads the mark on an option that renders while it's open", async () => {
    const onValueChange = rs.fn();
    render(<Plans onValueChange={onValueChange} />);
    const agent = createAgent();
    const marked = await agent.act({
      steps: [{ ref: 'Plan', action: 'setValue', args: ['Pro'] }],
    });
    expect(marked.error?.message).toMatch(/^Needs a person: "Charges \$20 a month"/);
    expect(onValueChange).not.toHaveBeenCalled();
    const free = await agent.act({ steps: [{ ref: 'Plan', action: 'setValue', args: ['Free'] }] });
    expect(free.ok, free.error?.message).toBe(true);
    expect(onValueChange).toHaveBeenLastCalledWith([['free']], expect.anything());
    expect(stateOf(agent, 'Plan')).toMatchObject({ value: 'Free', open: false });
  });

  // UI SDK 87f4ecea. Ours: on a select, as we have no combobox (R292).
  it('a marked one that mounts after the list opens still needs a person', async () => {
    const onValueChange = rs.fn();
    render(<Plans late onValueChange={onValueChange} />);
    const outcome = await createAgent().act({
      steps: [{ ref: 'Plan', action: 'setValue', args: ['Pro'] }],
    });
    expect(outcome.error?.message).toMatch(/^Needs a person: "Charges \$20 a month"/);
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

// Each open section shows its own Deploy failures checkbox, as the lab renders an open panel.
function Channels({
  sections,
  onValueChange,
  onDeploys,
}: {
  sections: [string, string][];
  onValueChange?: (value: string[]) => void;
  onDeploys?: (section: string) => void;
}) {
  return (
    <Accordion.Root multiple onValueChange={onValueChange}>
      {sections.map(([value, text]) => (
        <Accordion.Item key={value} value={value}>
          <Accordion.Heading>
            <Accordion.Trigger value={value}>{text}</Accordion.Trigger>
          </Accordion.Heading>
          <Accordion.Content value={value}>
            <Terms text='Deploy failures' onCheckedChange={() => onDeploys?.(value)} />
          </Accordion.Content>
        </Accordion.Item>
      ))}
    </Accordion.Root>
  );
}

describe('agent act on sections', () => {
  it('a name two closed sections share is refused, with the sections, and opening one first finds it', async () => {
    const agent = createAgent();
    const onValueChange = rs.fn();
    const onDeploys = rs.fn();
    render(
      <Channels
        sections={[
          ['email', 'Email'],
          ['slack', 'Slack'],
        ]}
        onValueChange={onValueChange}
        onDeploys={onDeploys}
      />,
    );
    const step = { ref: 'Deploy failures', action: 'setChecked', args: [true] };
    const refused = await agent.act({ steps: [step] });
    expect(refused.error?.message).toBe(
      '"Deploy failures" is in 2 closed sections: Email, Slack. Put the one you mean first, like "Email > Deploy failures".',
    );
    // Ours: each section opened and went back, so the value ends where it was.
    expect(onValueChange).toHaveBeenLastCalledWith([], expect.anything());
    const outcome = await agent.act({
      steps: [{ ref: 'accordion', action: 'open', args: ['Slack'] }, step],
    });
    expect(outcome.ok).toBe(true);
    expect(onDeploys).toHaveBeenCalledWith('slack');
    expect(onDeploys).toHaveBeenCalledTimes(1);
  });

  it('an accordion\'s open takes a section\'s label, and "dialog" names an alert dialog', async () => {
    const agent = createAgent();
    const onValueChange = rs.fn();
    render(
      <Accordion.Root multiple onValueChange={onValueChange}>
        {[
          ['email', 'Email'],
          ['slack', 'Slack'],
        ].map(([value, text]) => (
          <Accordion.Item key={value} value={value as string}>
            <Accordion.Heading>
              <Accordion.Trigger value={value as string}>{text}</Accordion.Trigger>
            </Accordion.Heading>
          </Accordion.Item>
        ))}
      </Accordion.Root>,
    );
    const behind = await agent.act({
      steps: [{ ref: 'Deploy failures', action: 'setChecked', args: [true] }],
    });
    expect(behind.error?.message).toMatch(/behind one of these.*accordion \(c\d+\): Email, Slack/);
    const outcome = await agent.act({
      steps: [{ ref: 'Email', action: 'open', args: ['Email'] }],
    });
    expect(outcome.ok).toBe(true);
    expect(onValueChange).toHaveBeenLastCalledWith(
      ['email'],
      expect.objectContaining({ reason: 'imperative', source: 'agent' }),
    );
    // Ours: no alert dialog on the page, so "dialog" names nothing.
    const missing = await agent.act({
      steps: [{ ref: 'dialog', action: 'press', args: ['Remove'] }],
    });
    expect(missing.error?.message).toMatch(/No component "dialog"/);
  });

  it('a step finds a component inside a closed accordion section and opens it', async () => {
    const agent = createAgent();
    const onValueChange = rs.fn();
    const onDeploys = rs.fn();
    // Ours: only Email's section holds Deploy failures.
    render(<ChannelsWithOne onValueChange={onValueChange} onDeploys={onDeploys} />);
    const outcome = await agent.act({
      steps: [{ ref: 'Deploy failures', action: 'setChecked', args: [true] }],
    });
    expect(outcome.ok).toBe(true);
    expect(onValueChange).toHaveBeenLastCalledWith(['email'], expect.anything());
    expect(Object.entries(outcome.values)).toContainEqual([
      expect.stringContaining('Deploy failures'),
      true,
    ]);
  });
});

function ChannelsWithOne({
  onValueChange,
  onDeploys,
}: {
  onValueChange?: (value: string[]) => void;
  onDeploys?: (section: string) => void;
}) {
  const handleDeploys = () => onDeploys?.('email');
  return (
    <Accordion.Root multiple onValueChange={onValueChange}>
      <Accordion.Item value='slack'>
        <Accordion.Heading>
          <Accordion.Trigger value='slack'>Slack</Accordion.Trigger>
        </Accordion.Heading>
        <Accordion.Content value='slack'>Nothing here</Accordion.Content>
      </Accordion.Item>
      <Accordion.Item value='email'>
        <Accordion.Heading>
          <Accordion.Trigger value='email'>Email</Accordion.Trigger>
        </Accordion.Heading>
        <Accordion.Content value='email'>
          <Terms text='Deploy failures' onCheckedChange={handleDeploys} />
        </Accordion.Content>
      </Accordion.Item>
    </Accordion.Root>
  );
}

// A popover of actions on a member's row, opened from its trigger.
function Actions({ onClick, children }: { onClick?: () => void; children?: ReactNode }) {
  return (
    <Popover.Root>
      <Popover.Trigger aria-label='Actions for Tom Becker' />
      <Popover.Positioner>
        <Popover.Content aria-label='Member'>
          <button type='button' onClick={onClick}>
            Remove
          </button>
          {children}
        </Popover.Content>
      </Popover.Positioner>
    </Popover.Root>
  );
}

describe('agent act on a popup', () => {
  it('press opens a closed popup to press a button inside it', async () => {
    const agent = createAgent();
    const onClick = rs.fn();
    render(<Actions onClick={onClick} />);
    const outcome = await agent.act({
      steps: [{ ref: 'Tom Becker', action: 'press', args: ['remove'] }],
    });
    // The popover stays open here, since its button doesn't close it, and the step says what it pressed.
    expect(outcome).toMatchObject({
      ok: true,
      steps: [{ result: expect.stringMatching(/^Pressed "Remove", after opening c\d+\.$/) }],
    });
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("press with no text clicks a closed popup's trigger, which opens it", async () => {
    const agent = createAgent();
    render(<Actions />);
    const outcome = await agent.act({ steps: [{ ref: 'Tom Becker', action: 'press' }] });
    expect(outcome).toMatchObject({ ok: true });
    expect(agent.snapshot().find(component => component.component === 'popover')?.open).toBe(true);
  });

  it("a menu's checkbox item is set by setChecked once the menu is open", async () => {
    const agent = createAgent();
    const onCheckedChange = rs.fn();
    render(<Columns onCheckedChange={onCheckedChange} />);
    const [menu] = agent.snapshot().filter(component => component.component === 'menu');
    const closed = await agent.act({
      steps: [{ ref: menu?.ref ?? '', action: 'setChecked', args: ['email', true] }],
    });
    expect(closed.error?.message).toMatch(/Open it first/);
    const outcome = await agent.act({
      steps: [
        { ref: menu?.ref ?? '', action: 'setOpen', args: [true] },
        { ref: menu?.ref ?? '', action: 'setChecked', args: ['email', true] },
      ],
    });
    expect(outcome.ok).toBe(true);
    expect(onCheckedChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ reason: 'item-press', source: 'agent' }),
    );
  });
});

function Columns({ onCheckedChange }: { onCheckedChange: (checked: boolean) => void }) {
  return (
    <Menu.Root>
      <Menu.Trigger>Columns</Menu.Trigger>
      <Menu.Positioner>
        <Menu.Content>
          <Menu.CheckboxItem value='email' onCheckedChange={onCheckedChange}>
            Email
          </Menu.CheckboxItem>
        </Menu.Content>
      </Menu.Positioner>
    </Menu.Root>
  );
}

describe('agent query', () => {
  it('finds components by the words of their label, and lists with matching items under them', async () => {
    const agent = createAgent();
    // Ours: checkboxes stand in for upstream's buttons.
    render(
      <>
        <Terms text='Save draft' />
        <Terms text='Saved replies' />
        <Region label='Timezone' items={['Europe/Paris', 'Asia/Tokyo', 'America/Toronto']} />
      </>,
    );
    expect(await agent.query({ text: 'save' })).toEqual([
      expect.objectContaining({ label: 'Save draft' }),
    ]);
    expect(await agent.query({ text: 'to' })).toEqual([
      expect.objectContaining({
        label: 'Timezone',
        items: [
          { value: 'Asia/Tokyo', label: 'Asia/Tokyo' },
          { value: 'America/Toronto', label: 'America/Toronto' },
        ],
      }),
    ]);
  });

  it('kind keeps one kind of component, and a query needs something to look for', async () => {
    const agent = createAgent();
    render(
      <>
        <Terms text='Save' />
        <Region items={['Tokyo']} />
      </>,
    );
    const selects = (await agent.query({ kind: 'select' })) as AgentComponent[];
    expect(
      selects.filter(component => !component.offPage).map(component => component.label),
    ).toEqual(['Region']);
    expect(selects.every(component => component.component === 'select')).toBe(true);
    expect(await agent.query({})).toEqual({
      error: 'query takes text, within, kind or closed. snapshot lists what is on the page.',
    });
  });

  it("a long list's items stop at 50 and say how many more there were", async () => {
    const agent = createAgent();
    render(
      <Region
        label='Country'
        items={Array.from({ length: 70 }, (_, index) => `Country ${index + 1}`)}
      />,
    );
    const [country] = (await agent.query({ within: 'Country' })) as AgentComponent[];
    expect(country?.items).toHaveLength(50);
    expect(country?.more).toBe(20);
  });

  it("a long page's snapshot stops at 100, keeps what's open and ends with how many were left out", async () => {
    const agent = createAgent();
    render(
      <>
        {Array.from({ length: 120 }, (_, index) => `Row ${index + 1}`).map(text => (
          <Terms key={text} text={text} />
        ))}
        <Region label='Status' items={['Open', 'Closed']} defaultOpen />
      </>,
    );
    await settle();
    const screen = agent.snapshot();
    expect(screen).toHaveLength(101);
    expect(screen).toContainEqual(expect.objectContaining({ label: 'Status', open: true }));
    expect(screen.at(-1)).toEqual({
      ref: 'more',
      component: 'more',
      more: expect.any(Number),
      use: 'query',
      actions: [],
    });
  });

  // A combobox labelled `label`, its input bound, as upstream's `mountCombobox`.
  function Combo(props: ComponentProps<typeof Combobox.Root> & { label: string }) {
    const { label, ...root } = props;
    return (
      <Combobox.Root {...root}>
        <Combobox.Input aria-label={label} />
        <Combobox.Content>
          <Combobox.List>{props.children}</Combobox.List>
        </Combobox.Content>
      </Combobox.Root>
    );
  }
  const heldBy = (agent: Agent, label: string) =>
    (stateOf(agent, label) as { value?: unknown } | undefined)?.value;
  const step = async (agent: Agent, ref: string, args: unknown[]) => {
    let outcome: Awaited<ReturnType<Agent['act']>> | undefined;
    await act(async () => {
      outcome = await agent.act({ steps: [{ ref, action: 'setValue', args }] });
    });
    return outcome as Awaited<ReturnType<Agent['act']>>;
  };
  const regions = [
    { value: 'fra', label: 'Frankfurt' },
    { value: 'sin', label: 'Singapore' },
  ];

  it("a combobox refuses a value that isn't in its list, unless it allows custom values", async () => {
    const agent = createAgent();
    render(
      <>
        <Combo label='Region' items={regions} />
        <Combo label='City' items={regions} allowCustomValue />
        <Combo label='Stops' items={regions} multiple defaultValue={['ber']} />
      </>,
    );
    await settle();
    const refused = await step(agent, 'Region', ['Tokyo']);
    expect(refused.error?.message).toMatch(
      /^No item "Tokyo" in Region \(c\d+\)\. Its items: Frankfurt, Singapore\.$/,
    );
    expect(heldBy(agent, 'Region')).toBeNull();
    const custom = await step(agent, 'City', ['Tokyo']);
    expect(custom.ok, custom.error?.message).toBe(true);
    expect(heldBy(agent, 'City')).toBe('Tokyo');
    const kept = await step(agent, 'Stops', [['ber', 'sin']]);
    expect(kept.ok, kept.error?.message).toBe(true);
    expect(heldBy(agent, 'Stops')).toEqual(['ber', 'sin']);
    const unknown = await step(agent, 'Stops', [['ber', 'tok']]);
    expect(unknown.error?.message).toMatch(/^No item "tok" in Stops/);
  });

  it('a combobox takes an item it shows while its query is empty, by its value or its label', async () => {
    const agent = createAgent();
    render(
      <Combo
        label='Region'
        items={[{ value: 'fra', label: 'Frankfurt' }]}
        emptyItems={[
          { value: 'fra', label: 'Frankfurt' },
          { value: 'tok', label: 'Tokyo' },
        ]}
      />,
    );
    await settle();
    const [found] = (await agent.query({ within: 'Region' })) as AgentComponent[];
    expect(found?.items).toEqual([
      { value: 'fra', label: 'Frankfurt' },
      { value: 'tok', label: 'Tokyo' },
    ]);
    for (const text of ['tok', 'fra', 'Tokyo']) {
      const outcome = await step(agent, 'Region', [text]);
      expect(outcome.ok, outcome.error?.message).toBe(true);
    }
    expect(heldBy(agent, 'Region')).toBe('tok');
  });

  it('a combobox or select whose data has no items refuses any value', async () => {
    const agent = createAgent();
    render(
      <>
        <Combo label='Region' items={[]} filter={false} />
        <Combo label='Stops' items={[]} multiple />
        <Region label='Plan' items={[]} />
      </>,
    );
    await settle();
    for (const [ref, value] of [
      ['Region', 'Tokyo'],
      ['Stops', ['tok']],
      ['Plan', 'Pro'],
    ] as const) {
      const outcome = await step(agent, ref, [value]);
      expect(outcome.error?.message).toMatch(new RegExp(`^No item "${value}" in ${ref} `));
    }
    expect(heldBy(agent, 'Region')).toBeNull();
    expect(heldBy(agent, 'Stops')).toEqual([]);
  });

  it('a combobox that renders its own items and shows none refuses a value, unless it allows custom values', async () => {
    const agent = createAgent();
    render(
      <>
        <Combo label='Region' defaultOpen />
        <Combo label='Stops' defaultOpen multiple />
        <Combo label='City' defaultOpen allowCustomValue />
      </>,
    );
    await settle();
    const refused = await step(agent, 'Region', ['Tokyo']);
    expect(refused.error?.message).toMatch(
      /^No item "Tokyo" in Region \(c\d+\)\. Its items: none\.$/,
    );
    expect(heldBy(agent, 'Region')).toBeNull();
    const list = await step(agent, 'Stops', [['tok']]);
    expect(list.error?.message).toMatch(/^No item "tok" in Stops /);
    expect(heldBy(agent, 'Stops')).toEqual([]);
    const taken = await step(agent, 'City', ['Tokyo']);
    expect(taken.ok, taken.error?.message).toBe(true);
    expect(heldBy(agent, 'City')).toBe('Tokyo');
  });

  it('a combobox takes the value it holds, even one its list no longer has', async () => {
    const agent = createAgent();
    const onValueChange = rs.fn();
    render(
      <Combo
        label='Region'
        items={[{ value: 'fra', label: 'Frankfurt' }]}
        defaultValue='ber'
        onValueChange={onValueChange}
      />,
    );
    await settle();
    const outcome = await step(agent, 'Region', ['ber']);
    expect(outcome.ok, outcome.error?.message).toBe(true);
    expect(heldBy(agent, 'Region')).toBe('ber');
    const other = await step(agent, 'Region', ['tok']);
    expect(other.error?.message).toMatch(/^No item "tok" in Region/);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  // Ours (R352): the agent's items are the unfiltered list, and a label picks its item.
  it('an agent picks a combobox item by label, and a label not in the list is refused', async () => {
    const agent = createAgent();
    const onValueChange = rs.fn();
    render(<Combo label='Region' items={regions} onValueChange={onValueChange} />);
    await settle();
    const picked = await step(agent, 'Region', ['Singapore']);
    expect(picked.ok, picked.error?.message).toBe(true);
    expect(onValueChange).toHaveBeenLastCalledWith(
      'sin',
      expect.objectContaining({ source: 'agent', reason: 'imperative' }),
    );
    const refused = await step(agent, 'Region', ['Lisbon']);
    expect(refused.error?.message).toMatch(/^No item "Lisbon" in Region/);
    expect(heldBy(agent, 'Region')).toBe('sin');
  });

  it('an item the current query filters out is accepted', async () => {
    const agent = createAgent();
    render(<Combo label='Region' items={regions} defaultQuery='fra' />);
    await settle();
    let query: unknown;
    await act(async () => {
      query = await agent.act({ steps: [{ ref: 'Region', action: 'setQuery', args: ['fra'] }] });
    });
    expect(query).toMatchObject({ ok: true });
    const outcome = await step(agent, 'Region', ['Singapore']);
    expect(outcome.ok, outcome.error?.message).toBe(true);
    expect(heldBy(agent, 'Region')).toBe('sin');
  });

  it('free text is accepted with allowCustomValue', async () => {
    const agent = createAgent();
    render(<Combo label='City' items={regions} allowCustomValue />);
    await settle();
    const outcome = await step(agent, 'City', ['Lisbon']);
    expect(outcome.ok, outcome.error?.message).toBe(true);
    expect(heldBy(agent, 'City')).toBe('Lisbon');
  });

  it('a held value whose item left is accepted', async () => {
    const agent = createAgent();
    const { rerender } = render(<Combo label='Region' items={regions} defaultValue='sin' />);
    await settle();
    rerender(
      <Combo label='Region' items={[regions[0] as (typeof regions)[0]]} defaultValue='sin' />,
    );
    await settle();
    const outcome = await step(agent, 'Region', ['sin']);
    expect(outcome.ok, outcome.error?.message).toBe(true);
    expect(heldBy(agent, 'Region')).toBe('sin');
  });
});

// From UI SDK `packages/react/test/agent-list-set-extra-argument.test.tsx` (7c659986).
describe('a set of a list with one item', () => {
  async function run(args: unknown[]) {
    const agent = createAgent();
    render(
      <Tree.Root aria-label='Passes' defaultChecked={['bloom', 'grain']}>
        <Tree.Item value='bloom'>
          <Tree.Row>Bloom</Tree.Row>
        </Tree.Item>
        <Tree.Item value='grain'>
          <Tree.Row>Grain</Tree.Row>
        </Tree.Item>
      </Tree.Root>,
    );
    const result = await agent.act({ steps: [{ ref: 'Passes', action: 'setChecked', args }] });
    return { result, checked: stateOf(agent, 'Passes')?.checked };
  }

  it("an agent's setChecked refuses an item followed by another argument", async () => {
    const { result, checked } = await run(['Bloom', false]);
    expect(result.ok).toBe(false);
    expect(JSON.stringify(result)).toContain('takes one argument, a list of items, not 2');
    expect(checked).toEqual(['bloom', 'grain']);
  });

  it("an agent's setChecked still reads one item as a list of one", async () => {
    const { result, checked } = await run(['Bloom']);
    expect(result.ok).toBe(true);
    expect(checked).toEqual(['bloom']);
  });
});
