// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// An agent reads components, items, buttons and triggers in the page's order, whatever order the
// parts bound in. Ours: ports of `core/test/agent-trigger-order.test.ts`,
// `react/test/agent-nested-page-order.test.tsx`, `web/test/agent-trigger-button.test.ts`, and
// 38efb100's `vue/test/agent-page-order.test.ts` and `solid/test/agent-off-page-order.test.tsx`,
// on React parts instead of `bind`, Vue, Solid or custom elements.
import type { ReactNode } from 'react';

import { afterEach, expect, it, rs } from '@rstest/core';
import { act, cleanup, render } from '@testing-library/react';
import { createPortal } from 'react-dom';

import { definePrimitive } from '../kernel/definePrimitive';
import { createParts } from '../react/createParts';
import * as Accordion from '../react/parts/accordion/Accordion';
import * as Dialog from '../react/parts/dialog/Dialog';
import * as Menu from '../react/parts/menu/Menu';
import * as Popover from '../react/parts/popover/Popover';
import * as Switch from '../react/parts/switch/Switch';
import * as Tabs from '../react/parts/tabs/Tabs';
import { createAgent } from './index';
import { offPage } from './registry';

afterEach(() => {
  // Ours: the registry is realm-global, so one test's off-page components would reach the next.
  cleanup();
  offPage.clear();
});

const settle = () => act(async () => undefined);

// Ours: a button primitive of its own, since the kernel has none yet.
const button = definePrimitive({
  name: 'button',
  state: () => ({}),
  api: () => ({}),
  slots: { root: {} },
});
const Button = createParts(button, { root: 'button' });

const entry = (component: string) =>
  createAgent()
    .snapshot()
    .find(item => item.component === component && !item.offPage);

// `agent-trigger-order.test.ts`. Ours: "Open a" is portaled to the top of the page after "Open b"
// renders, so React binds it second, as upstream binds trigger b first.
it('a closed popup lists its triggers in page order, whatever order they bind in', async () => {
  const top = document.body.insertBefore(document.createElement('div'), document.body.firstChild);
  render(
    <Popover.Root>
      <Popover.Trigger value='b'>Open b</Popover.Trigger>
      {createPortal(<Popover.Trigger value='a'>Open a</Popover.Trigger>, top)}
      <Popover.Positioner>
        <Popover.Content aria-label='Details'>Details</Popover.Content>
      </Popover.Positioner>
    </Popover.Root>,
  );
  await settle();
  expect(entry('popover')?.buttons).toEqual(['Open a', 'Open b']);
  cleanup();
  top.remove();
});

function Section({ value, children }: { value: string; children: ReactNode }) {
  return (
    <Accordion.Item value={value}>
      <Accordion.Heading>
        <Accordion.Trigger value={value}>{value}</Accordion.Trigger>
      </Accordion.Heading>
      <Accordion.Content value={value}>{children}</Accordion.Content>
    </Accordion.Item>
  );
}

// `agent-nested-page-order.test.tsx`. Ours: upstream's `closed` entry comes with Task 13 (145f4ed5), so
// the order is read from the components' labels.
it('a snapshot lists a nested component after the one around it', async () => {
  render(
    <Accordion.Root aria-label='Help topics' multiple defaultValue={['Shipping']}>
      <Section value='Orders'>Track an order.</Section>
      <Section value='Shipping'>
        <Accordion.Root aria-label='Shipping regions' multiple defaultValue={['Domestic']}>
          <Section value='Domestic'>Two to four days.</Section>
          <Section value='Express'>Next day.</Section>
        </Accordion.Root>
      </Section>
      <Section value='Returns'>Send it back.</Section>
    </Accordion.Root>,
  );
  await settle();
  const snapshot = createAgent()
    .snapshot()
    .filter(component => !component.offPage);
  expect(snapshot.map(component => component.label ?? component.component)).toEqual([
    'Help topics',
    'Shipping regions',
    'closed',
  ]);
});

// `agent-trigger-button.test.ts`. Ours: `asChild` makes one button both the Button and the
// dialog's trigger, as `ui-dialog-trigger` around `ui-button` does.
it('a press by label on a button inside a dialog trigger presses it', async () => {
  const agent = createAgent();
  const clicked = rs.fn();
  render(
    <Dialog.Root>
      <Dialog.Trigger asChild>
        <Button.Root onClick={clicked}>Delete project</Button.Root>
      </Dialog.Trigger>
      <Dialog.Positioner>
        <Dialog.Content>
          <Dialog.Title>Delete project?</Dialog.Title>
        </Dialog.Content>
      </Dialog.Positioner>
    </Dialog.Root>,
  );
  await settle();
  const outcome = await agent.act({ steps: [{ ref: 'Delete project', action: 'press' }] });
  expect(outcome.ok, outcome.error?.message).toBe(true);
  expect(clicked).toHaveBeenCalledTimes(1);
});

// 38efb100, `vue/test/agent-page-order.test.ts`.
it('tabs list replaced tabs in their order on the page', async () => {
  const tabs = (keys: string[]) => (
    <Tabs.Root defaultValue='one'>
      <Tabs.List aria-label='Sections'>
        {keys.map(key => (
          <Tabs.Trigger key={key} value={key}>
            {key.toUpperCase()}
          </Tabs.Trigger>
        ))}
      </Tabs.List>
    </Tabs.Root>
  );
  const { rerender } = render(tabs(['one', 'two', 'three']));
  await settle();
  rerender(tabs(['red', 'green', 'blue']));
  await settle();
  expect(entry('tabs')?.items?.map(item => item.value)).toEqual(['red', 'green', 'blue']);
});

it('an open menu lists its buttons in their order on the page', async () => {
  render(
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Positioner>
        <Menu.Content>
          <Menu.Item value='first'>First</Menu.Item>
          <Menu.ItemGroup>
            <Menu.ItemGroupLabel>Group</Menu.ItemGroupLabel>
            <Menu.Item value='grouped'>Grouped</Menu.Item>
          </Menu.ItemGroup>
          <Menu.Item value='last'>Last</Menu.Item>
        </Menu.Content>
      </Menu.Positioner>
    </Menu.Root>,
  );
  await settle();
  expect(entry('menu')?.buttons).toEqual(['First', 'Grouped', 'Last']);
});

// Ours: our tabs are named by their trigger, not their list, so the order is read by kind.
it('components inside one another leave the page in its order', async () => {
  const page = (shown: boolean) => (
    <div>
      {shown && (
        <Tabs.Root defaultValue='a'>
          <Tabs.List aria-label='Outer'>
            <Tabs.Trigger value='a'>A</Tabs.Trigger>
          </Tabs.List>
          <Tabs.Content value='a'>
            <Switch.Root aria-label='Inner' defaultChecked>
              <Switch.Control />
              <Switch.Input />
            </Switch.Root>
          </Tabs.Content>
        </Tabs.Root>
      )}
    </div>
  );
  const { rerender } = render(page(true));
  await settle();
  const agent = createAgent();
  agent.snapshot();
  rerender(page(false));
  await settle();
  expect(
    agent
      .snapshot()
      .filter(item => item.offPage)
      .map(item => item.component),
  ).toEqual(['tabs', 'switch']);
});

// 38efb100, `solid/test/agent-off-page-order.test.tsx`.
it('controls that leave the page together are listed in their order on it', async () => {
  const page = (open: boolean) => (
    <Popover.Root open={open}>
      <Popover.Trigger>Link settings</Popover.Trigger>
      <Popover.Positioner>
        <Popover.Content aria-label='Link'>
          <Switch.Root aria-label='Allow comments' defaultChecked>
            <Switch.Control />
            <Switch.Input />
          </Switch.Root>
          <Switch.Root aria-label='Expire in 7 days'>
            <Switch.Control />
            <Switch.Input />
          </Switch.Root>
        </Popover.Content>
      </Popover.Positioner>
    </Popover.Root>
  );
  const { rerender } = render(page(true));
  await settle();
  const agent = createAgent();
  agent.snapshot();
  rerender(page(false));
  await settle();
  expect(
    agent
      .snapshot()
      .filter(item => item.offPage)
      .map(item => item.label),
  ).toEqual(['Allow comments', 'Expire in 7 days']);
});
