// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// The marks an app writes for the agent bridge, as `observe` reads them:
// `data-agent-hidden` keeps a region from agents (the app's own `observe` still
// hears it), and `data-agent-secret` keeps values from the model. Ours: plain
// inputs join through `useNativeField`, and the agent reads them through `createAgent`.
import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { useNativeField } from '../react/useNativeField';
import { trustedEvent } from '../testing/input';
import { createAgent } from './agent';
import { type ObservedChange, observe } from './observe';

const cleanups: (() => void)[] = [];
afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
});

// An input with a label, which a test puts inside a marked region.
function Field({ label }: { label: string }) {
  return <input data-testid={label} aria-label={label} ref={useNativeField()} />;
}

// What a person's typing sends: a trusted keydown, then the input.
async function typeInto(label: string, value: string) {
  // Input tracking installs a microtask after the instance is made.
  await act(async () => undefined);
  const el = screen.getByTestId(label) as HTMLInputElement;
  fireEvent(el, trustedEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true })));
  el.value = value;
  fireEvent(el, trustedEvent(new Event('input', { bubbles: true })));
}

function logged() {
  const changes: ObservedChange[] = [];
  cleanups.push(observe(change => changes.push(change)));
  return changes;
}

describe('data-agent-hidden', () => {
  it("the agent doesn't hear its changes, and the app's observe does", async () => {
    const agent = createAgent();
    const heard: ObservedChange[] = [];
    cleanups.push(agent.subscribe(change => heard.push(change)));
    const changes = logged();
    render(
      <section data-agent-hidden=''>
        <Field label='Recovery email' />
      </section>,
    );
    await typeInto('Recovery email', 'me@example.com');
    expect(heard).toEqual([]);
    expect(changes).toEqual([
      expect.objectContaining({ label: 'Recovery email', value: 'me@example.com' }),
    ]);
  });
});

describe('data-agent-secret', () => {
  it('observe redacts it too', async () => {
    const changes = logged();
    render(
      <section data-agent-secret=''>
        <Field label='Tax ID' />
      </section>,
    );
    await typeInto('Tax ID', '12-345');
    expect(changes).toEqual([
      expect.objectContaining({ value: '[redacted]', previous: '[redacted]' }),
    ]);
  });
});

describe('mark names', () => {
  it("development warns about a misspelled mark, and not about an app's own data-agent attribute", async () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    logged();
    render(
      <>
        <section data-agent-confim='Charges $20'>
          <Field label='Amount' />
        </section>
        <section data-agent-id='42'>
          <Field label='Assignee' />
        </section>
      </>,
    );
    await typeInto('Amount', '20');
    await typeInto('Assignee', 'Ada');
    expect(warn).toHaveBeenCalledTimes(1);
    const text = String(warn.mock.calls[0]?.[0]);
    expect(text).toContain("data-agent-confim isn't an agent mark");
    expect(text).toContain('data-agent-confirm');
    expect(text).toMatch(/\(WDS-B050\)$/);
    warn.mockRestore();
  });
});
