// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// What the snapshot lists and how a step finds it: a tooltip on a popup's
// trigger (b8d3fbbf), a page remounted in one task (6f2d219f), a display:
// contents component, listed and inert (7f0ffe63) and an empty one (186f7483). 9967c06b's closed
// context menu named by its content has no case: our menu has no `keepMounted`,
// so closed it has no content, and our keyless content names it while mounted. Ours: React parts stand in for `bind`
// and the web elements; jsdom has no layout, so `checkVisibility` stands in for
// the browser's in the display: contents case (upstream checks it in Playwright).
import { afterEach, expect, it, rs } from '@rstest/core';
import { act, cleanup, render } from '@testing-library/react';

import { definePrimitive } from '../kernel/definePrimitive';
import { createParts } from '../react/createParts';
import * as Accordion from '../react/parts/accordion/Accordion';
import * as Dialog from '../react/parts/dialog/Dialog';
import * as Popover from '../react/parts/popover/Popover';
import * as ScrollArea from '../react/parts/scrollArea/ScrollArea';
import * as Slider from '../react/parts/slider/Slider';
import * as Tooltip from '../react/parts/tooltip/Tooltip';
import { createAgent } from './index';
import { offPage } from './registry';

afterEach(() => {
  cleanup();
  offPage.clear();
});

const settle = () => act(async () => undefined);

it.each([false, true])(
  "a label a tooltip shares with its popup's trigger names the popup (tooltip open: %s)",
  async open => {
    const onOpenChange = rs.fn();
    render(
      <Popover.Root onOpenChange={onOpenChange}>
        <Tooltip.Root defaultOpen={open}>
          <Tooltip.Trigger asChild>
            <Popover.Trigger aria-label='Text color'>A</Popover.Trigger>
          </Tooltip.Trigger>
          <Tooltip.Positioner>
            <Tooltip.Content>Text color</Tooltip.Content>
          </Tooltip.Positioner>
        </Tooltip.Root>
        <Popover.Positioner>
          <Popover.Content aria-label='Colors'>Swatches</Popover.Content>
        </Popover.Positioner>
      </Popover.Root>,
    );
    await settle();
    const agent = createAgent();
    expect(agent.snapshot().filter(item => item.label === 'Text color')).toHaveLength(open ? 2 : 1);
    const result = await agent.act({
      steps: [{ ref: 'Text color', action: 'setOpen', args: [true] }],
    });
    expect(result.ok, result.error?.message).toBe(true);
    expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything());
  },
);

function Sections({ values }: { values: string[] }) {
  return (
    <Accordion.Root aria-label='Sections'>
      {values.map(value => (
        <Accordion.Item key={value} value={value}>
          <Accordion.Heading>
            <Accordion.Trigger value={value}>Section {value}</Accordion.Trigger>
          </Accordion.Heading>
          <Accordion.Content value={value}>Body {value}</Accordion.Content>
        </Accordion.Item>
      ))}
    </Accordion.Root>
  );
}

it.each([1, 2])('snapshot reads a page remounted in the same task, %i items', count => {
  const values = ['a', 'b'].slice(0, count);
  const agent = createAgent();
  const first = render(<Sections values={values} />);
  expect(agent.snapshot().length).toBeGreaterThan(0);
  first.unmount();
  render(<Sections values={values} />);
  expect(agent.snapshot().map(({ label }) => label)).toContain('Sections');
});

const meter = definePrimitive({
  name: 'meter',
  state: (options: { value?: number }) => ({ value: options.value ?? 0 }),
  api: () => ({}),
  slots: { root: {} },
});
const Meter = createParts(meter, { root: 'div' });

// jsdom: an element shows unless it, or an ancestor, is `hidden`, or it has `display: contents`.
async function withBoxes(run: () => Promise<void>) {
  const prototype = Element.prototype;
  const own = Object.getOwnPropertyDescriptor(prototype, 'checkVisibility');
  prototype.checkVisibility = function (this: Element) {
    return getComputedStyle(this).display !== 'contents' && !this.closest('[hidden]');
  };
  try {
    await run();
  } finally {
    if (own) Object.defineProperty(prototype, 'checkVisibility', own);
    else Reflect.deleteProperty(prototype, 'checkVisibility');
  }
}

it('a component with display: contents is listed when a child shows, and not when none does', () =>
  withBoxes(async () => {
    render(
      <>
        <Meter.Root
          role='meter'
          aria-label='Contents meter'
          aria-valuenow={42}
          value={42}
          style={{ display: 'contents' }}
        >
          <span>42</span>
        </Meter.Root>
        <Meter.Root
          role='meter'
          aria-label='Contents meter, hidden'
          aria-valuenow={42}
          value={42}
          style={{ display: 'contents' }}
        >
          <span hidden>42</span>
        </Meter.Root>
      </>,
    );
    await settle();
    const labels = createAgent()
      .snapshot()
      .map(({ label }) => label);
    expect(labels).toContain('Contents meter');
    expect(labels).not.toContain('Contents meter, hidden');
  }));

it("an agent can't change a component with display: contents whose children are inert", () =>
  withBoxes(async () => {
    const onValueChange = rs.fn();
    render(
      <Slider.Root
        aria-label='Contents slider, inert'
        defaultValue={[20]}
        onValueChange={onValueChange}
        style={{ display: 'contents' }}
      >
        <div inert>
          <Slider.Control>
            <Slider.Track />
            <Slider.Thumb index={0} />
          </Slider.Control>
        </div>
      </Slider.Root>,
    );
    await settle();
    const agent = createAgent();
    expect(agent.snapshot().find(({ label }) => label === 'Contents slider, inert')).toMatchObject({
      disabled: true,
      actions: [],
    });
    const outcome = await agent.act({
      steps: [{ ref: 'Contents slider, inert', action: 'setValue', args: [80] }],
    });
    expect(outcome.ok).toBe(false);
    expect(onValueChange).not.toHaveBeenCalled();
  }));

// Ours: an inert value inside a trigger in reach, like an Attribute's with
// `disableNestedInteractive`, is the trigger's text, not a control.
it("inert content inside a component in reach isn't listed, and its name means that component", async () => {
  const onOpenChange = rs.fn();
  render(
    <Popover.Root>
      <Popover.Trigger asChild>
        <div role='button' tabIndex={0}>
          Region{' '}
          <span inert>
            <Popover.Root onOpenChange={onOpenChange}>
              <Popover.Trigger>+4 more</Popover.Trigger>
            </Popover.Root>
          </span>
        </div>
      </Popover.Trigger>
    </Popover.Root>,
  );
  await settle();
  const agent = createAgent();
  const labels = agent.snapshot().map(({ label }) => label);
  expect(labels).toContain('Region +4 more');
  expect(labels).not.toContain('+4 more');
  // Its name means the trigger in reach.
  const outcome = await agent.act({ steps: [{ ref: '+4 more', action: 'setOpen', args: [true] }] });
  expect(outcome.steps[0]?.ref).toBe(agent.snapshot().find(c => c.label === 'Region +4 more')?.ref);
  expect(onOpenChange).not.toHaveBeenCalled();
});

// Ours: the dialog writes its inert on the next frame.
const afterFrame = () => act(() => new Promise(resolve => setTimeout(resolve, 50)));

// Ours: a modal opened in place, inside a focusable scroll area viewport, leaves the viewport in
// reach and makes what's around it inert. That inert is the modal's, not the viewport's text.
it('what a modal opened in place inside a focusable container covers stays listed, behind it', async () => {
  render(
    <ScrollArea.Root aria-label='Page'>
      <ScrollArea.Viewport tabIndex={0}>
        <main>
          <Popover.Root>
            <Popover.Trigger>Behind a modal</Popover.Trigger>
          </Popover.Root>
        </main>
        <Dialog.Root defaultOpen>
          <Dialog.Positioner>
            <Dialog.Content aria-label='Invite'>
              <Dialog.Close>Cancel</Dialog.Close>
            </Dialog.Content>
          </Dialog.Positioner>
        </Dialog.Root>
      </ScrollArea.Viewport>
    </ScrollArea.Root>,
  );
  await afterFrame();
  const agent = createAgent();
  expect(agent.snapshot().find(({ label }) => label === 'Behind a modal')).toMatchObject({
    disabled: true,
    actions: [],
  });
  const outcome = await agent.act({
    steps: [{ ref: 'Behind a modal', action: 'setOpen', args: [true] }],
  });
  expect(outcome.error?.message).toMatch(/is behind Invite \(.+\), which is open/);
});

it('what a nested modal covers in the modal under it stays listed, behind it', async () => {
  const page = (second: boolean) => (
    <ScrollArea.Root aria-label='Page'>
      <ScrollArea.Viewport tabIndex={0}>
        <Dialog.Root defaultOpen>
          <Dialog.Positioner>
            <Dialog.Content aria-label='Invite'>
              <Popover.Root>
                <Popover.Trigger>Under the second</Popover.Trigger>
              </Popover.Root>
              <Dialog.Root open={second}>
                <Dialog.Positioner>
                  <Dialog.Content aria-label='Confirm'>
                    <Dialog.Close>Cancel</Dialog.Close>
                  </Dialog.Content>
                </Dialog.Positioner>
              </Dialog.Root>
            </Dialog.Content>
          </Dialog.Positioner>
        </Dialog.Root>
      </ScrollArea.Viewport>
    </ScrollArea.Root>
  );
  const { rerender } = render(page(false));
  await afterFrame();
  rerender(page(true));
  await afterFrame();
  const agent = createAgent();
  expect(agent.snapshot().find(({ label }) => label === 'Under the second')).toMatchObject({
    disabled: true,
    actions: [],
  });
  const outcome = await agent.act({
    steps: [{ ref: 'Under the second', action: 'setOpen', args: [true] }],
  });
  expect(outcome.error?.message).toMatch(/is behind Confirm \(.+\), which is open/);
});

it('an empty component, with no name, state or actions, is left out of snapshot and query', async () => {
  const agent = createAgent();
  render(
    <>
      <ScrollArea.Root>
        <ScrollArea.Viewport>
          <ScrollArea.Content>Details</ScrollArea.Content>
        </ScrollArea.Viewport>
      </ScrollArea.Root>
      <Meter.Root value={2} />
      <Accordion.Root defaultValue={['orders']}>
        <Accordion.Item value='orders'>
          <Accordion.Heading>
            <Accordion.Trigger value='orders'>Orders</Accordion.Trigger>
          </Accordion.Heading>
          <Accordion.Content value='orders'>Details</Accordion.Content>
        </Accordion.Item>
      </Accordion.Root>
    </>,
  );
  await settle();
  const listed = agent
    .snapshot()
    .filter(component => !component.offPage)
    .map(component => component.component);
  expect(listed).not.toContain('scroll-area');
  expect(listed).toContain('meter');
  expect(listed).toContain('accordion');
  expect(await agent.query({ kind: 'scroll-area' })).toEqual([]);
});
