// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// The agent bridge's `act`: what a step changes, through the public entry.
// Ours: React parts stand in for `bind`, plain inputs join through
// `useNativeField`, a component's state is read back through `snapshot`, and
// popups are a Dialog (a popover's `agent` key lands later, Task 14).
import type { ChangeEvent, ComponentProps } from 'react';

import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';

import { setAnnouncer } from '../behaviors/platform/announce';
import { createController } from '../kernel/controller';
import { createChange } from '../kernel/createChange';
import { definePrimitive } from '../kernel/definePrimitive';
import { prop } from '../kernel/narrow';
import type { AgentSurface } from '../kernel/types';
import { createParts } from '../react/createParts';
import * as Accordion from '../react/parts/accordion/Accordion';
import * as Checkbox from '../react/parts/checkbox/Checkbox';
import * as Dialog from '../react/parts/dialog/Dialog';
import * as Menu from '../react/parts/menu/Menu';
import * as NumberInput from '../react/parts/numberInput/NumberInput';
import * as OtpInput from '../react/parts/otpInput/OTPInput';
import * as Popover from '../react/parts/popover/Popover';
import * as Select from '../react/parts/select/Select';
import * as Slider from '../react/parts/slider/Slider';
import * as Tabs from '../react/parts/tabs/Tabs';
import * as Toolbar from '../react/parts/toolbar/Toolbar';
import * as Tooltip from '../react/parts/tooltip/Tooltip';
import { useNativeField } from '../react/useNativeField';
import { ofType } from '../tests/dom';
import { AGENT_ACTION_EVENT, type Agent, type AgentStep, createAgent } from './index';
import { offPage } from './registry';

afterEach(() => {
  // Ours: the registry is realm-global, so one test's off-page components would reach the next.
  cleanup();
  offPage.clear();
});

// A checkbox with its label, the way the lab renders one.
function Terms({
  text = 'Accept the terms',
  ...props
}: {
  text?: string;
  disabled?: boolean;
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: unknown, details: { source: string; cancel(): void }) => void;
  'data-testid'?: string;
}) {
  return (
    <Checkbox.Root {...props}>
      <Checkbox.Control />
      <Checkbox.Label>{text}</Checkbox.Label>
      <Checkbox.Input />
    </Checkbox.Root>
  );
}

// A plain field joined to the kernel, as an app writes one.
function Field(props: {
  tag?: 'input' | 'textarea';
  label: string;
  type?: string;
  autoComplete?: string;
  defaultValue?: string;
}) {
  const { tag = 'input', label, ...rest } = props;
  const ref = useNativeField();
  return tag === 'input' ? (
    <input aria-label={label} ref={ref} {...rest} />
  ) : (
    <textarea aria-label={label} ref={ref} {...rest} />
  );
}

const settle = () => act(async () => undefined);

// A component's state as the agent reads it now, by its label.
const stateOf = (agent: Agent, label: string) =>
  agent.snapshot().find(component => component.label === label && !component.offPage);

describe('agent', () => {
  it('a step changes the component, reports the source agent and returns what changed', async () => {
    const agent = createAgent();
    const onCheckedChange = rs.fn();
    render(<Terms onCheckedChange={onCheckedChange} />);
    const [{ ref } = { ref: '' }] = agent.snapshot();
    const outcome = await agent.act({ steps: [{ ref, action: 'setChecked', args: [true] }] });
    expect(onCheckedChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ source: 'agent' }),
    );
    expect(outcome).toMatchObject({
      ok: true,
      steps: [
        {
          ref,
          changes: [
            { component: 'checkbox', label: 'Accept the terms', key: 'checked', value: true },
          ],
        },
      ],
      values: { [`${ref} Accept the terms`]: true },
    });
  });

  it("a step whose value the option's kind doesn't take fails and changes nothing", async () => {
    const agent = createAgent();
    render(<Terms />);
    const outcome = await agent.act({
      steps: [{ ref: 'Accept the terms', action: 'setChecked', args: ['not-a-boolean'] }],
    });
    expect(outcome).toMatchObject({
      ok: false,
      error: { message: expect.stringContaining('takes true or false, not "not-a-boolean"') },
    });
    expect(stateOf(agent, 'Accept the terms')?.checked).toBe(false);
  });

  it('a number option given text takes the number', async () => {
    const agent = createAgent();
    // Ours: a number input's `value` stands in for upstream's pagination `page`.
    render(
      <NumberInput.Root defaultValue={1}>
        <NumberInput.Input aria-label='Results' />
      </NumberInput.Root>,
    );
    await agent.act({ steps: [{ ref: 'Results', action: 'setValue', args: ['3'] }] });
    expect(stateOf(agent, 'Results')?.value).toBe(3);
  });

  it('the app can refuse a step in its change callback, since it knows the agent asked', async () => {
    const agent = createAgent();
    const refuse = (_checked: unknown, details: { source: string; cancel(): void }) => {
      if (details.source === 'agent') {
        details.cancel();
      }
    };
    render(
      <>
        <Terms onCheckedChange={refuse} />
        <Terms text='Saved' />
      </>,
    );
    const [{ ref } = { ref: '' }] = agent.snapshot();
    const outcome = await agent.act({
      steps: [
        { ref, action: 'setChecked', args: [true] },
        { ref: 'Saved', action: 'setChecked', args: [true] },
      ],
    });
    expect(outcome.error).toMatchObject({
      step: 0,
      message: expect.stringMatching(
        /^setChecked on Accept the terms \(c\d+\) didn't take: it is still false\./,
      ),
    });
    expect(stateOf(agent, 'Saved')?.checked).toBe(false);
  });

  it('allow refuses an action before it runs', async () => {
    const allow = rs.fn(() => false);
    const agent = createAgent({ allow });
    const onCheckedChange = rs.fn();
    render(<Terms onCheckedChange={onCheckedChange} />);
    const [{ ref } = { ref: '' }] = agent.snapshot();
    const outcome = await agent.act({ steps: [{ ref, action: 'setChecked', args: [true] }] });
    expect(outcome).toMatchObject({
      ok: false,
      error: { step: 0, message: `The app refused setChecked on ${ref}.` },
    });
    expect(allow).toHaveBeenCalledWith(
      {
        ref,
        component: 'checkbox',
        label: 'Accept the terms',
        action: 'setChecked',
        args: [true],
      },
      { signal: expect.any(AbortSignal) },
    );
    expect(onCheckedChange).not.toHaveBeenCalled();
  });

  it('a disabled component takes no actions, and a call says what it takes', async () => {
    const agent = createAgent();
    render(<Terms disabled />);
    const [component = { ref: '' }] = agent.snapshot();
    const outcome = await agent.act({
      steps: [{ ref: component.ref, action: 'setChecked', args: [true] }],
    });
    expect(outcome.error?.message).toContain('takes no setChecked now');
  });

  it('a component inside a disabled fieldset takes no actions', async () => {
    const agent = createAgent();
    // Ours: a checkbox stands in for upstream's select, whose `agent` key lands later.
    render(
      <fieldset disabled>
        <Terms text='Visibility' />
      </fieldset>,
    );
    const outcome = await agent.act({
      steps: [{ ref: 'Visibility', action: 'setChecked', args: [true] }],
    });
    expect(outcome.error?.message).toContain('takes no setChecked now');
  });

  it.each(['input', 'textarea'] as const)(
    'a %s inside a disabled fieldset takes no actions',
    async tag => {
      const agent = createAgent();
      render(
        <fieldset disabled>
          <Field tag={tag} label='Note' />
        </fieldset>,
      );
      const outcome = await agent.act({
        steps: [{ ref: 'Note', action: 'setValue', args: ['Changed'] }],
      });
      expect(outcome.error?.message).toContain('takes no setValue now');
      expect(screen.getByRole('textbox', { name: 'Note' })).toHaveValue('');
    },
  );

  it("a number input takes its field's name, not the name of a step button before it", async () => {
    const agent = createAgent();
    render(
      <>
        {/* oxlint-disable-next-line jsx-a11y/label-has-associated-control -- the input names itself with aria-labelledby, which the rule doesn't follow */}
        <label id='people-label'>People</label>
        <NumberInput.Root defaultValue={2}>
          <NumberInput.DecrementTrigger aria-label='One fewer person' />
          <NumberInput.Input aria-labelledby='people-label' />
        </NumberInput.Root>
      </>,
    );
    const outcome = await agent.act({ steps: [{ ref: 'People', action: 'setValue', args: [4] }] });
    expect(outcome.ok, outcome.error?.message).toBe(true);
    expect(stateOf(agent, 'People')?.value).toBe(4);
  });

  it('a component that leaves the page stays in the snapshot as off the page, with the state it had', async () => {
    const agent = createAgent();
    const { unmount } = render(<Terms defaultChecked text='Send a weekly digest' />);
    const [{ ref } = { ref: '' }] = agent.snapshot();
    unmount();
    const outcome = await agent.act({ steps: [{ ref, action: 'setChecked', args: [true] }] });
    expect(outcome.error?.message).toContain('No component');
  });

  it("a toolbar's buttons are pressed by their text", async () => {
    const agent = createAgent();
    const pressed: string[] = [];
    const bold = () => pressed.push('Bold');
    const italic = () => pressed.push('Italic');
    render(
      <Toolbar.Root aria-label='Format'>
        <Toolbar.Item onClick={bold}>Bold</Toolbar.Item>
        <Toolbar.Item onClick={italic}>Italic</Toolbar.Item>
      </Toolbar.Root>,
    );
    const outcome = await agent.act({
      steps: [{ ref: 'Format', action: 'press', args: ['Italic'] }],
    });
    expect(outcome.ok, outcome.error?.message).toBe(true);
    expect(pressed).toEqual(['Italic']);
  });

  it("a password's value never reaches the agent, even while it's shown", async () => {
    const agent = createAgent();
    // Ours: a shown password is a text field its autocomplete names, as a password input's toggle leaves it.
    render(<Field label='Password' type='text' autoComplete='current-password' />);
    const [component = { ref: '' }] = agent.snapshot();
    const outcome = await agent.act({
      steps: [{ ref: component.ref, action: 'setValue', args: ['swordfish'] }],
    });
    expect(screen.getByRole('textbox', { name: 'Password' })).toHaveValue('swordfish');
    expect(JSON.stringify(outcome)).not.toContain('swordfish');
    expect(agent.snapshot()[0]).toMatchObject({ component: 'native-field', value: '[redacted]' });
  });

  it('act finishes in a hidden tab, where the browser runs no frames', async () => {
    const hidden = rs.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    const frame = rs.spyOn(window, 'requestAnimationFrame').mockImplementation(() => 0);
    const agent = createAgent();
    render(<Terms />);
    const outcome = await agent.act({
      steps: [{ ref: 'Accept the terms', action: 'setChecked', args: [true] }],
    });
    expect(outcome.ok).toBe(true);
    expect(frame).not.toHaveBeenCalled();
    hidden.mockRestore();
    frame.mockRestore();
  });

  it("acts run one at a time, so one can't answer the confirm another waits on", async () => {
    let answer: (yes: boolean) => unknown = () => undefined;
    render(
      <>
        <Terms />
        <Terms text='Send a weekly digest' />
      </>,
    );
    let first = '';
    const agent = createAgent({
      allow: step =>
        step.ref !== first ||
        new Promise<boolean>(resolve => {
          answer = resolve;
        }),
    });
    first = agent.snapshot()[0]?.ref ?? '';
    const waiting = agent.act({
      steps: [{ ref: 'Accept the terms', action: 'setChecked', args: [true] }],
    });
    const next = agent.act({
      steps: [{ ref: 'Send a weekly digest', action: 'setChecked', args: [true] }],
    });
    await new Promise(resolve => setTimeout(resolve, 50));
    expect(stateOf(agent, 'Send a weekly digest')?.checked).toBe(false);
    answer(true);
    expect(await waiting).toMatchObject({ ok: true });
    expect(await next).toMatchObject({ ok: true });
    expect(
      [stateOf(agent, 'Accept the terms'), stateOf(agent, 'Send a weekly digest')].map(
        component => component?.checked,
      ),
    ).toEqual([true, true]);
  });

  it("a component whose elements are all hidden, like one in a closed dialog, isn't on the page", async () => {
    const agent = createAgent();
    render(
      <>
        <Terms text='Status' data-testid='shown' />
        <div hidden>
          <Terms text='Status' />
        </div>
      </>,
    );
    await agent.act({ steps: [{ ref: 'Status', action: 'setChecked', args: [true] }] });
    expect(agent.snapshot().find(component => component.testId === 'shown')?.checked).toBe(true);
  });

  it('a step without a ref or an action fails with a message the model can act on', async () => {
    const agent = createAgent();
    render(<Terms />);
    // A model's step with a key left out: built whole, then the key taken away.
    const withoutRef: AgentStep = { ref: 'Accept the terms', action: 'press' };
    Reflect.deleteProperty(withoutRef, 'ref');
    const noRef = await agent.act({ steps: [withoutRef] });
    expect(noRef.error).toEqual({
      step: 0,
      message: "steps[0] needs a ref: a component's ref from snapshot, or its label. No step ran.",
    });
    const withoutAction: AgentStep = { ref: 'Accept the terms', action: 'press' };
    Reflect.deleteProperty(withoutAction, 'action');
    const noAction = await agent.act({ steps: [withoutAction] });
    expect(noAction.error?.message).toBe(
      'steps[0], on "Accept the terms", needs an action, like "press". No step ran.',
    );
  });

  it('a button whose text a screen reader skips is pressed by its name', async () => {
    const agent = createAgent();
    render(
      <Dialog.Root defaultOpen>
        <Dialog.Positioner>
          <Dialog.Content aria-label='Invite'>
            <Dialog.Close aria-label='Close'>
              <span aria-hidden='true'>×</span>
            </Dialog.Close>
          </Dialog.Content>
        </Dialog.Positioner>
      </Dialog.Root>,
    );
    await settle();
    // Ours: the dialog is named by its Close here (a registry part-order difference), so the
    // step names it by its kind.
    const outcome = await agent.act({
      steps: [{ ref: 'dialog', action: 'press', args: ['Close'] }],
    });
    expect(outcome.ok, outcome.error?.message).toBe(true);
    expect(agent.snapshot().find(component => component.component === 'dialog')?.open).not.toBe(
      true,
    );
  });

  // Ours: Review Focus 5. The owner of a controlled value ignores the agent's change, so the step
  // must not claim it.
  it("a step on a controlled component its owner never updates didn't take", async () => {
    const agent = createAgent();
    const ignore = () => undefined;
    render(<Terms checked={false} onCheckedChange={ignore} />);
    const [{ ref } = { ref: '' }] = agent.snapshot();
    const outcome = await agent.act({ steps: [{ ref, action: 'setChecked', args: [true] }] });
    // After UI SDK 1eb139e1: a set whose value stays as it was didn't take.
    expect(outcome.error?.message).toMatch(
      /^setChecked on Accept the terms \(c\d+\) didn't take: it is still false\./,
    );
    expect(outcome.steps[0]?.changes).toBeUndefined();
    expect(outcome.values[`${ref} Accept the terms`]).toBe(false);
  });

  // Ours: the owner never updates the controlled value, like a to-do that moves to another list.
  it('a set whose component unmounts in its change callback takes', async () => {
    const agent = createAgent();
    let unmount = () => undefined;
    const moveAway = () => queueMicrotask(() => unmount());
    const view = render(
      <Terms text='Water the plants' checked={false} onCheckedChange={moveAway} />,
    );
    unmount = () => {
      unmount = () => undefined;
      view.unmount();
    };
    const outcome = await agent.act({
      steps: [{ ref: 'Water the plants', action: 'setChecked', args: [true] }],
    });
    expect(outcome.error).toBeUndefined();
  });

  it('a step on a controlled native field its owner never updates reports no change', async () => {
    const agent = createAgent();
    function Frozen() {
      const ref = useNativeField();
      const ignore = (_event: ChangeEvent<HTMLInputElement>) => undefined;
      return <input aria-label='Company' value='Acme' onChange={ignore} ref={ref} />;
    }
    render(<Frozen />);
    const [{ ref } = { ref: '' }] = agent.snapshot();
    const outcome = await agent.act({ steps: [{ ref, action: 'setValue', args: ['Globex'] }] });
    expect(outcome.steps[0]?.changes).toBeUndefined();
    expect(outcome.values[`${ref} Company`]).toBe('Acme');
    expect(screen.getByRole('textbox', { name: 'Company' })).toHaveValue('Acme');
  });

  it('a test id names a component when labels collide', async () => {
    const agent = createAgent();
    render(
      <>
        <Slider.Root data-testid='volume' defaultValue={[10]}>
          <Slider.Control>
            <Slider.Thumb index={0} aria-label='Level' />
          </Slider.Control>
        </Slider.Root>
        <Slider.Root data-testid='balance' defaultValue={[10]}>
          <Slider.Control>
            <Slider.Thumb index={0} aria-label='Level' />
          </Slider.Control>
        </Slider.Root>
      </>,
    );
    const outcome = await agent.act({
      steps: [{ ref: 'balance', action: 'setValue', args: [30] }],
    });
    expect(outcome.ok, outcome.error?.message).toBe(true);
    const byTestId = Object.fromEntries(
      agent.snapshot().map(component => [component.testId, component.value]),
    );
    expect(byTestId).toEqual({ volume: [10], balance: [30] });
  });

  it('an action a component does not take names the closest one it does', async () => {
    const agent = createAgent();
    render(<Terms />);
    const outcome = await agent.act({
      steps: [{ ref: 'Accept the terms', action: 'setCheked', args: [true] }],
    });
    expect(outcome.error?.message).toBe(
      `checkbox ${agent.snapshot()[0]?.ref} takes no setCheked now. It takes: setChecked. Did you mean "setChecked"?`,
    );
  });
});

// Ours: a button primitive of its own, since the kernel has none yet.
const button = definePrimitive({
  name: 'button',
  state: () => ({}),
  api: () => ({}),
  slots: { root: {} },
});
const Button = createParts(button, { root: 'button' });

describe('agent press', () => {
  it('presses the button a component is, and a button inside an open one', async () => {
    const agent = createAgent();
    const onClick = rs.fn();
    render(<Button.Root onClick={onClick}>Save</Button.Root>);
    const [component = { ref: '' }] = agent.snapshot();
    expect(component).toMatchObject({ component: 'button', label: 'Save', actions: ['press'] });
    await agent.act({ steps: [{ ref: component.ref, action: 'press' }] });
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  // Ours (R275): document-level click analytics can tell an agent's press from a person's.
  it("an agent press's click is marked as the agent's, and a person's is not", async () => {
    const agent = createAgent();
    const clicks: Event[] = [];
    const onClick = (event: Event) => clicks.push(event);
    document.addEventListener('click', onClick);
    render(<Button.Root data-testid='save'>Save</Button.Root>);
    await agent.act({ steps: [{ ref: 'Save', action: 'press' }] });
    screen.getByTestId('save').click();
    document.removeEventListener('click', onClick);
    const marked = ofType(prop(globalThis, Symbol.for('wds.agent.clicks@1')), WeakSet);
    expect(clicks.map(event => marked.has(event))).toEqual([true, false]);
  });

  it("a press takes a button's own text", async () => {
    const agent = createAgent();
    const action = rs.fn();
    render(<Button.Root onClick={action}>Save settings</Button.Root>);
    const saved = await agent.act({
      steps: [{ ref: 'Save settings', action: 'press', args: ['Save settings'] }],
    });
    expect(saved).toMatchObject({ ok: true, steps: [{ result: 'Pressed "Save settings".' }] });
    expect(action).toHaveBeenCalledTimes(1);
    const missed = await agent.act({
      steps: [{ ref: 'Save settings', action: 'press', args: ['Publish'] }],
    });
    expect(missed).toMatchObject({
      ok: false,
      error: { message: expect.stringContaining('Buttons: Save settings.') },
    });
    expect(action).toHaveBeenCalledTimes(1);
  });

  // Ours: `asChild` renders the Button's root as a link.
  it('a button rendered as a link lists press and takes it', async () => {
    const agent = createAgent();
    const onClick = rs.fn((event: { preventDefault(): void }) => event.preventDefault());
    render(
      <Button.Root asChild>
        <a href='#docs' onClick={onClick}>
          Get started
        </a>
      </Button.Root>,
    );
    await settle();
    expect(agent.snapshot()[0]).toMatchObject({
      component: 'button',
      label: 'Get started',
      actions: ['press'],
    });
    const pressed = await agent.act({ steps: [{ ref: 'Get started', action: 'press' }] });
    expect(pressed).toMatchObject({ ok: true, steps: [{ result: 'Pressed "Get started".' }] });
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  // Ours: `asChild` makes one button the Button's root and both popups' triggers.
  it('a press by label on a Button that opens a tooltip and a menu presses the Button', async () => {
    const agent = createAgent();
    const clicked = rs.fn();
    render(
      <Tooltip.Root>
        <Menu.Root>
          <Tooltip.Trigger asChild>
            <Menu.Trigger asChild>
              <Button.Root aria-label='Account' onClick={clicked} />
            </Menu.Trigger>
          </Tooltip.Trigger>
        </Menu.Root>
      </Tooltip.Root>,
    );
    await settle();
    const outcome = await agent.act({ steps: [{ ref: 'Account', action: 'press' }] });
    expect(outcome.ok, outcome.error?.message).toBe(true);
    expect(clicked).toHaveBeenCalledTimes(1);
  });

  it('a press with the text of a button in the dialog a Button opens is on the dialog', async () => {
    const agent = createAgent();
    const clicked = rs.fn();
    render(
      <Dialog.Root>
        <Dialog.Trigger asChild>
          <Button.Root>Delete project</Button.Root>
        </Dialog.Trigger>
        <Dialog.Positioner>
          <Dialog.Content aria-label='Delete project'>
            <button type='button' onClick={clicked}>
              Delete forever
            </button>
          </Dialog.Content>
        </Dialog.Positioner>
      </Dialog.Root>,
    );
    await settle();
    const outcome = await agent.act({
      steps: [{ ref: 'Delete project', action: 'press', args: ['Delete forever'] }],
    });
    expect(outcome.ok, outcome.error?.message).toBe(true);
    expect(clicked).toHaveBeenCalledTimes(1);
  });

  // Ours: an open popover stands in for upstream's open collapsible, which we don't have.
  it("an open component whose label only holds the words doesn't beat the exact label", async () => {
    const agent = createAgent();
    const pressed = rs.fn();
    render(
      <>
        <Button.Root onClick={pressed}>System</Button.Root>
        <Popover.Root defaultOpen>
          <Popover.Trigger>read live-system.png</Popover.Trigger>
          <Popover.Positioner>
            <Popover.Content aria-label='Read live-system.png'>image</Popover.Content>
          </Popover.Positioner>
        </Popover.Root>
      </>,
    );
    await settle();
    const outcome = await agent.act({ steps: [{ ref: 'System', action: 'press' }] });
    expect(outcome.error?.message).toMatch(/"System" names 2 components/);
    expect(pressed).not.toHaveBeenCalled();
    expect(agent.snapshot().find(component => component.component === 'popover')?.open).toBe(true);
  });

  it("a table's header row adds no row text, so a header button is found by its label", async () => {
    const agent = createAgent();
    const pressed: string[] = [];
    const press = (event: { currentTarget: HTMLElement }) =>
      pressed.push(event.currentTarget.textContent ?? '');
    render(
      <table>
        <thead>
          <tr>
            <th>
              <Button.Root onClick={press}>Email</Button.Root>
            </th>
            <th>
              <Button.Root onClick={press}>Status</Button.Root>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th>Row</th>
            <td>
              <Button.Root onClick={press}>Edit</Button.Root>
            </td>
          </tr>
        </tbody>
      </table>,
    );
    const rows = Object.fromEntries(
      agent
        .snapshot()
        .filter(component => !component.offPage)
        .map(component => [component.label, component.row]),
    );
    expect(rows).toEqual({ Email: undefined, Status: undefined, Edit: 'Row' });
    expect(await agent.act({ steps: [{ ref: 'Email', action: 'press' }] })).toMatchObject({
      ok: true,
    });
    expect(pressed).toEqual(['Email']);
  });

  // Ours (855bc7fd): upstream's `data-ending-style` exit marker is a content part whose overlay is
  // closed but still mounted. `data-state="closed"` is no marker: closed triggers rest in it.
  it("an exiting popup's content is not shown, a closed trigger is", async () => {
    const agent = createAgent();
    // An exit animation on the closed content (jsdom runs none; `whenExitEnds` reads the name).
    const style = document.head.appendChild(document.createElement('style'));
    style.textContent =
      '[data-testid="details--content"][data-state="closed"] { animation-name: out; }';
    render(
      <>
        <Accordion.Root multiple>
          <Accordion.Item value='faq'>
            <Accordion.Heading>
              <Accordion.Trigger value='faq'>FAQ</Accordion.Trigger>
            </Accordion.Heading>
            <Accordion.Content value='faq'>Answers</Accordion.Content>
          </Accordion.Item>
        </Accordion.Root>
        <Tabs.Root defaultValue='general'>
          <Tabs.List aria-label='Settings'>
            <Tabs.Trigger value='general'>General</Tabs.Trigger>
            <Tabs.Trigger value='billing'>Billing</Tabs.Trigger>
          </Tabs.List>
        </Tabs.Root>
        <Tooltip.Root>
          <Tooltip.Trigger>Help</Tooltip.Trigger>
        </Tooltip.Root>
        <Popover.Root defaultOpen data-testid='details'>
          <Popover.Positioner>
            <Popover.Content aria-label='Details'>
              <button type='button'>Inside</button>
            </Popover.Content>
          </Popover.Positioner>
        </Popover.Root>
      </>,
    );
    await settle();
    const kinds = () =>
      agent
        .snapshot()
        .filter(component => !component.offPage)
        .map(component => component.component);
    // After UI SDK 145f4ed5: the closed FAQ section and Billing tab end the snapshot.
    expect(kinds()).toEqual(['accordion', 'tabs', 'tooltip', 'popover', 'closed']);
    const closed = await agent.act({
      steps: [{ ref: 'Details', action: 'setOpen', args: [false] }],
    });
    expect(closed.ok, closed.error?.message).toBe(true);
    await settle();
    // Still leaving: the content stays in the page until its animation ends.
    expect(screen.getByTestId('details--content')).toHaveAttribute('data-state', 'closed');
    expect(kinds()).toEqual(['accordion', 'tabs', 'tooltip', 'closed']);
    const outcome = await agent.act({
      steps: [
        { ref: 'FAQ', action: 'open', args: ['faq'] },
        { ref: 'Settings', action: 'setValue', args: ['billing'] },
        { ref: 'Help', action: 'press' },
      ],
    });
    expect(outcome.ok, outcome.error?.message).toBe(true);
    style.remove();
  });
});

describe('agent refs', () => {
  it('twins with the same label that leave and come back keep their own refs, with no off-page copy left', async () => {
    const agent = createAgent();
    const first = render(
      <>
        <Terms text='Notify me' defaultChecked />
        <Terms text='Notify me' />
      </>,
    );
    const [, refB = ''] = agent.snapshot().map(component => component.ref);
    first.unmount();
    render(
      <>
        <Terms text='Notify me' defaultChecked />
        <Terms text='Notify me' />
      </>,
    );
    agent.snapshot();
    await agent.act({ steps: [{ ref: refB, action: 'setChecked', args: [true] }] });
    expect(
      agent
        .snapshot()
        .filter(component => component.label === 'Notify me')
        .map(component => component.checked),
    ).toEqual([true, true]);
  });
});

describe('agent act', () => {
  it('runs several steps in order, finds components by label or row text, and reports what they changed', async () => {
    const agent = createAgent();
    const onCheckedChange = rs.fn();
    render(
      <>
        <Terms onCheckedChange={onCheckedChange} />
        <Terms text='Send a weekly digest' />
      </>,
    );
    const outcome = await agent.act({
      steps: [
        { ref: 'Accept the terms', action: 'setChecked', args: [true] },
        { ref: 'weekly', action: 'setChecked', args: [true] },
      ],
    });
    expect(onCheckedChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ source: 'agent' }),
    );
    expect(outcome).toMatchObject({
      ok: true,
      steps: [
        { step: 0, changes: [{ label: 'Accept the terms', key: 'checked', value: true }] },
        { step: 1, changes: [{ label: 'Send a weekly digest', key: 'checked', value: true }] },
      ],
    });
    expect(Object.entries(outcome.values)).toEqual(
      expect.arrayContaining([
        [expect.stringContaining('Accept the terms'), true],
        [expect.stringContaining('Send a weekly digest'), true],
      ]),
    );
  });

  it('names a component by whole words of its label, so part of a word matches nothing', async () => {
    const agent = createAgent();
    const { rerender } = render(<Terms text='Username' />);
    const missed = await agent.act({
      steps: [{ ref: 'Name', action: 'setChecked', args: [true] }],
    });
    expect(missed.ok).toBe(false);
    expect(missed.error?.message).toContain('No component "Name"');
    rerender(
      <>
        <Terms text='Username' />
        <Terms text='Display name' />
      </>,
    );
    const found = await agent.act({ steps: [{ ref: 'name', action: 'setChecked', args: [true] }] });
    expect(found.ok).toBe(true);
    expect(stateOf(agent, 'Display name')?.checked).toBe(true);
  });

  it('names a component ignoring accents and case', async () => {
    const agent = createAgent();
    const labels = ['Région', 'İl', 'Straße', 'Łódź', 'Ørsted'];
    render(
      <div>
        {labels.map(text => (
          <Terms key={text} text={text} />
        ))}
      </div>,
    );
    const outcome = await agent.act({
      steps: ['Region', 'il', 'STRASSE', 'lodz', 'orsted'].map(ref => ({
        ref,
        action: 'setChecked',
        args: [true],
      })),
    });
    expect(outcome.ok, outcome.error?.message).toBe(true);
    expect(labels.map(label => stateOf(agent, label)?.checked)).toEqual([
      true,
      true,
      true,
      true,
      true,
    ]);
  });

  it('labels that differ only by an accent name both components, with their refs', async () => {
    const agent = createAgent();
    render(
      <>
        <Terms text='Résumé' />
        <Terms text='Resume' />
      </>,
    );
    const refs = agent
      .snapshot()
      .filter(component => !component.offPage)
      .map(component => `${component.ref} ${component.label}`);
    const outcome = await agent.act({
      steps: [{ ref: 'resume', action: 'setChecked', args: [true] }],
    });
    expect(outcome.error?.message).toBe(
      `"resume" names 2 components: ${refs.join(', ')}. Use a ref. A page tells them apart with a word in one label the other lacks, like a verb or the row's name.`,
    );
  });

  it("an exact label doesn't beat a row that holds the same words, since page text can be anyone's", async () => {
    const agent = createAgent();
    render(
      // Ours: list items stand in for upstream's role=row elements.
      <ul>
        <li>
          <span>Jane Doe</span> <span>jane@acme.com</span>
          <Checkbox.Root>
            <Checkbox.Control />
            <Checkbox.Input aria-label='Admin' />
          </Checkbox.Root>
        </li>
        <li>
          <Checkbox.Root>
            <Checkbox.Control />
            <Checkbox.Input aria-label='Jane Doe' />
          </Checkbox.Root>
        </li>
      </ul>,
    );
    const outcome = await agent.act({
      steps: [{ ref: 'Jane Doe', action: 'setChecked', args: [true] }],
    });
    expect(outcome.error?.message).toMatch(
      /"Jane Doe" names 2 components: c\d+ Admin \(Jane Doe jane@acme\.com\), c\d+ Jane Doe\. Use a ref\. A page tells them apart with a word in one label the other lacks, like a verb or the row's name\./,
    );
    expect(agent.snapshot().map(component => component.checked)).toEqual([false, false]);
  });

  it('a label that matches exactly still wins when nothing else holds its words', async () => {
    const agent = createAgent();
    render(
      <>
        <Terms text='Name' />
        <Terms text='Email' />
      </>,
    );
    const outcome = await agent.act({
      steps: [{ ref: 'name', action: 'setChecked', args: [true] }],
    });
    expect(outcome.ok).toBe(true);
    expect(stateOf(agent, 'Name')?.checked).toBe(true);
  });

  it('stops at the first step that fails and says which', async () => {
    const agent = createAgent();
    render(
      <>
        <Terms />
        <Terms text='Send a weekly digest' />
      </>,
    );
    const outcome = await agent.act({
      steps: [
        { ref: 'Accept the terms', action: 'setChecked', args: [true] },
        { ref: 'Send', action: 'setValue', args: ['x'] },
        { ref: 'Send a weekly digest', action: 'setChecked', args: [true] },
      ],
    });
    expect(outcome).toMatchObject({
      ok: false,
      error: { step: 1, message: expect.stringContaining('takes no setValue') },
    });
    expect(outcome.steps).toHaveLength(1);
  });

  it('a label that names two components is refused, with their refs', async () => {
    const agent = createAgent();
    render(
      <>
        <Terms text='Deploy failures' />
        <Terms text='Deploy failures' />
      </>,
    );
    const outcome = await agent.act({
      steps: [{ ref: 'Deploy failures', action: 'setChecked', args: [true] }],
    });
    expect(outcome.error?.message).toMatch(/names 2 components/);
  });

  it('a slider given text takes the number in it', async () => {
    const agent = createAgent();
    render(
      <Slider.Root min={30} max={365} defaultValue={[30]}>
        <Slider.Control>
          <Slider.Thumb index={0} aria-label='Data retention' />
        </Slider.Control>
      </Slider.Root>,
    );
    await agent.act({
      steps: [{ ref: 'Data retention', action: 'setValue', args: ['90 days'] }],
    });
    // Ours: a slider's value is its thumbs' values.
    expect(stateOf(agent, 'Data retention')?.value).toEqual([90]);
    const outcome = await agent.act({
      steps: [{ ref: 'Data retention', action: 'setValue', args: ['a lot'] }],
    });
    expect(outcome.error?.message).toMatch(/takes a number/);
  });

  it("on a long page, act's values keep the fields it touched or changed, then others up to 100, and how many more", async () => {
    const agent = createAgent();
    render(
      <div>
        {Array.from({ length: 150 }, (_, index) => `Admin ${index}`).map(text => (
          <Terms key={text} text={text} />
        ))}
      </div>,
    );
    const outcome = await agent.act({
      steps: [{ ref: 'Admin 149', action: 'setChecked', args: [true] }],
    });
    const { more, ...fields } = outcome.values;
    expect(Object.keys(fields)).toHaveLength(100);
    expect(more).toBeGreaterThanOrEqual(50);
    expect(fields[`${outcome.steps[0]?.ref} Admin 149`]).toBe(true);
  });
});

// A popup of actions on a member's row, opened from its trigger. Ours: a Dialog, since a
// popover's `agent` key lands later (Task 14).
function Actions({
  disabled,
  ariaDisabled,
  inDisabledFieldset,
  confirm,
  onClick,
  onOpenChange,
}: {
  disabled?: boolean;
  ariaDisabled?: boolean;
  inDisabledFieldset?: boolean;
  confirm?: string;
  onClick?: () => void;
  onOpenChange?: (open: boolean, details: { source: string }) => void;
}) {
  const remove = (
    <button
      type='button'
      disabled={disabled}
      aria-disabled={ariaDisabled || undefined}
      data-agent-confirm={confirm}
      onClick={onClick}
    >
      Remove
    </button>
  );
  return (
    <Dialog.Root onOpenChange={onOpenChange}>
      <Dialog.Trigger data-testid='trigger' aria-label='Actions for Tom Becker' />
      <Dialog.Positioner>
        <Dialog.Content aria-label='Member'>
          {inDisabledFieldset ? <fieldset disabled>{remove}</fieldset> : remove}
        </Dialog.Content>
      </Dialog.Positioner>
    </Dialog.Root>
  );
}

const dialogOpen = (agent: Agent) =>
  agent.snapshot().find(component => component.component === 'dialog')?.open;

describe('agent act on a popup', () => {
  it('press opens a closed popup to press a button inside it', async () => {
    const agent = createAgent();
    const onClick = rs.fn();
    render(<Actions onClick={onClick} />);
    const outcome = await agent.act({
      steps: [{ ref: 'Tom Becker', action: 'press', args: ['remove'] }],
    });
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
    expect(dialogOpen(agent)).toBe(true);
  });

  it.each([
    ['a disabled button', { disabled: true }],
    ['an aria-disabled button', { ariaDisabled: true }],
  ])('a press on %s fails, and closes the popup it opened', async (_name, props) => {
    const agent = createAgent();
    const onClick = rs.fn();
    render(<Actions onClick={onClick} {...props} />);
    const outcome = await agent.act({
      steps: [{ ref: 'Tom Becker', action: 'press', args: ['Remove'] }],
    });
    expect(outcome).toMatchObject({
      ok: false,
      error: { message: expect.stringContaining('"Remove"') },
    });
    expect(outcome.error?.message).toContain('disabled');
    expect(dialogOpen(agent)).toBe(false);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('a press on a button a disabled fieldset disables fails', async () => {
    const agent = createAgent();
    const onClick = rs.fn();
    render(<Actions onClick={onClick} inDisabledFieldset />);
    const outcome = await agent.act({
      steps: [{ ref: 'Tom Becker', action: 'press', args: ['Remove'] }],
    });
    expect(outcome).toMatchObject({
      ok: false,
      error: { message: expect.stringContaining('disabled') },
    });
    expect(onClick).not.toHaveBeenCalled();
  });

  it("a press allow refuses doesn't open the popup", async () => {
    const allow = rs.fn(() => false);
    const agent = createAgent({ allow });
    const changes: unknown[] = [];
    const onOpenChange = (open: boolean, details: { source: string }) =>
      changes.push([open, details.source]);
    render(<Actions onOpenChange={onOpenChange} />);
    const outcome = await agent.act({
      steps: [{ ref: 'Tom Becker', action: 'press', args: ['Remove'] }],
    });
    expect(outcome.error?.message).toMatch(/^The app refused press on c\d+\.$/);
    expect(allow).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'press', args: ['Remove'] }),
      expect.anything(),
    );
    expect(changes).toEqual([]);
    expect(dialogOpen(agent)).toBe(false);
  });

  it('a press refused once its button shows closes the popup it opened', async () => {
    const agent = createAgent({ allow: step => !step.confirm });
    const onClick = rs.fn();
    const changes: unknown[] = [];
    const onOpenChange = (open: boolean, details: { source: string }) =>
      changes.push([open, details.source]);
    render(
      <Actions onClick={onClick} onOpenChange={onOpenChange} confirm='Removes Tom from the team' />,
    );
    const outcome = await agent.act({
      steps: [{ ref: 'Tom Becker', action: 'press', args: ['Remove'] }],
    });
    expect(outcome.error?.message).toBe('The person said no to "Removes Tom from the team".');
    expect(changes).toEqual([
      [true, 'agent'],
      [false, 'agent'],
    ]);
    expect(dialogOpen(agent)).toBe(false);
    expect(onClick).not.toHaveBeenCalled();

    const alone = await createAgent().act({
      steps: [{ ref: 'Tom Becker', action: 'press', args: ['Remove'] }],
    });
    expect(alone.error?.message).toMatch(/^Needs a person/);
    expect(dialogOpen(agent)).toBe(false);
  });
  it('a press on a disabled button in a popup the person opened fails, and leaves it open', async () => {
    const agent = createAgent();
    const onClick = rs.fn();
    render(<Actions onClick={onClick} disabled />);
    // Ours: the person opens it with a click on its trigger.
    fireEvent.click(screen.getByTestId('trigger'));
    await waitFor(() => expect(dialogOpen(agent)).toBe(true));
    const outcome = await agent.act({
      steps: [{ ref: 'Tom Becker', action: 'press', args: ['Remove'] }],
    });
    expect(outcome.ok).toBe(false);
    expect(dialogOpen(agent)).toBe(true);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('a press on a button disabled while its confirmation is pending fails, and closes the popup', async () => {
    let answer: ((allowed: boolean) => void) | undefined;
    const agent = createAgent({
      allow: step => !step.confirm || new Promise<boolean>(resolve => (answer = resolve)),
    });
    const onClick = rs.fn();
    render(<Actions onClick={onClick} confirm='Removes Tom from the team' />);
    const outcome = agent.act({
      steps: [{ ref: 'Tom Becker', action: 'press', args: ['Remove'] }],
    });
    await waitFor(() => expect(answer).toBeDefined());
    ofType(screen.getByRole('button', { name: 'Remove' }), HTMLButtonElement).disabled = true;
    answer?.(true);
    const result = await outcome;
    expect(result).toMatchObject({
      ok: false,
      error: { message: expect.stringContaining('"Remove"') },
    });
    expect(result.error?.message).toContain('disabled');
    expect(dialogOpen(agent)).toBe(false);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('a refused press returns once the dialog it opened has left the page', async () => {
    let approve = false;
    const agent = createAgent({ allow: step => !step.confirm || approve });
    // Ours: the dialog's content renders only while it's open, as the lab's does.
    render(
      <Dialog.Root>
        <Dialog.Trigger>Delete project</Dialog.Trigger>
        <Dialog.Positioner>
          <Dialog.Content>
            <Dialog.Title>Delete Apollo?</Dialog.Title>
            <button type='button' data-agent-confirm='Deletes the project'>
              Delete forever
            </button>
          </Dialog.Content>
        </Dialog.Positioner>
      </Dialog.Root>,
    );
    const remove = {
      steps: [{ ref: 'Delete project', action: 'press', args: ['Delete forever'] }],
    };
    expect((await agent.act(remove)).error?.message).toBe(
      'The person said no to "Deletes the project".',
    );
    approve = true;
    expect(await agent.act(remove)).toMatchObject({ ok: true });
  });

  it("query and a refused step's message read a closed popup without opening it", async () => {
    const agent = createAgent();
    const changes: unknown[] = [];
    const onOpenChange = (open: boolean, details: { source: string }) =>
      changes.push([open, details.source]);
    render(<Actions onOpenChange={onOpenChange} />);
    expect(await agent.query({ within: 'Tom Becker' })).toEqual([
      expect.objectContaining({ items: [] }),
    ]);
    const outcome = await agent.act({
      // After UI SDK cede51f3: a setValue naming a button would be a press now.
      steps: [{ ref: 'Tom Becker', action: 'setChecked', args: [true] }],
    });
    expect(outcome.error?.message).toMatch(
      /press takes the text of a button inside it, and opens it first/,
    );
    expect(changes).toEqual([]);
  });
});

describe('a custom action that returns a Promise', () => {
  const drafts = definePrimitive({
    name: 'drafts',
    state: () => ({}),
    api: () => ({
      save: async (fails: boolean) => {
        await Promise.resolve();
        if (fails) {
          throw new Error('The server is down.');
        }
      },
    }),
    agent: { actions: { save: (api, fails: boolean) => api.save(fails) } },
    slots: { root: {} },
  });
  const Drafts = createParts(drafts, { root: 'div' });

  it('is still running when the step ends', async () => {
    const agent = createAgent();
    render(<Drafts.Root aria-label='Drafts' />);
    const outcome = await agent.act({ steps: [{ ref: 'Drafts', action: 'save', args: [false] }] });
    expect(outcome).toMatchObject({ ok: true, steps: [{ result: 'pending' }] });
  });

  it('fails the step when it rejects before the step ends', async () => {
    const agent = createAgent();
    render(<Drafts.Root aria-label='Drafts' />);
    const outcome = await agent.act({ steps: [{ ref: 'Drafts', action: 'save', args: [true] }] });
    expect(outcome.ok).toBe(false);
    expect(JSON.stringify(outcome)).toContain('The server is down.');
  });
});

describe("a primitive's agent key", () => {
  type SizeApi = { setValue(value: string): void; resetSizes(): void };
  type SizeState = { value: unknown; items: string[]; visible: boolean };
  // A size picker built from scratch, the way someone builds their own primitive.
  const sizes = (agent?: AgentSurface<SizeState, SizeApi>) =>
    definePrimitive({
      name: 'size-picker',
      options: { visible: 'boolean' },
      state: (options: { visible?: boolean }): SizeState => ({
        value: 'm',
        items: ['s', 'm', 'l'],
        visible: options.visible ?? true,
      }),
      api: ({ store }): SizeApi => ({
        setValue: value => store.set({ value }),
        resetSizes: () => store.set({ value: 'm' }),
      }),
      agent,
      slots: { root: {} },
    });
  const setValueOnly = {
    actions: { setValue: (api: SizeApi, value: string) => api.setValue(value) },
  };

  it('the items its agent key gives show in the snapshot for any action', async () => {
    const steps = [
      { value: 'account', label: 'Account' },
      { value: 'profile', label: 'Profile' },
    ];
    const stepper = definePrimitive({
      name: 'stepper',
      state: () => ({ value: 'account' }),
      api: ({ store }) => ({ goTo: (value: string) => store.set({ value }) }),
      agent: { actions: { goTo: (api, value: string) => api.goTo(value) }, items: () => steps },
      slots: { root: {} },
    });
    const Stepper = createParts(stepper, { root: 'div' });
    render(<Stepper.Root aria-label='Signup' />);
    const agent = createAgent();
    const [{ ref, items } = { ref: '', items: [] }] = agent.snapshot();
    expect(items).toEqual(steps);
    const outcome = await agent.act({
      steps: [{ ref, action: 'goTo', args: [items?.[1]?.value] }],
    });
    expect(outcome.ok).toBe(true);
    expect(agent.snapshot()[0]).toMatchObject({ value: 'profile' });
  });

  it('its actions are the only ones an agent sees and takes', async () => {
    const agent = createAgent();
    const Sizes = createParts(sizes(setValueOnly), { root: 'div' });
    render(<Sizes.Root aria-label='Size' />);
    const [{ ref, actions } = { ref: '', actions: [] }] = agent.snapshot();
    expect(actions).toEqual(['setValue']);
    const outcome = await agent.act({ steps: [{ ref, action: 'resetSizes', args: [] }] });
    expect(outcome.ok).toBe(false);
  });

  it('a closed list refuses text that names none of its items', async () => {
    const agent = createAgent();
    const Open = createParts(sizes(setValueOnly), { root: 'div' });
    const { unmount } = render(<Open.Root aria-label='Size' />);
    const [{ ref } = { ref: '' }] = agent.snapshot();
    await agent.act({ steps: [{ ref, action: 'setValue', args: ['xl'] }] });
    expect(agent.snapshot()[0]).toMatchObject({ value: 'xl' });
    unmount();
    offPage.clear();
    const Closed = createParts(sizes({ ...setValueOnly, closed: true }), { root: 'div' });
    render(<Closed.Root aria-label='Size' />);
    const [{ ref: closedRef } = { ref: '' }] = agent.snapshot();
    const outcome = await agent.act({
      steps: [{ ref: closedRef, action: 'setValue', args: ['xl'] }],
    });
    expect(outcome.ok).toBe(false);
    expect(agent.snapshot()[0]).toMatchObject({ value: 'm' });
  });

  it('an action with no option in the schema takes its arguments unchecked', async () => {
    const agent = createAgent();
    const Sizes = createParts(sizes(setValueOnly), { root: 'div' });
    render(<Sizes.Root aria-label='Size' />);
    const outcome = await agent.act({ steps: [{ ref: 'Size', action: 'setValue', args: [42] }] });
    expect(outcome.ok).toBe(true);
    expect(agent.snapshot()[0]).toMatchObject({ value: 42 });
  });
});

// Ours: no password-input part, so a primitive with `visible` stands in for UI SDK's Password Input.
describe('a private field', () => {
  const password = definePrimitive({
    name: 'password-input',
    state: () => ({ value: 'hunter2', visible: false }),
    controlled: ['value', 'visible'],
    api: ({ store }) => ({ setVisible: (visible: boolean) => store.set({ visible }) }),
    agent: {
      secret: true,
      actions: { setVisible: (api, visible: boolean) => api.setVisible(visible) },
    },
    slots: { root: {} },
  });
  const Password = createParts(password, { root: 'div' });
  const plans = () => [
    { value: 'free', label: 'Free' },
    { value: 'pro', label: 'Pro' },
  ];

  it("how a private field shows isn't redacted: a password's visible and a list's open", async () => {
    const agent = createAgent();
    render(
      <>
        <Password.Root aria-label='Password' />
        <div data-agent-secret=''>
          <Select.Root items={plans}>
            <Select.Trigger aria-label='Plan' />
            <Select.Positioner>
              <Select.Content />
            </Select.Positioner>
          </Select.Root>
        </div>
      </>,
    );
    const read = (label: string) => agent.snapshot().find(component => component.label === label);
    expect(read('Password')).toMatchObject({ value: '[redacted]', visible: false });
    expect(read('Plan')).toMatchObject({ open: false });
    const outcome = await agent.act({
      steps: [
        { ref: 'Password', action: 'setVisible', args: [true] },
        { ref: 'Plan', action: 'setOpen', args: [true] },
      ],
    });
    expect(outcome).toMatchObject({
      ok: true,
      steps: [
        { changes: [{ key: 'visible', value: true }] },
        { changes: [{ key: 'open', value: true }] },
      ],
    });
    expect(read('Password')).toMatchObject({ value: '[redacted]', visible: true });
    expect(read('Plan')).toMatchObject({ open: true });
    expect(JSON.stringify(outcome)).not.toContain('hunter2');
  });
});

// Ported from d5c6249e (64223f12): an agent's step is a whole interaction, so what it changed on a
// key its component commits commits once as the step ends. Ours: React parts stand in for `bind`,
// a slider's value is its thumbs' values, and the number input's `increment` is a second setValue.
describe('an agent step commits', () => {
  type Commit = (value: unknown, details: { reason: string; source: string }) => void;

  function Seats(props: {
    value?: number[];
    defaultValue?: number[];
    onValueCommit?: Commit;
    onValueChange?: (value: number[]) => void;
  }) {
    return (
      <Slider.Root {...props}>
        <Slider.Control>
          <Slider.Thumb index={0} aria-label='Seats' />
        </Slider.Control>
      </Slider.Root>
    );
  }

  function Price(props: {
    label?: string;
    value?: number;
    defaultValue?: number;
    onValueCommit?: Commit;
  }) {
    const { label = 'Price', ...rest } = props;
    return (
      <NumberInput.Root {...rest}>
        <NumberInput.Input aria-label={label} />
      </NumberInput.Root>
    );
  }

  it("a step's change commits once, like a drag that ended or text typed and left", async () => {
    const agent = createAgent();
    const onSeats = rs.fn();
    const onPrice = rs.fn();
    render(
      <>
        <Seats defaultValue={[70]} onValueCommit={onSeats} />
        <Price defaultValue={70} onValueCommit={onPrice} />
      </>,
    );
    const heard: unknown[] = [];
    const unsubscribe = agent.subscribe(change => heard.push([change.label, change.value]));
    const outcome = await agent.act({
      steps: [
        { ref: 'Seats', action: 'setValue', args: [30] },
        { ref: 'Price', action: 'setValue', args: [30] },
        { ref: 'Price', action: 'setValue', args: [31] },
      ],
    });
    unsubscribe();
    expect(outcome.ok).toBe(true);
    expect(onSeats.mock.calls).toEqual([
      [[30], expect.objectContaining({ reason: 'imperative', source: 'agent' })],
    ]);
    expect(onPrice.mock.calls).toEqual([
      [30, expect.objectContaining({ reason: 'imperative', source: 'agent' })],
      [31, expect.objectContaining({ reason: 'imperative', source: 'agent' })],
    ]);
    expect(onSeats.mock.calls[0]?.[1]).not.toHaveProperty('cancel');
    expect(heard).toEqual([
      ['Seats', [30]],
      ['Price', 30],
      ['Price', 31],
    ]);
  });

  it("a change that didn't take, or one code makes, commits nothing", async () => {
    const agent = createAgent();
    const onValueCommit = rs.fn();
    const ignore = () => undefined;
    render(
      <>
        <Seats value={[70]} onValueChange={ignore} onValueCommit={onValueCommit} />
        <Price value={70} onValueCommit={onValueCommit} />
      </>,
    );
    await agent.act({ steps: [{ ref: 'Seats', action: 'setValue', args: [30] }] });
    await agent.act({ steps: [{ ref: 'Price', action: 'setValue', args: [71] }] });
    expect(stateOf(agent, 'Seats')?.value).toEqual([70]);
    expect(stateOf(agent, 'Price')?.value).toBe(70);
    expect(onValueCommit).not.toHaveBeenCalled();
  });

  it("what a private field's commit throws reads redacted, and a public field's reads as it is", async () => {
    const agent = createAgent();
    const refuse = (label: string) => () => {
      throw new Error(`${label} 4242 was refused`);
    };
    render(
      <>
        <div data-agent-secret=''>
          <Price label='Pin' defaultValue={1} onValueCommit={refuse('Pin')} />
        </div>
        <Price label='Seats' defaultValue={1} onValueCommit={refuse('Seats')} />
      </>,
    );
    const set = (ref: string) => agent.act({ steps: [{ ref, action: 'setValue', args: [2] }] });
    const secret = await set('Pin');
    expect(secret.error?.message).toMatch(/^The commit of Pin \(c\d+\) failed: \[redacted\]$/);
    expect(JSON.stringify(secret)).not.toContain('4242');
    expect(screen.getByRole('spinbutton', { name: 'Pin' })).toHaveValue('2');
    expect((await set('Seats')).error?.message).toBe('Seats 4242 was refused');
    expect(stateOf(agent, 'Seats')?.value).toBe(2);
  });

  it('only the component a step names commits, so a private one its callback mounts and changes commits nothing', async () => {
    // Ours: the private Limit is on the page from the start, and the callback changes it through
    // its controller, so its change is the agent's, as upstream's `limit.api.setValue` is.
    const agent = createAgent();
    const limit =
      createController<
        Required<NonNullable<ComponentProps<typeof NumberInput.Root>['controller']>>
      >();
    const onLimitCommit = rs.fn(() => {
      throw new Error('Limit 4242 was refused');
    });
    const onValueCommit = rs.fn();
    const follow = (value: number[]) => limit.setValue((value[0] ?? 0) * 10);
    render(
      <>
        <Seats defaultValue={[1]} onValueChange={follow} onValueCommit={onValueCommit} />
        <div data-agent-secret=''>
          <NumberInput.Root defaultValue={1} onValueCommit={onLimitCommit} controller={limit}>
            <NumberInput.Input aria-label='Limit' />
          </NumberInput.Root>
        </div>
      </>,
    );
    const outcome = await agent.act({ steps: [{ ref: 'Seats', action: 'setValue', args: [2] }] });
    expect(JSON.stringify(outcome)).not.toContain('4242');
    expect(outcome.ok).toBe(true);
    expect(screen.getByRole('spinbutton', { name: 'Limit' })).toHaveValue('20');
    expect(onLimitCommit).not.toHaveBeenCalled();
    expect(onValueCommit).toHaveBeenCalledTimes(1);
  });

  it('a step that fails after it moved the value still commits where it landed', async () => {
    // Ours: a stepper that rounds and then fails stands in for upstream's slider, whose step fails
    // when a set value lands elsewhere ("took 3, not 2.5"); ours has no such check yet.
    const rounded = definePrimitive({
      name: 'rounded',
      commits: ['value'],
      state: (options: { defaultValue?: number; onValueCommit?: Commit }) => ({
        value: options.defaultValue ?? 0,
      }),
      options: { onValueCommit: 'callback' },
      api: ctx => {
        const change = createChange(ctx);
        return {
          setValue(value: number) {
            const landed = Math.round(value);
            change('value', landed, { reason: 'imperative' });
            if (landed !== value) throw new Error(`took ${landed}, not ${value}`);
          },
        };
      },
      agent: { actions: { setValue: (api, value: number) => api.setValue(value) } },
      slots: { root: {} },
    });
    const Rounded = createParts(rounded, { root: 'div' });
    const agent = createAgent();
    const onValueCommit = rs.fn();
    render(<Rounded.Root aria-label='Seats' defaultValue={12} onValueCommit={onValueCommit} />);
    const outcome = await agent.act({
      steps: [{ ref: 'Seats', action: 'setValue', args: [2.5] }],
    });
    expect(outcome.error?.message).toMatch(/took 3, not 2\.5/);
    expect(onValueCommit.mock.calls).toEqual([
      [3, expect.objectContaining({ reason: 'imperative', source: 'agent' })],
    ]);
  });

  // Ours: an OTP input commits itself, once its last cell fills (DS `onValueComplete`), so a step
  // adds no commit of its own: a code it fills commits once, and one it leaves partial commits none.
  it('an OTP input a step fills commits once, and one it leaves partial commits nothing', async () => {
    const agent = createAgent();
    const onValueCommit = rs.fn();
    render(
      <OtpInput.Root count={4} onValueCommit={onValueCommit} aria-label='Code'>
        <OtpInput.Control>
          {[0, 1, 2, 3].map(index => (
            <OtpInput.Input key={index} index={index} aria-label={`Code ${index + 1}`} />
          ))}
        </OtpInput.Control>
        <OtpInput.HiddenInput />
      </OtpInput.Root>,
    );
    const ref = agent.snapshot().find(found => found.component === 'pin-input')?.ref ?? '';
    await agent.act({ steps: [{ ref, action: 'setValue', args: ['12'] }] });
    expect(onValueCommit).not.toHaveBeenCalled();
    const outcome = await agent.act({ steps: [{ ref, action: 'setValue', args: ['1234'] }] });
    expect(outcome.ok).toBe(true);
    expect(onValueCommit).toHaveBeenCalledTimes(1);
    expect(onValueCommit.mock.calls[0]?.[1]).toMatchObject({ source: 'agent' });
  });

  // Ours (R299): the commit is part of the step, so one that throws fails it before its
  // `wds:agent-action` and announcement.
  it('a step whose commit throws reports ok false in wds:agent-action', async () => {
    const said = rs.fn();
    setAnnouncer(said);
    const heard: unknown[] = [];
    const listener = (event: Event) => heard.push(ofType(event, CustomEvent).detail);
    document.addEventListener(AGENT_ACTION_EVENT, listener);
    try {
      const agent = createAgent();
      const refuse = () => {
        throw new Error('Seats are locked');
      };
      render(<Seats defaultValue={[10]} onValueCommit={refuse} />);
      const outcome = await agent.act({
        steps: [{ ref: 'Seats', action: 'setValue', args: [40] }],
      });
      expect(outcome.error?.message).toBe('Seats are locked');
      expect(heard).toEqual([expect.objectContaining({ component: 'slider', ok: false })]);
      expect(said).not.toHaveBeenCalled();
    } finally {
      document.removeEventListener(AGENT_ACTION_EVENT, listener);
      setAnnouncer(undefined);
    }
  });
});

describe('the guard', () => {
  it('a guarded act fails once its guard says a newer change superseded it', async () => {
    const { guardedActions } = await import('./guard');
    const agent = createAgent();
    render(<Terms />);
    const guarded = guardedActions.get(agent.act);
    const outcome = await guarded?.(
      [{ ref: 'Accept the terms', action: 'setChecked', args: [true] }],
      () => false,
    );
    expect(outcome?.error?.message).toMatch(/superseded by a newer change/);
    expect(stateOf(agent, 'Accept the terms')?.checked).toBe(false);
  });
});
