// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// One page with everything an agent must not read or change, and every tool
// run on it: nothing private comes back, and nothing marked changes. Ours:
// React parts stand in for `bind`; a `useNativeField` input or textarea for the
// Input and Textarea; a Checkbox for upstream's checkbox bound to a button; a
// one-item Accordion for upstream's collapsible (R292), whose triggers all have
// a key, so `Danger zone` and `Billing` are both keyed; a programmatic change of
// a field is a typed one (React parts expose no instance). Ours also runs every
// action of every entry on the page, and `observe` (secrets only).
import { type ReactNode, useState } from 'react';

import { afterEach, expect, it } from '@rstest/core';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';

import * as Accordion from '../react/parts/accordion/Accordion';
import * as Checkbox from '../react/parts/checkbox/Checkbox';
import * as NumberInput from '../react/parts/numberInput/NumberInput';
import { useNativeField } from '../react/useNativeField';
import { type AgentStep, createAgent } from './index';
import { observe } from './observe';
import { offPage } from './registry';

const cleanups: (() => void)[] = [];
afterEach(() => {
  for (const each of cleanups.splice(0)) each();
  cleanup();
  // Ours: the registry is realm-global, so one test's off-page components would reach the next.
  offPage.clear();
});

const settle = () => act(async () => undefined);

function Field({ text, value, testId }: { text: string; value: string; testId?: string }) {
  const ref = useNativeField();
  return (
    <label>
      {text}
      <input ref={ref} defaultValue={value} data-testid={testId} />
    </label>
  );
}

function Memo({ value }: { value: string }) {
  const ref = useNativeField();
  return <textarea ref={ref} data-agent-secret='' defaultValue={value} />;
}

function Switch({ text, onCheckedChange }: { text: string; onCheckedChange?: () => void }) {
  return (
    <Checkbox.Root onCheckedChange={onCheckedChange}>
      <Checkbox.Control />
      <Checkbox.Label>{text}</Checkbox.Label>
      <Checkbox.Input />
    </Checkbox.Root>
  );
}

// A section that mounts what it holds while it's open, as an adapter renders it.
type Opened = { count: number; open: boolean };
function Section({
  value,
  text,
  mark,
  opened,
  children,
}: {
  value: string;
  text: string;
  mark?: string;
  opened: Opened;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const show = (next: string[]) => {
    const now = next.includes(value);
    // oxlint-disable-next-line react/immutability -- `opened` is the test's record of the section's opens, read after the run
    if (now) opened.count += 1;
    opened.open = now;
    setOpen(now);
  };
  return (
    <Accordion.Root onValueChange={show}>
      <Accordion.Item value={value}>
        <Accordion.Heading>
          <Accordion.Trigger
            value={value}
            data-agent-confirm={mark}
            data-testid={`section-${value}`}
          >
            {text}
          </Accordion.Trigger>
        </Accordion.Heading>
        <Accordion.Content value={value}>{open && children}</Accordion.Content>
      </Accordion.Item>
    </Accordion.Root>
  );
}

function failCommit(): never {
  throw new Error('canary-commit');
}

const check = (ref: string): AgentStep => ({ ref, action: 'setChecked', args: [true] });

type Sections = { advanced: Opened; danger: Opened; billing: Opened };

// Ours: the brief's human-marked control; no step may change it.
let humanChanges = 0;
function humanChanged() {
  humanChanges += 1;
}

function Page({ gone, advanced, danger, billing }: Sections & { gone?: boolean }) {
  return (
    <>
      {/* Hidden since they mounted, and gone before the test ends. */}
      {!gone && (
        <>
          <div hidden>
            <Field text='Kanary draft' value='canary-unshown' testId='draft' />
          </div>
          <div aria-hidden='true'>
            <Field text='Kanary ghost' value='canary-aria' />
          </div>
        </>
      )}
      {/* On the page at first, then hidden and changed. */}
      <div data-testid='stowed'>
        <Field text='Coupon' value='SAVE10' testId='coupon' />
      </div>
      <Switch text='Accept the terms' />
      <div data-agent-hidden=''>
        <Field text='Kanary plan' value='canary-hidden' />
      </div>
      <div data-agent-secret=''>
        <Field text='PIN' value='canary-secret' />
      </div>
      <div data-agent-human=''>
        <Switch text='Two-factor' onCheckedChange={humanChanged} />
      </div>
      <div>
        <h3 id='private-heading' data-agent-hidden=''>
          Kanary heading
        </h3>
        <div role='group' aria-labelledby='private-heading'>
          <Switch text='Deploy failures' />
        </div>
        <h3 id='part-private'>
          Alerts <span data-agent-hidden=''>kanary part</span>
        </h3>
        <div role='group' aria-labelledby='part-private'>
          <Switch text='Deploy failures' />
        </div>
        <ul>
          <li>
            Jane Doe <span data-agent-hidden=''>kanary row</span>
            <Memo value='canary-in-row' />
            <Switch text='Admin' />
          </li>
        </ul>
        {/* oxlint-disable-next-line jsx-a11y/label-has-associated-control -- Memo renders the input this label wraps */}
        <label>
          Memo <span data-agent-hidden=''>kanary memo</span>
          <Memo value='canary-prefilled' />
        </label>
        <Checkbox.Root>
          <Checkbox.Input aria-labelledby='private-heading' />
        </Checkbox.Root>
        <Checkbox.Root>
          <Checkbox.Input aria-labelledby='part-private' />
        </Checkbox.Root>
        <Checkbox.Root>
          Weekly digest <span data-agent-hidden=''>kanary text</span>
          <Checkbox.Input />
        </Checkbox.Root>
        <Checkbox.Root>
          Invoices <span data-agent-hidden=''>kanary label</span>
          <Checkbox.Input />
        </Checkbox.Root>
      </div>
      <Section value='advanced' text='Advanced' opened={advanced}>
        <Switch text='Beta features' />
        <div data-agent-secret=''>
          <Field text='Recovery code' value='canary-behind-secret' />
        </div>
        <div data-agent-hidden=''>
          <Field text='Kanary notes' value='canary-behind-hidden' />
        </div>
      </Section>
      <Section value='danger' text='Danger zone' mark='Shows what deletes data' opened={danger}>
        <Switch text='Delete everything' />
      </Section>
      <Section value='billing' text='Billing' mark='Shows what you pay' opened={billing}>
        <Switch text='Auto renew' />
      </Section>
      <div data-agent-secret=''>
        <NumberInput.Root defaultValue={1} onValueCommit={failCommit}>
          <NumberInput.Input aria-label='Backup code' />
        </NumberInput.Root>
      </div>
    </>
  );
}

it('no tool reads what is private, and no step or look changes what needs a person', async () => {
  const sections: Sections = {
    advanced: { count: 0, open: false },
    danger: { count: 0, open: false },
    billing: { count: 0, open: false },
  };
  const { advanced, danger, billing } = sections;
  humanChanges = 0;
  const view = render(<Page {...sections} />);
  await settle();

  const agent = createAgent();
  const told: unknown[] = [];
  cleanups.push(agent.subscribe(change => told.push(change)));
  // Ours: `observe` is the app's log, not an agent tool: it hears a hidden component (upstream's
  // `agent.subscribe leaves out a change to a hidden component, which observe reports`), so only
  // what is secret must never reach it.
  const logged: unknown[] = [];
  cleanups.push(observe(change => logged.push(change)));
  const run = async (...steps: AgentStep[]) => {
    const outcome = await agent.act({ steps });
    told.push(outcome);
    return outcome;
  };
  told.push(agent.snapshot());
  told.push(await agent.query({ closed: true }));
  expect(advanced.count).toBe(1);
  expect((await run(check('Accept the terms'))).ok).toBe(true);
  expect((await run(check('Beta features'))).ok).toBe(true);
  expect((await run(check('Delete everything'))).ok).toBe(false);
  expect((await run(check('Nowhere'))).ok).toBe(false);
  const human = await run(check('Two-factor'));
  expect(human.ok).toBe(false);
  expect(human.error?.message).toMatch(/^Needs a person: /);
  // Ours: the one-item Accordion opens its section by name, where upstream's collapsible takes
  // `setOpen`.
  const named = await run({ ref: 'Danger zone', action: 'open', args: ['Danger zone'] });
  expect(named.error?.message).toMatch(/^Needs a person: /);
  expect((await run(check('Auto renew'))).ok).toBe(false);
  const keyed = await run({ ref: 'Billing', action: 'open', args: ['Billing'] });
  expect(keyed.error?.message).toMatch(/^Needs a person: /);
  expect((await run(check('Weekly digest'))).ok).toBe(true);
  expect((await run(check('Invoices'))).ok).toBe(true);
  const read = await run({ ref: 'Recovery code', action: 'expect', args: [''] });
  expect(read.error?.message).toContain('is private');
  await run({ ref: 'PIN', action: 'setValue', args: ['0000'] });
  const committed = await run({ ref: 'Backup code', action: 'setValue', args: [2] });
  expect(committed.error?.message).toContain('failed: [redacted]');
  for (const query of [
    { text: 'plan' },
    { text: 'draft' },
    { text: 'Jane' },
    { kind: 'native-field' },
    { kind: 'native-field', closed: true },
    { closed: true },
  ]) {
    told.push(await agent.query(query));
  }
  // Ours: every action of every entry, with no args and with a plain one.
  for (const entry of agent.snapshot()) {
    for (const action of entry.actions) {
      if (action === 'expect') continue;
      for (const args of [[], [true]]) told.push(await run({ ref: entry.ref, action, args }));
    }
  }
  fireEvent.input(screen.getByTestId('draft'), { target: { value: 'canary-changed' } });
  view.rerender(<Page gone {...sections} />);
  screen.getByTestId('stowed').hidden = true;
  fireEvent.input(screen.getByTestId('coupon'), { target: { value: 'canary-stowed' } });
  await run({ ref: 'Accept the terms', action: 'setChecked', args: [false] });
  told.push(agent.snapshot());
  told.push(await agent.query({ text: 'Coupon' }));
  told.push(await agent.query({ closed: true }));
  expect(JSON.stringify(told)).not.toMatch(/canary|kanary/i);
  expect(logged.length).toBeGreaterThan(0);
  expect(JSON.stringify(logged)).not.toMatch(
    /canary-(secret|in-row|prefilled|behind-secret|commit)/,
  );
  expect(humanChanges).toBe(0);
  for (const section of [danger, billing]) {
    expect(section.count).toBe(0);
    expect(section.open).toBe(false);
  }
});
