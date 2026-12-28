// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// The marks an app writes for the agent bridge, as `act` and `snapshot` read them:
// `data-agent-confirm` leaves a change to a person, `data-agent-hidden` keeps a region from
// agents, and `data-agent-secret` keeps values from the model. Ours: React parts stand in for
// `bind` (a toolbar's item for a button), plain inputs join through `useNativeField`, the
// human-only mark `data-agent-human` (R268) refuses whatever `allow` answers, and the app can
// refuse an agent's dismiss in its change callback. Upstream's shadow-DOM host case is left out
// (D7: marks don't cross a shadow root).

import { useState } from 'react';

import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';

import * as Accordion from '../react/parts/accordion/Accordion';
import * as Checkbox from '../react/parts/checkbox/Checkbox';
import * as Dialog from '../react/parts/dialog/Dialog';
import * as Listbox from '../react/parts/listbox/Listbox';
import * as Select from '../react/parts/select/Select';
import * as ToggleGroup from '../react/parts/toggleGroup/ToggleGroup';
import * as Toolbar from '../react/parts/toolbar/Toolbar';
import * as Tree from '../react/parts/tree/Tree';
import { useAction } from '../react/useAction';
import { useNativeField } from '../react/useNativeField';
import { agentActionDetail } from '../tests/agentResults';
import { byTestId } from '../tests/dom';
import {
  AGENT_ACTION_EVENT,
  type Agent,
  type AgentActionDetail,
  type AgentStep,
  createAgent,
} from './index';
import { offPage } from './registry';

let cleanups: (() => void)[] = [];
afterEach(() => {
  for (const run of cleanups) run();
  cleanups = [];
  // Ours: the registry is realm-global, so one test's off-page components would reach the next.
  cleanup();
  offPage.clear();
});

// A toolbar with one button, which a test marks. Ours: a toolbar item stands in for a Button.
function Buttons({
  text,
  onClick,
  label = 'Billing',
  ...mark
}: {
  text: string;
  onClick?: () => void;
  label?: string;
  'data-agent-confirm'?: string;
}) {
  return (
    <Toolbar.Root aria-label={label}>
      <Toolbar.Item data-testid={text} onClick={onClick} {...mark}>
        {text}
      </Toolbar.Item>
    </Toolbar.Root>
  );
}

// A plain field joined to the kernel, as an app writes one.
function Field({ label, type }: { label: string; type?: string }) {
  return <input data-testid={label} aria-label={label} type={type} ref={useNativeField()} />;
}

// A checkbox with its label, the way the lab renders one.
function Terms({ text }: { text: string }) {
  return (
    <Checkbox.Root>
      <Checkbox.Control />
      <Checkbox.Label>{text}</Checkbox.Label>
      <Checkbox.Input />
    </Checkbox.Root>
  );
}

// A select with no data, whose options render only while it's open.
const noData = () => [];

// The components on the page now.
const onPage = (agent: Agent) => agent.snapshot().filter(component => !component.offPage);

// A field's value as the page shows it, by its test id.
const fieldValue = (label: string) => byTestId(label, HTMLInputElement).value;

// Every `wds:agent-action` the document hears, until the test ends.
function agentActions() {
  const heard: AgentActionDetail[] = [];
  const listener = (event: Event) => heard.push(agentActionDetail(event));
  document.addEventListener(AGENT_ACTION_EVENT, listener);
  cleanups.push(() => document.removeEventListener(AGENT_ACTION_EVENT, listener));
  return heard;
}

describe('data-agent-confirm', () => {
  it('without allow, a marked press fails, says what it does and leaves the click to the person', async () => {
    const agent = createAgent();
    const onClick = rs.fn();
    render(
      <section data-agent-confirm='Charges $20 to your card for 1,000 credits'>
        <Buttons text='Buy credits' onClick={onClick} />
      </section>,
    );
    const outcome = await agent.act({
      steps: [{ ref: 'Billing', action: 'press', args: ['Buy credits'] }],
    });
    expect(outcome).toMatchObject({
      ok: false,
      error: {
        step: 0,
        message:
          'Needs a person: "Charges $20 to your card for 1,000 credits". Ask them to press "Buy credits" themselves.',
      },
    });
    expect(onClick).not.toHaveBeenCalled();
  });

  it('the snapshot says which component needs a person', () => {
    const agent = createAgent();
    // Ours: checkboxes, whose own parts carry the mark, stand in for buttons.
    render(
      <>
        <section data-agent-confirm='Charges $20 to your card'>
          <Terms text='Buy credits' />
        </section>
        <Terms text='Cancel' />
      </>,
    );
    expect(agent.snapshot()).toEqual([
      expect.objectContaining({ label: 'Buy credits', confirm: 'Charges $20 to your card' }),
      expect.not.objectContaining({ confirm: expect.anything() }),
    ]);
  });

  it('with allow, a marked press waits for the answer and carries what it does', async () => {
    let answer = true;
    const allow = rs.fn(async () => answer);
    const agent = createAgent({ allow });
    const onClick = rs.fn();
    render(
      <section data-agent-confirm='Charges $20 to your card'>
        <Buttons text='Buy credits' onClick={onClick} />
      </section>,
    );
    const step = { ref: 'Billing', action: 'press', args: ['Buy credits'] };
    expect(await agent.act({ steps: [step] })).toMatchObject({ ok: true });
    expect(allow).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'press', confirm: 'Charges $20 to your card' }),
      { signal: expect.any(AbortSignal) },
    );
    expect(onClick).toHaveBeenCalledTimes(1);
    answer = false;
    expect(await agent.act({ steps: [step] })).toMatchObject({
      ok: false,
      error: { message: 'The person said no to "Charges $20 to your card".' },
    });
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('a mark on a region covers every control inside it, for any action', async () => {
    const agent = createAgent();
    render(
      <section data-agent-confirm='Changes where invoices go'>
        <Field label='Billing email' />
      </section>,
    );
    const outcome = await agent.act({
      steps: [{ ref: 'Billing email', action: 'setValue', args: ['a@b.co'] }],
    });
    expect(outcome.error?.message).toBe(
      'Needs a person: "Changes where invoices go". Ask them to make this change themselves.',
    );
    expect(fieldValue('Billing email')).toBe('');
  });

  it("a step nobody answers fails after the timeout, aborts allow's signal and frees the next call", async () => {
    let signal: AbortSignal | undefined;
    const agent = createAgent({
      timeout: 50,
      allow: (_step, context) => {
        signal = context.signal;
        return new Promise<boolean>(() => undefined);
      },
    });
    render(
      <section data-agent-confirm='Charges $20'>
        <Buttons text='Buy credits' />
      </section>,
    );
    const late = await agent.act({
      steps: [{ ref: 'Billing', action: 'press', args: ['Buy credits'] }],
    });
    expect(late.error?.message).toMatch(
      /^No answer to press on c\d+ in 50 ms, so it didn't run\. The page asks before an agent's step and nobody answered: tell the person what you could and couldn't do before trying again\.$/,
    );
    expect(signal?.aborted).toBe(true);
  });

  // Ours: toolbars stand in for upstream's buttons, so a step names the toolbar and its button's text.
  it("aborting act's signal ends a step waiting on allow, skips the rest and frees the next call", async () => {
    let signal: AbortSignal | undefined;
    const agent = createAgent({
      allow: (_step, context) => {
        signal = context.signal;
        return new Promise<boolean>(() => undefined);
      },
    });
    const buy = rs.fn();
    const save = rs.fn();
    render(
      <>
        <Buttons text='Buy credits' onClick={buy} />
        <Buttons label='Draft' text='Save' onClick={save} />
      </>,
    );
    const stop = new AbortController();
    const call = agent.act(
      {
        steps: [
          { ref: 'Billing', action: 'press', args: ['Buy credits'] },
          { ref: 'Draft', action: 'press', args: ['Save'] },
        ],
      },
      { signal: stop.signal },
    );
    await rs.waitFor(() => expect(signal).toBeDefined());
    stop.abort();
    expect((await call).error).toEqual({
      step: 0,
      message: expect.stringMatching(/^press on c\d+ was cancelled\.$/),
    });
    expect(signal?.aborted).toBe(true);
    expect(buy).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
    expect(await agent.query({ kind: 'toolbar' })).toEqual(expect.any(Array));
  });

  it('act with a signal that already aborted runs no step', async () => {
    const agent = createAgent();
    const onClick = rs.fn();
    render(<Buttons text='Buy credits' onClick={onClick} />);
    const result = await agent.act(
      { steps: [{ ref: 'Billing', action: 'press', args: ['Buy credits'] }] },
      { signal: AbortSignal.abort() },
    );
    expect(result.error).toEqual({ step: 0, message: 'press on Billing was cancelled.' });
    expect(onClick).not.toHaveBeenCalled();
  });

  it('aborting a call waiting for its turn settles it at once, and it never runs', async () => {
    let answer: (ok: boolean) => void = () => undefined;
    let signal: AbortSignal | undefined;
    const agent = createAgent({
      allow: (step, context) => {
        if (!step.confirm) {
          return true;
        }
        signal = context.signal;
        return new Promise<boolean>(resolve => {
          answer = resolve;
        });
      },
    });
    const buy = rs.fn();
    const save = rs.fn();
    render(
      <>
        <Buttons text='Buy credits' onClick={buy} data-agent-confirm='Charges $20' />
        <Buttons label='Draft' text='Save' onClick={save} />
      </>,
    );
    const first = agent.act({
      steps: [{ ref: 'Billing', action: 'press', args: ['Buy credits'] }],
    });
    await rs.waitFor(() => expect(signal).toBeDefined());
    const stop = new AbortController();
    const second = agent.act(
      { steps: [{ ref: 'Draft', action: 'press', args: ['Save'] }] },
      { signal: stop.signal },
    );
    stop.abort();
    expect(await second).toMatchObject({
      ok: false,
      error: { step: 0, message: 'press on Draft was cancelled.' },
      steps: [],
      values: {},
    });
    expect(signal?.aborted).toBe(false);
    answer(true);
    expect(await first).toMatchObject({ ok: true });
    expect(buy).toHaveBeenCalledTimes(1);
    await agent.query({ kind: 'toolbar' });
    expect(save).not.toHaveBeenCalled();
  });

  it("a call cancelled while it waits for its turn rejects when its input can't be read", async () => {
    let answer: (ok: boolean) => void = () => undefined;
    let asked = false;
    const agent = createAgent({
      allow: () => {
        asked = true;
        return new Promise<boolean>(resolve => {
          answer = resolve;
        });
      },
    });
    const onClick = rs.fn();
    render(
      <>
        <Buttons text='Buy credits' />
        <Buttons label='Draft' text='Save' onClick={onClick} />
      </>,
    );
    const first = agent.act({
      steps: [{ ref: 'Billing', action: 'press', args: ['Buy credits'] }],
    });
    await rs.waitFor(() => expect(asked).toBe(true));
    const stop = new AbortController();
    // A key a step doesn't take, holding what JSON can't write.
    const step: AgentStep = Object.assign({ ref: 'Save', action: 'press' }, { unexpected: 1n });
    const second = agent.act({ steps: [step] }, { signal: stop.signal });
    stop.abort();
    await expect(second).rejects.toThrow(TypeError);
    answer(false);
    await first;
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe('data-agent-confirm on items', () => {
  it('a listbox step that picks a marked option among others, or every option, needs a person', async () => {
    const agent = createAgent();
    const onValueChange = rs.fn();
    // Ours: our listbox has no selectAll, so only the setValue half.
    render(
      <Listbox.Root aria-label='Roles' multiple onValueChange={onValueChange}>
        <Listbox.Item value='viewer'>
          <Listbox.ItemText value='viewer'>viewer</Listbox.ItemText>
        </Listbox.Item>
        <Listbox.Item value='admin' data-agent-confirm='Grants admin'>
          <Listbox.ItemText value='admin'>admin</Listbox.ItemText>
        </Listbox.Item>
      </Listbox.Root>,
    );
    const outcome = await agent.act({
      steps: [{ ref: 'Roles', action: 'setValue', args: [['viewer', 'admin']] }],
    });
    expect(outcome.error?.message).toBe(
      'Needs a person: "Grants admin". Ask them to make this change themselves.',
    );
    const unknown = await agent.act({
      steps: [{ ref: 'Roles', action: 'setValue', args: [['owner']] }],
    });
    expect(unknown.error?.message).toMatch(/^No item "owner" in Roles/);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("a tree's setChecked with a marked row needs a person, and refuses a disabled one", async () => {
    const agent = createAgent();
    const onCheckedChange = rs.fn();
    // Ours: nested rows, so a row can carry the mark.
    render(
      <Tree.Root aria-label='Permissions' onCheckedChange={onCheckedChange}>
        <Tree.Item value='read'>
          <Tree.Row>read</Tree.Row>
        </Tree.Item>
        <Tree.Item value='locked' disabled>
          <Tree.Row>locked</Tree.Row>
        </Tree.Item>
        <Tree.Item value='delete' data-agent-confirm='Grants delete'>
          <Tree.Row>delete</Tree.Row>
        </Tree.Item>
      </Tree.Root>,
    );
    const marked = await agent.act({
      steps: [{ ref: 'Permissions', action: 'setChecked', args: [['read', 'delete']] }],
    });
    expect(marked.error?.message).toMatch(/^Needs a person: "Grants delete"/);
    const disabled = await agent.act({
      steps: [{ ref: 'Permissions', action: 'setChecked', args: [['locked']] }],
    });
    expect(disabled.error?.message).toMatch(/^"locked" in Permissions \(c\d+\) is disabled now\.$/);
    expect(onCheckedChange).not.toHaveBeenCalled();
  });

  it("a toggle group's step reads each toggle's own mark and disabled state", async () => {
    const agent = createAgent();
    const onValueChange = rs.fn();
    render(
      <ToggleGroup.Root aria-label='Format' multiple onValueChange={onValueChange}>
        <ToggleGroup.Item value='bold'>bold</ToggleGroup.Item>
        <ToggleGroup.Item value='publish' data-agent-confirm='Publishes the post'>
          publish
        </ToggleGroup.Item>
        <ToggleGroup.Item value='locked' disabled>
          locked
        </ToggleGroup.Item>
      </ToggleGroup.Root>,
    );
    const marked = await agent.act({
      steps: [{ ref: 'Format', action: 'setValue', args: [['bold', 'publish']] }],
    });
    expect(marked.error?.message).toMatch(/^Needs a person: "Publishes the post"/);
    const disabled = await agent.act({
      steps: [{ ref: 'Format', action: 'setValue', args: [['locked']] }],
    });
    expect(disabled.error?.message).toMatch(/^"locked" in Format \(c\d+\) is disabled now\.$/);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  // A toggle group that holds one, "publish" marked and pressed. Ours: a ToggleGroup, whose single
  // mode is its options' `multiple`, not its value's shape.
  function singleGroup() {
    const onValueChange = rs.fn();
    const utils = render(
      <ToggleGroup.Root aria-label='Status' defaultValue='publish' onValueChange={onValueChange}>
        <ToggleGroup.Item value='publish' data-agent-confirm='Unpublishes the post'>
          publish
        </ToggleGroup.Item>
        <ToggleGroup.Item value='draft'>draft</ToggleGroup.Item>
      </ToggleGroup.Root>,
    );
    const pressed = () =>
      ['publish', 'draft'].filter(
        name => utils.getByRole('button', { name }).getAttribute('aria-pressed') === 'true',
      );
    return { onValueChange, pressed };
  }

  it('pressing another toggle in a group that holds one asks for the marked toggle it releases', async () => {
    const { onValueChange, pressed } = singleGroup();
    const outcome = await createAgent().act({
      steps: [{ ref: 'Status', action: 'toggle', args: ['draft'] }],
    });
    expect(outcome.error?.message).toMatch(/^Needs a person: "Unpublishes the post"/);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(pressed()).toEqual(['publish']);
  });

  it('a person who refuses releasing the marked toggle leaves the group as it was', async () => {
    const { onValueChange, pressed } = singleGroup();
    const allow = rs.fn(() => false);
    const outcome = await createAgent({ allow }).act({
      steps: [{ ref: 'Status', action: 'toggle', args: ['draft'] }],
    });
    expect(allow).toHaveBeenCalled();
    expect(outcome.ok).toBe(false);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(pressed()).toEqual(['publish']);
  });

  it('a person who allows releasing the marked toggle presses the other', async () => {
    const { onValueChange, pressed } = singleGroup();
    const outcome = await createAgent({ allow: () => true }).act({
      steps: [{ ref: 'Status', action: 'toggle', args: ['draft'] }],
    });
    expect(outcome.ok).toBe(true);
    // Ours: a single group's value is one string, not a list.
    expect(onValueChange.mock.lastCall?.[0]).toBe('draft');
    expect(pressed()).toEqual(['draft']);
  });

  it('a marked option that renders only while its select is open needs a person', async () => {
    const agent = createAgent();
    const onValueChange = rs.fn();
    render(
      <Select.Root items={noData} onValueChange={onValueChange}>
        <Select.Trigger aria-label='Plan' />
        <Select.Positioner>
          <Select.Content>
            <Select.Item value='Free'>
              <Select.ItemText>Free</Select.ItemText>
            </Select.Item>
            <Select.Item value='Pro' data-agent-confirm='Charges $20 a month'>
              <Select.ItemText>Pro</Select.ItemText>
            </Select.Item>
          </Select.Content>
        </Select.Positioner>
      </Select.Root>,
    );
    const outcome = await agent.act({
      steps: [{ ref: 'Plan', action: 'setValue', args: ['Pro'] }],
    });
    expect(outcome.error?.message).toMatch(/^Needs a person: "Charges \$20 a month"/);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  // Ours: a select keeps its value as paths (D3), so the option a step takes out is the path's leaf.
  it('dropping a marked selected option asks for it, with confirm and human-only marks', async () => {
    const seen: (string | undefined)[] = [];
    const agent = createAgent({
      allow: step => {
        seen.push(step.confirm);
        return true;
      },
    });
    const onValueChange = rs.fn();
    const plan = (mark: Record<string, string>) => (
      <Select.Root items={noData} defaultValue={[['Pro']]} onValueChange={onValueChange}>
        <Select.Trigger aria-label='Plan' />
        <Select.Positioner>
          <Select.Content>
            <Select.Item value='Free'>
              <Select.ItemText>Free</Select.ItemText>
            </Select.Item>
            <Select.Item value='Pro' {...mark}>
              <Select.ItemText>Pro</Select.ItemText>
            </Select.Item>
          </Select.Content>
        </Select.Positioner>
      </Select.Root>
    );
    const { unmount } = render(plan({ 'data-agent-human': 'Only the owner downgrades' }));
    const human = await agent.act({ steps: [{ ref: 'Plan', action: 'setValue', args: ['Free'] }] });
    expect(human.error?.message).toBe('Needs a person: Only the owner downgrades');
    expect(onValueChange).not.toHaveBeenCalled();
    unmount();
    render(plan({ 'data-agent-confirm': 'Downgrade' }));
    await agent.act({ steps: [{ ref: 'Plan', action: 'setValue', args: ['Free'] }] });
    expect(seen).toContain('Downgrade');
  });
});

describe('while allow decides', () => {
  it('a mark the page adds asks again, and a field disabled meanwhile refuses the step', async () => {
    render(
      <section data-testid='section'>
        <Field label='Billing email' />
      </section>,
    );
    const section = screen.getByTestId('section');
    const steps: { confirm?: string }[] = [];
    const marking = createAgent({
      allow: step => {
        steps.push(step);
        section.setAttribute('data-agent-confirm', 'Changes where invoices go');
        return true;
      },
    });
    await marking.act({
      steps: [{ ref: 'Billing email', action: 'setValue', args: ['a@example.com'] }],
    });
    expect(steps.map(step => step.confirm)).toEqual([undefined, 'Changes where invoices go']);
    section.removeAttribute('data-agent-confirm');
    const field = byTestId('Billing email', HTMLInputElement);
    const before = field.value;
    const disabling = createAgent({ allow: () => !!(field.disabled = true) });
    const outcome = await disabling.act({
      steps: [{ ref: 'Billing email', action: 'setValue', args: ['b@example.com'] }],
    });
    expect(outcome.error?.message).toMatch(/is disabled now\.$/);
    expect(field.value).toBe(before);
  });
});

describe('data-agent-hidden', () => {
  it('a component inside is left out of the snapshot, and a step that names it is told so', async () => {
    const agent = createAgent();
    render(
      <>
        <section data-agent-hidden=''>
          <Field label='New password' />
        </section>
        <Field label='Display name' />
      </>,
    );
    expect(onPage(agent).map(component => component.label)).toEqual(['Display name']);
    const outcome = await agent.act({
      steps: [{ ref: 'New password', action: 'setValue', args: ['x'] }],
    });
    expect(outcome.error?.message).toBe(
      `"New password" isn't available to agents here. Ask the person.`,
    );
  });

  it("its buttons can't be pressed, and its fields aren't kept after they leave", async () => {
    const agent = createAgent();
    const onClick = rs.fn();
    const { rerender } = render(
      <>
        <section data-agent-hidden=''>
          <Buttons text='Rotate keys' onClick={onClick} />
        </section>
        <section data-agent-hidden=''>
          <Field label='Recovery code' />
        </section>
      </>,
    );
    rerender(
      <section data-agent-hidden=''>
        <Buttons text='Rotate keys' onClick={onClick} />
      </section>,
    );
    expect(onPage(agent)).toEqual([]);
    expect(agent.snapshot().map(component => component.label)).not.toContain('Recovery code');
    await agent.act({ steps: [{ ref: 'Billing', action: 'press', args: ['Rotate keys'] }] });
    expect(onClick).not.toHaveBeenCalled();
  });

  it("a hidden input is left out too, and isn't kept after it leaves", async () => {
    const agent = createAgent();
    const { unmount } = render(<Field label='Session token' type='hidden' />);
    const el = byTestId('Session token', HTMLInputElement);
    // Ours: an app's own write, the way a hidden field gets its value.
    act(() => {
      el.value = 'tok_123';
      fireEvent.input(el);
    });
    expect(onPage(agent)).toEqual([]);
    unmount();
    expect(JSON.stringify(agent.snapshot())).not.toContain('tok_123');
  });
});

describe('data-agent-hidden inside a component', () => {
  it("text inside a marked element doesn't reach the agent", () => {
    const agent = createAgent();
    render(
      <Dialog.Root defaultOpen modal={false}>
        <Dialog.Positioner>
          <Dialog.Content aria-label='Recovery'>
            <Dialog.Description>
              Save your codes. <span data-agent-hidden=''>ABCD-1234</span>
            </Dialog.Description>
          </Dialog.Content>
        </Dialog.Positioner>
      </Dialog.Root>,
    );
    expect(JSON.stringify(agent.snapshot())).not.toContain('ABCD-1234');
    expect(onPage(agent)[0]?.text).toEqual(['Save your codes.']);
  });
});

describe('data-agent-secret', () => {
  it('the agent sees a value is filled, never what it is, and can still type it', async () => {
    const agent = createAgent();
    render(
      <section data-agent-secret=''>
        <Field label='Tax ID' />
      </section>,
    );
    expect(onPage(agent)).toEqual([expect.objectContaining({ label: 'Tax ID', value: '' })]);
    const outcome = await agent.act({
      steps: [{ ref: 'Tax ID', action: 'setValue', args: ['12-345'] }],
    });
    expect(fieldValue('Tax ID')).toBe('12-345');
    expect(JSON.stringify(outcome)).not.toContain('12-345');
    expect(outcome.values).toMatchObject({ [`${outcome.steps[0]?.ref} Tax ID`]: '[redacted]' });
    expect(onPage(agent)[0]?.value).toBe('[redacted]');
  });

  it('a password field is secret whatever the case of its type', async () => {
    const agent = createAgent();
    render(<Field label='Password' type='PassWord' />);
    await agent.act({ steps: [{ ref: 'Password', action: 'setValue', args: ['hunter2'] }] });
    expect(onPage(agent)[0]?.value).toBe('[redacted]');
  });

  it("a password's value never reaches the snapshot, even while shown", async () => {
    const agent = createAgent();
    render(<Field label='Password' type='password' />);
    const el = byTestId('Password', HTMLInputElement);
    await agent.act({ steps: [{ ref: 'Password', action: 'setValue', args: ['swordfish'] }] });
    // A show-password toggle turns it into a text field; it stays secret.
    el.type = 'text';
    expect(el.value).toBe('swordfish');
    expect(JSON.stringify(agent.snapshot())).not.toContain('swordfish');
    expect(onPage(agent)[0]?.value).toBe('[redacted]');
  });

  // Ours: upstream 64223f12 reads these with the secret text in.
  it("text inside a marked element reaches neither a dialog's description nor a row", () => {
    const agent = createAgent();
    render(
      <>
        <Dialog.Root defaultOpen modal={false}>
          <Dialog.Positioner>
            <Dialog.Content aria-label='Your API key'>
              <Dialog.Description>
                Copy <span data-agent-secret=''>sk-live-SECRET1</span> now
              </Dialog.Description>
            </Dialog.Content>
          </Dialog.Positioner>
        </Dialog.Root>
        <ul>
          <li>
            <span data-agent-secret=''>sk-live-SECRET3</span> Key
            <Checkbox.Root>
              <Checkbox.Control />
              <Checkbox.Label>Enabled</Checkbox.Label>
              <Checkbox.Input />
            </Checkbox.Root>
          </li>
        </ul>
      </>,
    );
    expect(JSON.stringify(agent.snapshot())).not.toContain('sk-live');
    expect(onPage(agent).find(found => found.label === 'Enabled')?.row).toBe('Key');
  });
});

describe('data-agent-human', () => {
  it('a human-only mark refuses even when allow says yes', async () => {
    const heard = agentActions();
    const allow = rs.fn(() => true);
    const agent = createAgent({ allow });
    const onClick = rs.fn();
    render(
      <div data-agent-human='Hold to delete'>
        <Buttons text='Delete' onClick={onClick} />
      </div>,
    );
    const outcome = await agent.act({
      steps: [{ ref: 'Billing', action: 'press', args: ['Delete'] }],
    });
    expect(outcome).toMatchObject({
      ok: false,
      error: { step: 0, message: 'Needs a person: Hold to delete' },
    });
    expect(allow).not.toHaveBeenCalled();
    expect(onClick).not.toHaveBeenCalled();
    expect(outcome.steps).toEqual([]);
    expect(heard).toEqual([
      {
        source: 'agent',
        component: 'toolbar',
        action: 'press',
        reason: null,
        ok: false,
        canceled: false,
      },
    ]);
  });

  it('the snapshot says so, and an empty mark reads as needing a person', () => {
    const agent = createAgent();
    render(
      <>
        <div data-agent-human='Hold to delete'>
          <Terms text='Delete forever' />
        </div>
        <div data-agent-human=''>
          <Terms text='Transfer ownership' />
        </div>
        <div data-agent-human>
          <Terms text='Close account' />
        </div>
      </>,
    );
    expect(onPage(agent)).toEqual([
      expect.objectContaining({ label: 'Delete forever', confirm: 'Hold to delete' }),
      expect.objectContaining({ label: 'Transfer ownership', confirm: 'This needs a person.' }),
      expect.objectContaining({ label: 'Close account', confirm: 'This needs a person.' }),
    ]);
  });
});

describe('the app refuses', () => {
  it("the app can refuse an agent's dismiss", async () => {
    const agent = createAgent();
    const onOpenChange = (open: boolean, details: { source: string; cancel(): void }) => {
      if (!open && details.source === 'agent') {
        details.cancel();
      }
    };
    render(
      <Dialog.Root defaultOpen modal={false} onOpenChange={onOpenChange}>
        <Dialog.Positioner>
          <Dialog.Content data-testid='invite' aria-label='Invite'>
            <input aria-label='Email' />
          </Dialog.Content>
        </Dialog.Positioner>
      </Dialog.Root>,
    );
    const ref = onPage(agent).find(component => component.component === 'dialog')?.ref ?? '';
    const outcome = await agent.act({ steps: [{ ref, action: 'setOpen', args: [false] }] });
    expect(outcome).toMatchObject({
      ok: false,
      // After UI SDK 60c23848 / 1eb139e1: a close the app cancels didn't take.
      error: { message: `setOpen on Invite (${ref}) didn't take: it is still true.` },
    });
    expect(screen.getByTestId('invite')).toBeInTheDocument();
    // A person's Escape still closes it.
    fireEvent.keyDown(screen.getByTestId('invite'), { key: 'Escape' });
    await act(async () => undefined);
    expect(screen.queryByTestId('invite')).toBeNull();
  });
});

// A dialog that holds unsaved work, in which Save closes it and Delete needs a person.
function EditRule({
  defaultOpen = false,
  onDismissAttempt,
  onOpenChange,
}: {
  defaultOpen?: boolean;
  onDismissAttempt: () => void;
  onOpenChange?: (open: boolean) => void;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const handleOpenChange = (next: boolean) => {
    onOpenChange?.(next);
    setOpen(next);
  };
  return (
    <Dialog.Root
      open={open}
      onOpenChange={handleOpenChange}
      dismissible={false}
      onDismissAttempt={onDismissAttempt}
    >
      <Dialog.Trigger>Edit</Dialog.Trigger>
      <Dialog.Positioner>
        <Dialog.Content data-testid='dialog--content'>
          <Dialog.Title>Edit rule</Dialog.Title>
          <button type='button' onClick={() => setOpen(false)}>
            Save
          </button>
          <button type='button' data-agent-confirm='Deletes the rule'>
            Delete
          </button>
        </Dialog.Content>
      </Dialog.Positioner>
    </Dialog.Root>
  );
}

describe('unsaved work', () => {
  it("an agent can't dismiss a dialog that holds unsaved work, but its Save still closes it", async () => {
    const agent = createAgent();
    const attempt = rs.fn();
    render(<EditRule defaultOpen onDismissAttempt={attempt} />);
    const closed = await agent.act({
      steps: [{ ref: 'Edit rule', action: 'setOpen', args: [false] }],
    });
    expect(closed.ok).toBe(false);
    expect(attempt).toHaveBeenCalledWith(
      expect.objectContaining({ reason: 'imperative', source: 'agent' }),
    );
    const saved = await agent.act({ steps: [{ ref: 'Save', action: 'press' }] });
    expect(saved.ok, saved.error?.message).toBe(true);
    expect(screen.queryByTestId('dialog--content')).toBeNull();
    expect(attempt).toHaveBeenCalledTimes(1);
  });

  it("an agent can't close a modal dialog through the trigger behind it", async () => {
    const agent = createAgent();
    const onOpenChange = rs.fn();
    render(<EditRule onDismissAttempt={rs.fn()} onOpenChange={onOpenChange} />);
    const press = () => agent.act({ steps: [{ ref: 'dialog', action: 'press' }] });
    expect((await press()).ok).toBe(true);
    expect(screen.getByTestId('dialog--content')).toBeInTheDocument();
    const pressed = await press();
    expect(pressed.ok).toBe(false);
    expect(pressed.error?.message).toMatch(
      /^Name the button to press in .* Buttons: Save, Delete\.$/,
    );
    expect(onOpenChange.mock.calls).toEqual([[true]]);
  });

  it('a refused press closes the non-dismissible dialog it opened, and reports no attempt', async () => {
    const agent = createAgent({ allow: step => !step.confirm });
    const attempt = rs.fn();
    const onOpenChange = rs.fn();
    render(<EditRule onDismissAttempt={attempt} onOpenChange={onOpenChange} />);
    const outcome = await agent.act({
      steps: [{ ref: 'dialog', action: 'press', args: ['Delete'] }],
    });
    expect(outcome.error?.message).toBe('The person said no to "Deletes the rule".');
    // It opened to find the button, and closed again.
    expect(onOpenChange.mock.calls.map(([open]) => open)).toEqual([true, false]);
    expect(screen.queryByTestId('dialog--content')).toBeNull();
    // A press that finds no such button puts it back too.
    await agent.act({ steps: [{ ref: 'dialog', action: 'press', args: ['Archive'] }] });
    expect(onOpenChange.mock.calls.map(([open]) => open)).toEqual([true, false, true, false]);
    expect(attempt).not.toHaveBeenCalled();
  });
});

// A save that takes a moment, then fails when told to.
const saving = async (fails: boolean) => {
  await new Promise(resolve => setTimeout(resolve, 120));
  if (fails) throw new Error('Offline');
};

function SaveButton({ fails }: { fails: boolean }) {
  const { props } = useAction(() => saving(fails));
  return (
    <Toolbar.Root aria-label='Rule'>
      <Toolbar.Item data-testid='save' {...props}>
        Save
      </Toolbar.Item>
    </Toolbar.Root>
  );
}

const SaveDialog = ({ fails }: { fails: boolean }) => (
  <Dialog.Root defaultOpen>
    <Dialog.Content aria-label='Rule'>
      <Dialog.Close data-testid='save' action={() => saving(fails)}>
        Save
      </Dialog.Close>
    </Dialog.Content>
  </Dialog.Root>
);

describe('async actions', () => {
  it.each([
    ['a useAction button', SaveButton],
    ['a Close part', SaveDialog],
  ])("an agent's press waits for the action and fails when it rejects: %s", async (_name, Save) => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    const agent = createAgent();
    const press = { steps: [{ ref: 'Rule', action: 'press', args: ['Save'] }] };
    const { rerender } = render(<Save fails />);
    const failed = await agent.act(press);
    expect(failed.ok).toBe(false);
    expect(failed.error?.message).toContain('its action failed: Offline');
    rerender(<Save fails={false} />);
    const saved = await agent.act(press);
    expect(saved.ok, saved.error?.message).toBe(true);
    expect(screen.queryByTestId('save')?.hasAttribute('data-pending') ?? false).toBe(false);
    warn.mockRestore();
  });
});

// A closed section holding a checkbox, inside a region the app marks.
function Billing(props: {
  mark: Record<string, string>;
  onValueChange: (value: string[]) => void;
}) {
  return (
    <div {...props.mark}>
      <Accordion.Root multiple onValueChange={props.onValueChange}>
        <Accordion.Item value='billing'>
          <Accordion.Heading>
            <Accordion.Trigger value='billing'>Billing</Accordion.Trigger>
          </Accordion.Heading>
          <Accordion.Content value='billing'>
            <Checkbox.Root data-testid='auto-renew'>
              <Checkbox.Control />
              <Checkbox.Label>Auto-renew</Checkbox.Label>
              <Checkbox.Input />
            </Checkbox.Root>
          </Accordion.Content>
        </Accordion.Item>
      </Accordion.Root>
    </div>
  );
}

describe('closed sections', () => {
  const step = { ref: 'Auto-renew', action: 'setChecked', args: [true] };

  it('a human-only section is never opened to find a component', async () => {
    const onValueChange = rs.fn();
    render(
      <Billing
        mark={{ 'data-agent-human': 'Only a person opens billing' }}
        onValueChange={onValueChange}
      />,
    );
    const outcome = await createAgent({ allow: () => true }).act({ steps: [step] });
    expect(outcome.ok).toBe(false);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  // After UI SDK cede51f3: a look never opens a marked section, whatever `allow` answers; a step
  // that names the section opens it, and asks.
  it('a confirm-marked section is never opened to look, and a step that names it asks', async () => {
    const onValueChange = rs.fn();
    render(
      <Billing mark={{ 'data-agent-confirm': 'Open billing?' }} onValueChange={onValueChange} />,
    );
    expect((await createAgent().act({ steps: [step] })).ok).toBe(false);
    const allow = rs.fn(() => true);
    expect((await createAgent({ allow }).act({ steps: [step] })).ok).toBe(false);
    expect(allow).not.toHaveBeenCalled();
    expect(onValueChange).not.toHaveBeenCalled();
    await createAgent({ allow }).act({
      steps: [{ ref: 'accordion', action: 'open', args: ['billing'] }],
    });
    expect(allow).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'open', args: ['billing'], confirm: 'Open billing?' }),
      expect.anything(),
    );
  });
});
