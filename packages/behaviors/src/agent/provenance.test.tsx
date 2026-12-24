// Agent provenance end to end (L4-02): each `act` step tells the page's analytics with one
// `wds:agent-action` from the component's element, a click the bridge makes is marked as the
// agent's, agent steps are announced politely, and a popup an agent opens leaves the person's focus
// where it was. Not upstream's: UI SDK has none of these.
import { type ComponentProps, useState } from 'react';

import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { setAnnouncer } from '../behaviors/platform/announce';
import { createController } from '../kernel/controller';
import type { PopoverApi } from '../primitives/popover/popoverPrimitive';
import * as Checkbox from '../react/parts/checkbox/Checkbox';
import * as Dialog from '../react/parts/dialog/Dialog';
import * as Menu from '../react/parts/menu/Menu';
import * as Popover from '../react/parts/popover/Popover';
import * as Slider from '../react/parts/slider/Slider';
import * as Toolbar from '../react/parts/toolbar/Toolbar';
import { useNativeField } from '../react/useNativeField';
import { settle, trustedEvent } from '../testing/input';
import { agentActionDetail } from '../tests/agentResults';
import { ofType } from '../tests/dom';
import {
  AGENT_ACTION_EVENT,
  type Agent,
  type AgentActionDetail,
  createAgent,
  createHistory,
  isAgentEvent,
} from './index';
import { offPage } from './registry';

let cleanups: (() => void)[] = [];
afterEach(() => {
  for (const run of cleanups) run();
  cleanups = [];
  cleanup();
  offPage.clear();
  setAnnouncer(undefined);
});

// Every `wds:agent-action` the document hears, until the test ends.
function agentActions() {
  const heard: {
    target: Element;
    detail: AgentActionDetail;
    bubbles: boolean;
    composed: boolean;
  }[] = [];
  const listener = (event: Event) =>
    heard.push({
      target: ofType(event.target, Element, 'the action target'),
      detail: agentActionDetail(event),
      bubbles: event.bubbles,
      composed: event.composed,
    });
  document.addEventListener(AGENT_ACTION_EVENT, listener);
  cleanups.push(() => document.removeEventListener(AGENT_ACTION_EVENT, listener));
  return heard;
}

function Terms(props: {
  onCheckedChange?: (checked: unknown, details: { source: string; cancel(): void }) => void;
  'data-analytics-id'?: string;
}) {
  return (
    <Checkbox.Root data-testid='terms' {...props}>
      <Checkbox.Control />
      <Checkbox.Label>Accept the terms</Checkbox.Label>
      <Checkbox.Input />
    </Checkbox.Root>
  );
}

function Volume(
  props: Pick<ComponentProps<typeof Slider.Root>, 'onValueChange' | 'onValueCommit'>,
) {
  return (
    <Slider.Root data-testid='volume' defaultValue={[10]} {...props}>
      <Slider.Control>
        <Slider.Thumb index={0} aria-label='Volume' />
      </Slider.Control>
    </Slider.Root>
  );
}

function Password() {
  const ref = useNativeField();
  return <input aria-label='Password' type='password' ref={ref} />;
}

function Pop(props: ComponentProps<typeof Popover.Root>) {
  return (
    <Popover.Root {...props}>
      <Popover.Trigger>Filters</Popover.Trigger>
      <Popover.Positioner>
        <Popover.Content aria-label='Filters'>
          <button type='button' data-testid='inside'>
            Apply
          </button>
        </Popover.Content>
      </Popover.Positioner>
    </Popover.Root>
  );
}

const flush = () => act(() => settle());

const refOf = (agent: Agent, component: string) =>
  agent.snapshot().find(found => found.component === component && !found.offPage)?.ref ?? '';

describe('wds:agent-action', () => {
  it("each step dispatches one wds:agent-action from the component's element", async () => {
    const heard = agentActions();
    const agent = createAgent();
    render(
      <>
        <Terms />
        <Volume />
      </>,
    );
    const outcome = await agent.act({
      steps: [
        { ref: 'Accept the terms', action: 'setChecked', args: [true] },
        { ref: refOf(agent, 'slider'), action: 'setValue', args: [40] },
      ],
    });
    expect(outcome.ok, outcome.error?.message).toBe(true);
    expect(heard).toHaveLength(2);
    const [terms, volume] = heard;
    expect(screen.getByTestId('terms').contains(terms?.target ?? null)).toBe(true);
    expect(screen.getByTestId('volume').contains(volume?.target ?? null)).toBe(true);
    // An api or agent call is `imperative`, as UI SDK's `setChecked` (it replaced the earlier
    // ruling that the checkbox's agent action reports `press`).
    expect(terms?.detail).toEqual({
      source: 'agent',
      component: 'checkbox',
      action: 'setChecked',
      reason: 'imperative',

      ok: true,
      canceled: false,
    });
    expect(volume?.detail).toEqual({
      source: 'agent',
      component: 'slider',
      action: 'setValue',
      reason: 'imperative',
      ok: true,
      canceled: false,
    });
    expect(terms?.bubbles && terms.composed).toBe(true);
  });

  it('the detail never carries args or values', async () => {
    const heard = agentActions();
    const agent = createAgent();
    render(<Terms />);
    await agent.act({ steps: [{ ref: 'Accept the terms', action: 'setChecked', args: [true] }] });
    expect(Object.keys(heard[0]?.detail ?? {}).sort()).toEqual(
      ['action', 'canceled', 'component', 'ok', 'reason', 'source'].sort(),
    );
  });

  it("a person's input dispatches none", async () => {
    const heard = agentActions();
    createAgent();
    render(<Terms />);
    act(() => {
      screen
        .getByLabelText('Accept the terms')
        .dispatchEvent(trustedEvent(new MouseEvent('click', { bubbles: true, detail: 1 })));
    });
    await flush();
    expect(heard).toEqual([]);
  });

  it('an agent press is one agent action and its click is marked', async () => {
    const heard = agentActions();
    const clicks: boolean[] = [];
    const onClick = (event: Event) => clicks.push(isAgentEvent(event));
    document.addEventListener('click', onClick);
    cleanups.push(() => document.removeEventListener('click', onClick));
    const agent = createAgent();
    render(
      <Toolbar.Root aria-label='Format'>
        <Toolbar.Item>Bold</Toolbar.Item>
      </Toolbar.Root>,
    );
    const outcome = await agent.act({
      steps: [{ ref: 'Format', action: 'press', args: ['Bold'] }],
    });
    expect(outcome.ok, outcome.error?.message).toBe(true);
    expect(heard.map(event => event.detail)).toMatchObject([
      { component: 'toolbar', action: 'press', ok: true },
    ]);
    expect(clicks).toEqual([true]);
    await userEvent.click(screen.getByRole('button', { name: 'Bold' }));
    expect(clicks).toEqual([true, false]);
  });

  it('a window capture listener registered before the agent still reads the click as marked', async () => {
    const clicks: boolean[] = [];
    const onClick = (event: Event) => clicks.push(isAgentEvent(event));
    window.addEventListener('click', onClick, true);
    cleanups.push(() => window.removeEventListener('click', onClick, true));
    const agent = createAgent();
    render(
      <Toolbar.Root aria-label='Format'>
        <Toolbar.Item>Bold</Toolbar.Item>
      </Toolbar.Root>,
    );
    await agent.act({ steps: [{ ref: 'Format', action: 'press', args: ['Bold'] }] });
    expect(clicks).toEqual([true]);
  });

  it('a listener that reads the click only after it, like a batched flush, still reads it as marked', async () => {
    const later: Event[] = [];
    const keep = (event: Event) => later.push(event);
    document.addEventListener('click', keep);
    cleanups.push(() => document.removeEventListener('click', keep));
    const agent = createAgent();
    render(
      <Toolbar.Root aria-label='Format'>
        <Toolbar.Item>Bold</Toolbar.Item>
      </Toolbar.Root>,
    );
    await agent.act({ steps: [{ ref: 'Format', action: 'press', args: ['Bold'] }] });
    expect(later.map(isAgentEvent)).toEqual([true]);
  });

  it("open's promise reports the agent", async () => {
    const agent = createAgent();
    const controller = createController<PopoverApi>();
    render(<Pop controller={controller} />);
    let result: ReturnType<PopoverApi['open']> | undefined;
    act(() => {
      result = controller.open();
    });
    await flush();
    const outcome = await agent.act({
      steps: [{ ref: refOf(agent, 'popover'), action: 'setOpen', args: [false] }],
    });
    expect(outcome.ok, outcome.error?.message).toBe(true);
    expect(await result).toEqual({ reason: 'imperative', source: 'agent' });
  });

  it('data-analytics attributes resolve from the event target', async () => {
    const heard = agentActions();
    const agent = createAgent();
    render(<Terms data-analytics-id='terms' />);
    await agent.act({ steps: [{ ref: 'Accept the terms', action: 'setChecked', args: [true] }] });
    expect(heard[0]?.target.closest('[data-analytics-id]')?.getAttribute('data-analytics-id')).toBe(
      'terms',
    );
  });

  it('a press reports from the pressed button, so its own data-analytics-id resolves', async () => {
    const heard = agentActions();
    const agent = createAgent();
    render(
      <Toolbar.Root aria-label='Format' data-analytics-id='FORMAT'>
        <Toolbar.Item data-analytics-id='FORMAT_BOLD'>Bold</Toolbar.Item>
      </Toolbar.Root>,
    );
    await agent.act({ steps: [{ ref: 'Format', action: 'press', args: ['Bold'] }] });
    expect(heard[0]?.target.closest('[data-analytics-id]')?.getAttribute('data-analytics-id')).toBe(
      'FORMAT_BOLD',
    );
  });

  it('a press whose button left the page with it reports from the component, and its marked click names the item', async () => {
    const heard = agentActions();
    const clicked: string[] = [];
    const onClick = (event: Event) => {
      const id = ofType(event.target, Element, 'the click target')
        .closest('[data-analytics-id]')
        ?.getAttribute('data-analytics-id');
      if (isAgentEvent(event) && id) clicked.push(id);
    };
    document.addEventListener('click', onClick);
    cleanups.push(() => document.removeEventListener('click', onClick));
    const agent = createAgent();
    render(
      <Menu.Root>
        <Menu.Trigger data-analytics-id='OPEN_MENU'>Actions</Menu.Trigger>
        <Menu.Positioner>
          <Menu.Content>
            <Menu.Item value='save' data-analytics-id='MENU_ITEM_SAVE'>
              Save
            </Menu.Item>
          </Menu.Content>
        </Menu.Positioner>
      </Menu.Root>,
    );
    await agent.act({ steps: [{ ref: 'Actions', action: 'press', args: ['Save'] }] });
    expect(
      heard.map(event =>
        event.target.closest('[data-analytics-id]')?.getAttribute('data-analytics-id'),
      ),
    ).toEqual(['OPEN_MENU']);
    expect(clicked).toEqual(['MENU_ITEM_SAVE']);
  });

  it('a canceled step reports canceled', async () => {
    const heard = agentActions();
    const agent = createAgent();
    const onCheckedChange = (_checked: unknown, details: { source: string; cancel(): void }) => {
      if (details.source === 'agent') details.cancel();
    };
    render(<Terms onCheckedChange={onCheckedChange} />);
    await agent.act({ steps: [{ ref: 'Accept the terms', action: 'setChecked', args: [true] }] });
    expect(heard[0]?.detail).toMatchObject({ reason: null, ok: false, canceled: true });
  });

  it('a step refused by allow still reports, not ok and not canceled', async () => {
    const heard = agentActions();
    const agent = createAgent({ allow: () => false });
    render(<Terms />);
    const outcome = await agent.act({
      steps: [{ ref: 'Accept the terms', action: 'setChecked', args: [true] }],
    });
    expect(outcome.ok).toBe(false);
    expect(heard.map(event => event.detail)).toEqual([
      {
        source: 'agent',
        component: 'checkbox',
        action: 'setChecked',
        reason: null,
        ok: false,
        canceled: false,
      },
    ]);
  });

  it('a step that names nothing dispatches nothing', async () => {
    const heard = agentActions();
    const agent = createAgent();
    render(<Terms />);
    const outcome = await agent.act({ steps: [{ ref: 'Nowhere', action: 'setChecked' }] });
    expect(outcome.ok).toBe(false);
    expect(heard).toEqual([]);
  });
});

describe('announcements', () => {
  it('agent steps are announced politely', async () => {
    const said = rs.fn();
    setAnnouncer(said);
    const agent = createAgent();
    render(
      <>
        <Terms />
        <Password />
        <Toolbar.Root aria-label='Format'>
          <Toolbar.Item>Bold</Toolbar.Item>
        </Toolbar.Root>
      </>,
    );
    await agent.act({
      steps: [
        { ref: 'Accept the terms', action: 'setChecked', args: [true] },
        { ref: 'Password', action: 'setValue', args: ['swordfish'] },
        { ref: 'Format', action: 'press', args: ['Bold'] },
      ],
    });
    expect(said.mock.calls).toEqual([
      ['Agent set Accept the terms to true', 'polite'],
      ['Agent set Password', 'polite'],
      ['Agent pressed Bold', 'polite'],
    ]);
  });

  it('a step that changes nothing is not announced', async () => {
    const said = rs.fn();
    setAnnouncer(said);
    const agent = createAgent();
    render(<Terms />);
    await agent.act({ steps: [{ ref: 'Accept the terms', action: 'setChecked', args: [false] }] });
    expect(said).not.toHaveBeenCalled();
  });

  it('createAgent({ announce: false }) announces nothing', async () => {
    const said = rs.fn();
    setAnnouncer(said);
    const agent = createAgent({ announce: false });
    render(<Terms />);
    await agent.act({ steps: [{ ref: 'Accept the terms', action: 'setChecked', args: [true] }] });
    expect(said).not.toHaveBeenCalled();
  });
});

// A person's undo of what the agent did, unlike the agent's own (R282).
describe("a person's undo", () => {
  // The agent set Volume to 80; what the page hears after that.
  async function volumeAt80() {
    const onValueChange = rs.fn();
    const onValueCommit = rs.fn();
    const said = rs.fn();
    setAnnouncer(said);
    const agent = createAgent();
    const history = createHistory(agent);
    cleanups.push(history.destroy);
    render(<Volume onValueChange={onValueChange} onValueCommit={onValueCommit} />);
    const ref = refOf(agent, 'slider');
    const outcome = await agent.act({ steps: [{ ref, action: 'setValue', args: [80] }] });
    expect(outcome.ok, outcome.error?.message).toBe(true);
    for (const mock of [onValueChange, onValueCommit, said]) mock.mockClear();
    return { history, onValueChange, onValueCommit, said, heard: agentActions() };
  }

  it('undoing as a person reports programmatic and fires no wds:agent-action', async () => {
    const { history, onValueChange, onValueCommit, said, heard } = await volumeAt80();
    expect(await history.undoSource('agent', { by: 'person' })).toEqual([]);
    const change = [[10], expect.objectContaining({ source: 'programmatic' })];
    expect(onValueChange.mock.calls).toEqual([change]);
    // An app that saves on commit saves the undo too.
    expect(onValueCommit.mock.calls).toEqual([change]);
    expect(heard).toEqual([]);
    expect(said).not.toHaveBeenCalled();
    expect(history.entries()).toMatchObject([{ source: 'agent', reverted: true }]);
  });

  it('seeking as a person reports the same, back and forward', async () => {
    const { history, onValueChange, heard } = await volumeAt80();
    expect(await history.seek(0, { by: 'person' })).toEqual([]);
    expect(await history.seek(1, { by: 'person' })).toEqual([]);
    expect(onValueChange.mock.calls.map(([value, { source }]) => [value, source])).toEqual([
      [[10], 'programmatic'],
      [[80], 'programmatic'],
    ]);
    expect(heard).toEqual([]);
    expect(history.entries()).toHaveLength(1);
  });

  it('the default still reports agent', async () => {
    const { history, onValueChange, onValueCommit, said, heard } = await volumeAt80();
    // After a person's: the source is each call's own.
    await history.seek(0, { by: 'person' });
    await history.seek(1);
    expect(onValueChange.mock.lastCall?.[1]).toMatchObject({ source: 'agent' });
    expect(onValueCommit.mock.lastCall?.[1]).toMatchObject({ source: 'agent' });
    expect(heard).toHaveLength(1);
    expect(said).toHaveBeenCalledTimes(1);
  });
});

describe('focus', () => {
  it("a popup an agent opens leaves the person's focus where it was", async () => {
    const agent = createAgent();
    render(
      <>
        <input aria-label='Search' data-testid='search' />
        <Pop />
      </>,
    );
    const search = screen.getByTestId('search');
    act(() => search.focus());
    const ref = refOf(agent, 'popover');
    expect((await agent.act({ steps: [{ ref, action: 'setOpen', args: [true] }] })).ok).toBe(true);
    await flush();
    expect(screen.getByTestId('inside')).toBeTruthy();
    expect(document.activeElement).toBe(search);
    expect((await agent.act({ steps: [{ ref, action: 'setOpen', args: [false] }] })).ok).toBe(true);
    await flush();
    expect(document.activeElement).toBe(search);
  });

  it('a person who opens the popup still gets focus moved in', async () => {
    render(<Pop />);
    act(() => screen.getByRole('button', { name: 'Filters' }).click());
    await flush();
    expect(document.activeElement).toBe(screen.getByTestId('inside'));
  });

  it("an agent close gives focus back when the person's focus was inside", async () => {
    const agent = createAgent();
    render(<Pop />);
    const trigger = screen.getByRole('button', { name: 'Filters' });
    act(() => trigger.click());
    await flush();
    expect(document.activeElement).toBe(screen.getByTestId('inside'));
    const ref = refOf(agent, 'popover');
    expect((await agent.act({ steps: [{ ref, action: 'setOpen', args: [false] }] })).ok).toBe(true);
    await flush();
    expect(document.activeElement).toBe(trigger);
  });

  it("a menu item an agent presses leaves the person's focus where it was", async () => {
    const agent = createAgent();
    const onSelect = rs.fn();
    render(
      <>
        <input aria-label='Search' data-testid='search' />
        <Menu.Root>
          <Menu.Trigger>Actions</Menu.Trigger>
          <Menu.Positioner>
            <Menu.Content>
              <Menu.Item value='save' data-testid='save' onSelect={onSelect}>
                Save
              </Menu.Item>
            </Menu.Content>
          </Menu.Positioner>
        </Menu.Root>
      </>,
    );
    const search = screen.getByTestId('search');
    act(() => search.focus());
    const outcome = await agent.act({
      steps: [{ ref: 'Actions', action: 'press', args: ['Save'] }],
    });
    expect(outcome.ok, outcome.error?.message).toBe(true);
    await flush();
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(search);
  });

  it('a modal dialog the agent opens still moves focus inside', async () => {
    const agent = createAgent();
    const dialog =
      createController<Required<NonNullable<ComponentProps<typeof Dialog.Root>['controller']>>>();
    render(
      <>
        <input aria-label='Search' data-testid='search' />
        <Dialog.Root controller={dialog}>
          <Dialog.Trigger>Invite</Dialog.Trigger>
          <Dialog.Positioner>
            <Dialog.Content aria-label='Invite'>
              <button type='button' data-testid='invite-close'>
                Done
              </button>
            </Dialog.Content>
          </Dialog.Positioner>
        </Dialog.Root>
      </>,
    );
    act(() => screen.getByTestId('search').focus());
    const outcome = await agent.act({
      steps: [{ ref: refOf(agent, 'dialog'), action: 'setOpen', args: [true] }],
    });
    expect(outcome.ok, outcome.error?.message).toBe(true);
    await flush();
    expect(screen.getByTestId('invite-close').closest('[role=dialog]')).toBeTruthy();
    expect(screen.getByRole('dialog', { name: 'Invite' }).contains(document.activeElement)).toBe(
      true,
    );
  });

  it('an app open after an agent open and close moves focus in', async () => {
    const agent = createAgent();
    let openFromApp: (open: boolean) => void = () => undefined;
    function Controlled() {
      const [open, setOpen] = useState(false);
      // oxlint-disable-next-line react/globals -- the test opens it from outside the tree, as the app would
      openFromApp = setOpen;
      const onOpenChange = (next: boolean) => setOpen(next);
      return <Pop open={open} onOpenChange={onOpenChange} />;
    }
    render(
      <>
        <input aria-label='Search' data-testid='search' />
        <Controlled />
      </>,
    );
    act(() => screen.getByTestId('search').focus());
    const ref = refOf(agent, 'popover');
    expect((await agent.act({ steps: [{ ref, action: 'setOpen', args: [true] }] })).ok).toBe(true);
    await flush();
    expect(document.activeElement).toBe(screen.getByTestId('search'));
    expect((await agent.act({ steps: [{ ref, action: 'setOpen', args: [false] }] })).ok).toBe(true);
    await flush();
    act(() => openFromApp(true));
    await flush();
    expect(document.activeElement).toBe(screen.getByTestId('inside'));
  });

  it('an app open after an ignored agent open, once the owner rendered again, moves focus in', async () => {
    const agent = createAgent();
    let openFromApp: (open: boolean) => void = () => undefined;
    let renderAgain: () => void = () => undefined;
    function Ignoring() {
      const [open, setOpen] = useState(false);
      const [renders, setRenders] = useState(0);
      // oxlint-disable-next-line react/globals -- the test opens it from outside the tree, as the app would
      openFromApp = setOpen;
      // oxlint-disable-next-line react/globals -- the test renders the owner again from outside the tree
      renderAgain = () => setRenders(renders + 1);
      // The owner ignores every request: only the app opens it.
      const onOpenChange = () => undefined;
      return <Pop open={open} onOpenChange={onOpenChange} data-renders={renders} />;
    }
    render(
      <>
        <input aria-label='Search' data-testid='search' />
        <Ignoring />
      </>,
    );
    act(() => screen.getByTestId('search').focus());
    await agent.act({ steps: [{ ref: refOf(agent, 'popover'), action: 'setOpen', args: [true] }] });
    await flush();
    expect(screen.queryByTestId('inside')).toBeNull();
    // Its next options leave `open` false: the agent's ask is forgotten.
    act(() => renderAgain());
    act(() => openFromApp(true));
    await flush();
    expect(document.activeElement).toBe(screen.getByTestId('inside'));
  });
});
