// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// The agent names a component without the text a page keeps from it. Ours:
// React parts and plain elements stand in for upstream's web elements; the
// web-adapter cases of `agent-labels.test.ts` are skipped (R291: 1e6aef9b,
// d01d7852, 89e15f79 key every web part by its element, which React doesn't).
import { afterEach, expect, it } from '@rstest/core';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';

import { definePrimitive } from '../kernel/definePrimitive';
import { createParts } from '../react/createParts';
import * as Listbox from '../react/parts/listbox/Listbox';
import * as RadioGroup from '../react/parts/radioGroup/RadioGroup';
import * as Slider from '../react/parts/slider/Slider';
import { trustedEvent } from '../testing/input';
import { defined } from '../tests/dom';
import { type AgentOutcome, createAgent } from './index';
import { type ObservedChange, observe } from './observe';
import { offPage } from './registry';

const cleanups: (() => void)[] = [];
afterEach(() => {
  for (const each of cleanups.splice(0)) each();
  cleanup();
  offPage.clear();
});

const settle = () => act(async () => undefined);

// A slider whose one thumb a label element names, the way a field names it.
function Volume({ labelledBy, testId }: { labelledBy: string; testId?: string }) {
  return (
    <Slider.Root defaultValue={[50]}>
      <Slider.Control>
        <Slider.Track>
          <Slider.Range />
        </Slider.Track>
        <Slider.Thumb index={0} aria-labelledby={labelledBy} data-testid={testId} />
      </Slider.Control>
    </Slider.Root>
  );
}

it("a slider's name leaves out what its field's label keeps from agents", async () => {
  const agent = createAgent();
  render(
    <>
      <span id='budget'>
        Budget <span data-agent-hidden=''>for Canary</span>
      </span>
      <Volume labelledBy='budget' />
      <span id='bonus' data-agent-hidden=''>
        Canary bonus
      </span>
      <Volume labelledBy='bonus' />
    </>,
  );
  await settle();
  const sliders = agent
    .snapshot()
    .filter(({ component, offPage }) => component === 'slider' && !offPage);
  expect(sliders.map(component => component.label)).toEqual(['Budget', undefined]);
  const read = [
    agent.snapshot(),
    await agent.query({ kind: 'slider' }),
    await agent.query({ text: 'canary' }),
    await agent.act({ steps: [{ ref: 'bonus', action: 'setValue', args: [10] }] }),
  ];
  expect(JSON.stringify(read)).not.toMatch(/canary/i);
});

// Review Focus 1: a label inside a secret region names nothing the agent reads.
it('a component labelled from inside data-agent-secret never shows that text to the agent', async () => {
  const agent = createAgent();
  const changes: ObservedChange[] = [];
  cleanups.push(agent.subscribe(change => changes.push(change)));
  render(
    <>
      <div data-agent-secret=''>
        <h2 id='h'>Salary 120k</h2>
      </div>
      <Volume labelledBy='h' testId='thumb' />
    </>,
  );
  await settle();
  fireEvent(
    screen.getByTestId('thumb'),
    trustedEvent(new KeyboardEvent('keydown', { key: 'PageUp', bubbles: true })),
  );
  await settle();
  const snapshot = agent.snapshot();
  const slider = defined(
    snapshot.find(({ component }) => component === 'slider'),
    'the slider',
  );
  const outcome = await agent.act({
    steps: [{ ref: slider.ref, action: 'setValue', args: ['x'] }],
  });
  expect(outcome.ok).toBe(false);
  expect(changes.length).toBeGreaterThan(0);
  const read = [snapshot, await agent.query({}), changes, outcome.error];
  expect(JSON.stringify(read)).not.toContain('120k');
});

// The app's own observe reads names through the same gate (it skips only data-agent-hidden changes).
it("observe never shows a secret label's text either", async () => {
  const changes: ObservedChange[] = [];
  cleanups.push(observe(change => changes.push(change)));
  render(
    <>
      <div data-agent-secret=''>
        <h2 id='h'>Salary 120k</h2>
      </div>
      <Volume labelledBy='h' testId='thumb' />
    </>,
  );
  await settle();
  fireEvent(
    screen.getByTestId('thumb'),
    trustedEvent(new KeyboardEvent('keydown', { key: 'PageUp', bubbles: true })),
  );
  expect(changes.length).toBeGreaterThan(0);
  expect(JSON.stringify(changes)).not.toContain('120k');
});

// 898012f5
it("an item's label puts a space between its blocks, as it reads on the page", async () => {
  const agent = createAgent();
  const onValueChange = (value: unknown) => {
    picked = value;
  };
  let picked: unknown;
  render(
    <Listbox.Root aria-label='Plan' onValueChange={onValueChange}>
      <Listbox.Item value='starter'>
        <div>Starter</div>
        <div>$12</div>
      </Listbox.Item>
      <Listbox.Item value='team'>
        <span>Team</span>
        <div>
          <b>$2</b>4
        </div>
        <span>per seat</span>
      </Listbox.Item>
      <Listbox.Item value='business'>
        <span>Busi</span>
        <span>ness</span>
      </Listbox.Item>
    </Listbox.Root>,
  );
  await settle();
  expect(agent.snapshot().find(({ label }) => label === 'Plan')?.items).toEqual([
    { value: 'starter', label: 'Starter $12' },
    { value: 'team', label: 'Team $24 per seat' },
    { value: 'business', label: 'Business' },
  ]);
  const outcome = await agent.act({
    steps: [{ ref: 'Plan', action: 'setValue', args: ['Starter $12'] }],
  });
  expect(outcome.ok, outcome.error?.message).toBe(true);
  expect(picked).toBe('starter');
});

// a3bc191b (agent-labels-property.test.ts)
const dial = definePrimitive({
  name: 'dial',
  state: () => ({}),
  api: () => ({}),
  slots: { root: { role: 'group' } },
});
const Dial = createParts(dial, { root: 'div' });

it('a component whose element has a labels option is still named in the snapshot', async () => {
  render(<Dial.Root aria-label='Mixer' data-testid='dial' />);
  Object.defineProperty(screen.getByTestId('dial'), 'labels', { value: { a: 'Channel A' } });
  await settle();
  const snapshot = createAgent().snapshot();
  expect(snapshot.map(entry => entry.label)).toContain('Mixer');
});

// Ours: an icon's `aria-label` sits on a radio's input, and beats the badge beside it.
it("an item's aria-label names it, wherever the part that takes it is", async () => {
  const agent = createAgent();
  render(
    <RadioGroup.Root aria-label='Panel' defaultValue='user'>
      {['user', 'settings'].map(value => (
        <RadioGroup.Item key={value} value={value}>
          <span>1</span>
          <RadioGroup.ItemControl value={value} />
          <RadioGroup.ItemInput value={value} aria-label={`The ${value}`} />
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>,
  );
  await settle();
  const [group] = agent.snapshot().filter(({ offPage }) => !offPage);
  expect(group?.items).toEqual([
    { value: 'user', label: 'The user' },
    { value: 'settings', label: 'The settings' },
  ]);
  let outcome: AgentOutcome | undefined;
  await act(async () => {
    outcome = await agent.act({
      steps: [{ ref: 'Panel', action: 'setValue', args: ['The settings'] }],
    });
  });
  expect(outcome?.error).toBeUndefined();
  expect(screen.getByRole<HTMLInputElement>('radio', { name: 'The settings' }).checked).toBe(true);
});
