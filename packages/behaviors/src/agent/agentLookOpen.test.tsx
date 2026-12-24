// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// An agent's setValue opens only a list whose items show while it's open: not
// a component without an open state, and it doesn't wait on one kept closed (9a7bdc08).
// Looking at a closed list's items moves no focus (3c6a6825).
// From packages/web/test/agent-open-list.test.ts: an open select lists no trigger button, and a
// closed one's items are read without opening it. Ours: the select only, as we have no combobox
// (R292), and the closed select's items are its data, since ours renders none while closed.
// Ours: React parts stand in for `bind`; the picker opens through a `setOpen` adapter (R279).
// Upstream's `, modal` variant mounts `select({ modal: true })`: we have no modal select or menu,
// so in its place a closed select inside an open modal Dialog (R292).
import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, cleanup, render, screen } from '@testing-library/react';

import { isLooking } from '../behaviors/core/looking';
import { createChange } from '../kernel/createChange';
import { definePrimitive } from '../kernel/definePrimitive';
import type { ChangeDetails } from '../kernel/types';
import { createParts } from '../react/createParts';
import * as Dialog from '../react/parts/dialog/Dialog';
import * as Select from '../react/parts/select/Select';
import { listOf } from '../tests/agentResults';
import { ofType } from '../tests/dom';
import { createAgent } from './index';
import { offPage } from './registry';

afterEach(() => {
  cleanup();
  offPage.clear();
});

const settle = () => act(async () => undefined);

// Ours: upstream's test-local picker, with or without an `open` state, whose `setOpen` only
// records what it was asked.
function pickerOf(open: boolean | undefined, opens: boolean[]) {
  const picker = definePrimitive({
    name: 'picker',
    options: { onValueChange: 'callback' },
    controlled: ['value'],
    state: (options: {
      value?: string;
      onValueChange?: (value: string, details: ChangeDetails) => void;
    }) => ({
      value: options.value ?? '',
      ...(open === undefined ? {} : { open }),
    }),
    api: ctx => {
      const change = createChange(ctx);
      return {
        setValue: (value: string) => change('value', value, { reason: 'imperative' }),
        setOpen: (next: boolean) => opens.push(next),
      };
    },
    agent: {
      actions: {
        setValue: (api, value: string) => api.setValue(value),
        setOpen: (api, next: boolean) => api.setOpen(next),
      },
    },
    slots: { root: {} },
  });
  return createParts(picker, { root: 'div' });
}

const items = ['Europe', 'North America', 'Asia'];
// No data: the items are only what the open list renders.
const noData = () => [];

// Ours: a closed select whose items render only while it's open, like upstream's `mountSelect`.
function Region({
  onValueChange,
  onOpenChange,
}: {
  onValueChange?: (value: string[][]) => void;
  onOpenChange?: (open: boolean) => void;
}) {
  return (
    <Select.Root
      items={noData}
      defaultValue={[['Europe']]}
      onValueChange={onValueChange}
      onOpenChange={onOpenChange}
    >
      <Select.Trigger aria-label='Region' data-testid='region-trigger' />
      <Select.Positioner>
        <Select.Content>
          {items.map(value => (
            <Select.Item key={value} value={value}>
              <Select.ItemText>{value}</Select.ItemText>
            </Select.Item>
          ))}
        </Select.Content>
      </Select.Positioner>
    </Select.Root>
  );
}

const plans = () => [
  { value: 'free', label: 'Free' },
  { value: 'pro', label: 'Pro' },
];

function Plan({
  defaultOpen,
  onOpenChange,
}: {
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  return (
    <Select.Root
      items={plans}
      defaultValue={[['free']]}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
    >
      <Select.Trigger aria-label='Plan' />
      <Select.Positioner>
        <Select.Content>
          {plans().map(plan => (
            <Select.Item key={plan.value} value={plan.value}>
              <Select.ItemText>{plan.label}</Select.ItemText>
            </Select.Item>
          ))}
        </Select.Content>
      </Select.Positioner>
    </Select.Root>
  );
}

function Tags({ onValueChange }: { onValueChange: (value: string[][]) => void }) {
  return (
    <Select.Root items={noData} multiple onValueChange={onValueChange}>
      <Select.Trigger aria-label='Tags' />
      <Select.Positioner>
        <Select.Content>
          {['Bug', 'Docs'].map(value => (
            <Select.Item key={value} value={value}>
              <Select.ItemText>{value}</Select.ItemText>
            </Select.Item>
          ))}
        </Select.Content>
      </Select.Positioner>
    </Select.Root>
  );
}

// Upstream's watch: what the step focuses and where it writes `inert`.
function watch() {
  const focus = rs.spyOn(HTMLElement.prototype, 'focus');
  const inert: Element[] = [];
  const watcher = new MutationObserver(records =>
    inert.push(...records.map(record => ofType(record.target, Element, 'the inert target'))),
  );
  watcher.observe(document.body, { attributeFilter: ['inert'], subtree: true });
  return () => {
    watcher.disconnect();
    const focused = focus.mock.contexts;
    focus.mockRestore();
    return { focused, inert };
  };
}

describe('agent look open', () => {
  it("a component without an open state isn't opened to look", async () => {
    const opens: boolean[] = [];
    const Picker = pickerOf(undefined, opens);
    const values: string[] = [];
    const onValueChange = (value: string) => values.push(value);
    render(<Picker.Root aria-label='Picker' onValueChange={onValueChange} />);
    const outcome = await createAgent().act({
      steps: [{ ref: 'Picker', action: 'setValue', args: ['two'] }],
    });
    expect(outcome.ok, outcome.error?.message).toBe(true);
    expect(values).toEqual(['two']);
    expect(opens).toEqual([]);
  });

  it("a list that stays closed isn't waited on, and is asked once", async () => {
    const opens: boolean[] = [];
    const Picker = pickerOf(false, opens);
    render(<Picker.Root aria-label='Picker' />);
    const started = performance.now();
    await createAgent().act({
      steps: [{ ref: 'Picker', action: 'setValue', args: ['two'] }],
    });
    expect(performance.now() - started).toBeLessThan(800);
    expect(opens.filter(Boolean)).toHaveLength(1);
  });

  it('a multiple select whose items show only while open takes them by label', async () => {
    const onValueChange = rs.fn();
    render(<Tags onValueChange={onValueChange} />);
    const outcome = await createAgent().act({
      steps: [{ ref: 'Tags', action: 'setValue', args: [['Bug', 'Docs']] }],
    });
    expect(outcome.error).toBeUndefined();
    expect(onValueChange).toHaveBeenLastCalledWith([['Bug'], ['Docs']], expect.anything());
  });

  it("looking at a closed list's items moves no focus", async () => {
    const onValueChange = rs.fn();
    render(
      <>
        <Region onValueChange={onValueChange} />
        <input data-testid='field' />
      </>,
    );
    const field = screen.getByTestId('field');
    field.focus();
    const done = watch();
    const outcome = await createAgent().act({
      steps: [{ ref: 'Region', action: 'setValue', args: ['North America'] }],
    });
    const { focused, inert } = done();
    expect(outcome.error).toBeUndefined();
    expect(onValueChange).toHaveBeenLastCalledWith([['North America']], expect.anything());
    expect(focused).toEqual([]);
    expect(inert).toEqual([]);
    expect(document.activeElement).toBe(field);
  });

  // Ours: the look marks the component's elements in the realm set (R290) only while it lasts.
  it("a look marks the list's elements as looked at only while it's open", async () => {
    const looks: boolean[] = [];
    const onOpenChange = () => looks.push(isLooking(screen.getByTestId('region-trigger')));
    render(<Region onOpenChange={onOpenChange} />);
    await createAgent().act({
      steps: [{ ref: 'Region', action: 'setValue', args: ['North America'] }],
    });
    expect(looks).toEqual([true, true]);
    expect(isLooking(screen.getByTestId('region-trigger'))).toBe(false);
  });

  it("looking at a closed list's items leaves focus on the page", async () => {
    const onValueChange = rs.fn();
    render(<Region onValueChange={onValueChange} />);
    const outcome = await createAgent().act({
      steps: [{ ref: 'Region', action: 'setValue', args: ['North America'] }],
    });
    expect(outcome.error).toBeUndefined();
    expect(onValueChange).toHaveBeenLastCalledWith([['North America']], expect.anything());
    expect(document.activeElement).toBe(document.body);
  });

  it("an open select doesn't list its own trigger as a button", async () => {
    const agent = createAgent();
    const closed = render(<Plan />);
    await settle();
    const actions = agent.snapshot().map(({ actions }) => actions);
    closed.unmount();
    render(<Plan defaultOpen />);
    await settle();
    const open = agent.snapshot();
    expect(open).toHaveLength(1);
    expect(open.map(({ actions }) => actions)).toEqual(actions);
    for (const entry of open) {
      expect(entry).toMatchObject({ open: true });
      expect(entry).not.toHaveProperty('buttons');
    }
  });

  it("a closed select's items are read without opening it", async () => {
    const agent = createAgent();
    const opens: boolean[] = [];
    const onOpenChange = (open: boolean) => opens.push(open);
    render(<Plan onOpenChange={onOpenChange} />);
    const [found] = listOf(await agent.query({ within: 'Plan' }));
    expect(found?.items?.map(item => item.value)).toEqual(['free', 'pro']);
    expect(opens).toEqual([]);
    const outcome = await agent.act({
      steps: [{ ref: 'Plan', action: 'setValue', args: ['Pro'] }],
    });
    expect(outcome.ok, outcome.error?.message).toBe(true);
    // Ours: our select's options leave the page while it's closed (upstream's web one keeps them),
    // so choosing one looks at it once to read its marks (UI SDK b6db62a2), then closes again.
    expect(opens).toEqual([true, false]);
  });

  // Ours, in place of upstream's `, modal` variant (Review Focus 5).
  it('looking at a closed select inside an open modal dialog moves no focus and writes no inert', async () => {
    const onValueChange = rs.fn();
    render(<Settings onValueChange={onValueChange} />);
    await settle();
    const field = screen.getByTestId('name');
    field.focus();
    const done = watch();
    const outcome = await createAgent().act({
      steps: [{ ref: 'Region', action: 'setValue', args: ['North America'] }],
    });
    const { focused, inert } = done();
    expect(outcome.error).toBeUndefined();
    expect(onValueChange).toHaveBeenLastCalledWith([['North America']], expect.anything());
    expect(focused).toEqual([]);
    expect(inert).toEqual([]);
    expect(document.activeElement).toBe(field);
  });
});

function Settings({ onValueChange }: { onValueChange: (value: string[][]) => void }) {
  return (
    <Dialog.Root defaultOpen>
      <Dialog.Positioner>
        <Dialog.Content aria-label='Settings'>
          <input aria-label='Name' data-testid='name' />
          <Region onValueChange={onValueChange} />
        </Dialog.Content>
      </Dialog.Positioner>
    </Dialog.Root>
  );
}
