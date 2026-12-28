// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// A labelled section and a fieldset's legend name the region a component is
// in, without the text a page keeps from agents. Ours: dialog triggers stand
// in for upstream's buttons.

import type { ReactNode } from 'react';

import { afterEach, expect, it } from '@rstest/core';
import { cleanup, render } from '@testing-library/react';

import * as Dialog from '../react/parts/dialog/Dialog';
import { type Agent, createAgent } from './index';
import { offPage } from './registry';

afterEach(() => {
  cleanup();
  offPage.clear();
});

// What the snapshot says for each "Delete": the region around it.
const sections = (agent: Agent) =>
  agent
    .snapshot()
    .filter(entry => entry.label === 'Delete' && !entry.offPage)
    .map(entry => entry.section);

function Delete({ name, onPress }: { name: string; onPress?: (name: string) => void }) {
  const press = () => onPress?.(name);
  return (
    <Dialog.Root>
      <Dialog.Trigger data-testid={`delete-${name}`} onClick={press}>
        Delete
      </Dialog.Trigger>
    </Dialog.Root>
  );
}

it.each([
  [
    'a labelled section',
    (name: string, children: ReactNode) => <section aria-label={name}>{children}</section>,
  ],
  [
    'a fieldset with a legend',
    (name: string, children: ReactNode) => (
      <fieldset>
        <legend>{name}</legend>
        {children}
      </fieldset>
    ),
  ],
] as const)('%s tells two buttons of one name apart', async (_, wrap) => {
  const pressed: string[] = [];
  const onPress = (name: string) => {
    pressed.push(name);
  };
  render(
    <div>
      {['Draft', 'Account'].map(name => (
        <div key={name}>{wrap(name, <Delete name={name} onPress={onPress} />)}</div>
      ))}
    </div>,
  );
  const agent = createAgent();
  expect(sections(agent)).toEqual(['Draft', 'Account']);
  const outcome = await agent.act({ steps: [{ ref: 'Account > Delete', action: 'press' }] });
  expect(outcome.error).toBeUndefined();
  expect(pressed).toEqual(['Account']);
});

// Two buttons of one name, each in a fieldset whose legend `legend` writes.
async function twoFieldsets(
  legend: (name: string) => { fieldset?: object; legend: ReactNode; before?: ReactNode },
) {
  render(
    <div>
      {['Draft', 'Card 4242'].map(name => {
        const parts = legend(name);
        return (
          <div key={name}>
            {parts.before}
            <fieldset {...parts.fieldset}>
              {parts.legend}
              <Delete name={name} />
            </fieldset>
          </div>
        );
      })}
    </div>,
  );
  const agent = createAgent();
  expect(agent.snapshot().filter(entry => entry.label === 'Delete')).toHaveLength(2);
  const found = JSON.stringify([agent.snapshot(), await agent.query({ text: 'Delete' })]);
  return { sections: sections(agent), found };
}

it.each(['data-agent-hidden', 'data-agent-secret'])(
  'a legend inside %s names no section',
  async mark => {
    const { sections, found } = await twoFieldsets(name => ({
      legend: <legend {...(name === 'Draft' ? {} : { [mark]: '' })}>{name}</legend>,
    }));
    expect(sections).toEqual(['Draft', undefined]);
    expect(found).not.toContain('4242');
  },
);

it('a legend names its section without its hidden text', async () => {
  const { sections, found } = await twoFieldsets(name => ({
    legend:
      name === 'Draft' ? (
        <legend>{name}</legend>
      ) : (
        <legend>
          Card <span data-agent-hidden=''>4242</span>
        </legend>
      ),
  }));
  expect(sections).toEqual(['Draft', 'Card']);
  expect(found).not.toContain('4242');
});

it('a legend names its section without its secret text', async () => {
  const { sections, found } = await twoFieldsets(name => ({
    legend:
      name === 'Draft' ? (
        <legend>{name}</legend>
      ) : (
        <legend>
          Card <span data-agent-secret=''>4242</span>
        </legend>
      ),
  }));
  expect(sections).toEqual(['Draft', 'Card']);
  expect(found).not.toContain('4242');
});

it('a secret element a legend points to names nothing', async () => {
  const { sections, found } = await twoFieldsets(name => {
    const id = `namer-${name.replace(' ', '-')}`;
    return {
      before: (
        <span id={id} {...(name === 'Draft' ? {} : { 'data-agent-secret': '' })}>
          {name}
        </span>
      ),
      fieldset: { 'aria-labelledby': id },
      legend: <legend>Payment</legend>,
    };
  });
  expect(sections).toEqual(['Draft', 'Payment']);
  expect(found).not.toContain('4242');
});

it('an element inside a secret region that a fieldset points to names nothing', async () => {
  const { sections, found } = await twoFieldsets(name => {
    const id = `namer-${name.replace(' ', '-')}`;
    return {
      before: (
        <div {...(name === 'Draft' ? {} : { 'data-agent-secret': '' })}>
          <h2 id={id}>{name}</h2>
        </div>
      ),
      fieldset: { 'aria-labelledby': id },
      legend: <legend>Payment</legend>,
    };
  });
  expect(sections).toEqual(['Draft', 'Payment']);
  expect(found).not.toContain('4242');
});
