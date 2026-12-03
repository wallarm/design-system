// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// A labelled section and a fieldset's legend name the region a component is
// in, without the text a page keeps from agents. Ours: dialog triggers stand
// in for upstream's buttons, and until the snapshot carries `section` (Task 12,
// cede51f3) a region's name is read the way upstream's `sectionsOf` reads it,
// through `nameOf`; the `A > B` step half of the first test lands with it.

import type { ReactNode } from 'react';
import { afterEach, expect, it } from '@rstest/core';
import { cleanup, render, screen } from '@testing-library/react';
import * as Dialog from '../react/parts/dialog/Dialog';
import { createAgent } from './index';
import { nameOf } from './marks';
import { offPage } from './registry';

afterEach(() => {
  cleanup();
  offPage.clear();
});

const regions = 'fieldset, section';

// What upstream's snapshot says for each "Delete": the name of the region around it.
const sections = () =>
  ['Draft', 'Account', 'Card 4242'].flatMap(name => {
    const trigger = screen.queryByTestId(`delete-${name}`);
    const region = trigger?.closest(regions);
    return region ? [nameOf(region).slice(0, 80) || undefined] : [];
  });

function Delete({ name }: { name: string }) {
  return (
    <Dialog.Root>
      <Dialog.Trigger data-testid={`delete-${name}`}>Delete</Dialog.Trigger>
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
] as const)('%s tells two buttons of one name apart', (_, wrap) => {
  render(
    <div>
      {['Draft', 'Account'].map(name => (
        <div key={name}>{wrap(name, <Delete name={name} />)}</div>
      ))}
    </div>,
  );
  const agent = createAgent();
  expect(agent.snapshot().filter(entry => entry.label === 'Delete')).toHaveLength(2);
  expect(sections()).toEqual(['Draft', 'Account']);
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
  return { sections: sections(), found };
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
