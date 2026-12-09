// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// The agent bridge on popups and single controls: a command run by its label, a file removed by
// its name, a popup whose triggers are disabled kept closed, a toast's buttons, a closed tooltip
// on a listed trigger left out, a dialog named by its content, a single tab, a checkbox's default
// value, a field's errors and a popup the rows share. Ours: React parts stand in for `bind`; our
// command has no data `items` or `onAction`, so its items are what the page renders and an item's
// own `onClick` is its action; a file goes by its name only (no `fileKey`); a test-local primitive
// with keyed triggers stands in for upstream's dialog controller.
import { type ReactNode, useState } from 'react';
import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { definePrimitive, slotProps } from '../kernel/definePrimitive';
import { createToastStore, type ToastStore } from '../primitives/toast/toaster';
import { createParts } from '../react/createParts';
import * as Checkbox from '../react/parts/checkbox/Checkbox';
import * as Command from '../react/parts/command/Command';
import * as Dialog from '../react/parts/dialog/Dialog';
import * as Field from '../react/parts/field/Field';
import * as FileInput from '../react/parts/fileInput/FileInput';
import * as Menu from '../react/parts/menu/Menu';
import * as Popover from '../react/parts/popover/Popover';
import * as Slider from '../react/parts/slider/Slider';
import * as Switch from '../react/parts/switch/Switch';
import * as Tabs from '../react/parts/tabs/Tabs';
import { ToastClose, ToastRegion, ToastRoot, ToastTitle } from '../react/parts/toast/ToastRegion';
import * as Tooltip from '../react/parts/tooltip/Tooltip';
import { createAgent } from './index';
import { offPage } from './registry';

afterEach(() => {
  // Ours: the registry is realm-global, so one test's off-page components would reach the next.
  cleanup();
  offPage.clear();
});

const settle = () => act(async () => undefined);
const listed = (agent: ReturnType<typeof createAgent>) =>
  agent.snapshot().filter(component => !component.offPage);

type Row = { value: string; label: string; disabled?: boolean; confirm?: string };

// Ours: the items the page renders are the commands; an item's `onClick` is its action.
function Commands({
  rows,
  onAction,
  query,
  onQueryChange,
}: {
  rows: Row[];
  onAction: (value: string) => void;
  query?: string;
  onQueryChange?: (query: string) => void;
}) {
  const shown = rows.filter(row => fold(row.label).includes(fold(query ?? '')));
  return (
    <Command.Root query={query} onQueryChange={onQueryChange}>
      <Command.Input aria-label='Search commands' />
      <Command.List>
        {shown.map(row => (
          <Command.Item
            key={row.value}
            value={row.value}
            disabled={row.disabled}
            data-agent-confirm={row.confirm}
            onClick={() => onAction(row.value)}
          >
            {row.label}
          </Command.Item>
        ))}
      </Command.List>
    </Command.Root>
  );
}
const fold = (text: string) => text.toLowerCase();

function Searched({ onAction, rows }: { onAction: (value: string) => void; rows: Row[] }) {
  const [query, setQuery] = useState('cal');
  return <Commands rows={rows} onAction={onAction} query={query} onQueryChange={setQuery} />;
}

const accountRows: Row[] = [
  { value: 'calendar', label: 'Calendar' },
  { value: 'delete', label: 'Delete account', confirm: 'Deletes your account' },
];

describe('agent command run', () => {
  it('an agent runs a command by its label', async () => {
    const onAction = rs.fn();
    render(
      <Commands
        onAction={onAction}
        rows={[
          { value: 'calendar', label: 'Calendar' },
          { value: 'profile', label: 'Profile' },
          { value: 'billing', label: 'Billing', disabled: true },
        ]}
      />,
    );
    await settle();
    const agent = createAgent();
    const [entry = { ref: '', actions: [] as string[] }] = listed(agent);
    expect(entry.actions).toContain('run');
    const outcome = await agent.act({
      steps: [{ ref: entry.ref, action: 'run', args: ['Profile'] }],
    });
    expect(outcome.ok, outcome.error?.message).toBe(true);
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(onAction.mock.calls[0]?.[0]).toBe('profile');
    await expect(
      agent.act({ steps: [{ ref: entry.ref, action: 'run', args: ['Billing'] }] }),
    ).resolves.toMatchObject({ ok: false });
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it("a run names one command, so a list can't reach a marked one", async () => {
    const onAction = rs.fn();
    render(
      <Commands
        onAction={onAction}
        rows={[
          { value: 'calendar', label: 'Calendar' },
          { value: 'delete', label: 'Delete', confirm: 'Deletes the workspace.' },
        ]}
      />,
    );
    await settle();
    const allow = rs.fn(() => true);
    const agent = createAgent({ allow });
    const [entry = { ref: '' }] = listed(agent);
    for (const arg of [['delete'], [['delete']], ['calendar'], { value: 'delete' }]) {
      await expect(
        agent.act({ steps: [{ ref: entry.ref, action: 'run', args: [arg] }] }),
      ).resolves.toMatchObject({ ok: false });
    }
    expect(onAction).not.toHaveBeenCalled();
    expect(allow).not.toHaveBeenCalled();
  });

  it("an agent can't run a marked command the query hides, so its mark is read", async () => {
    const onAction = rs.fn();
    render(<Searched rows={accountRows} onAction={onAction} />);
    await settle();
    const agent = createAgent();
    const run = () =>
      agent.act({ steps: [{ ref: 'Search commands', action: 'run', args: ['Delete account'] }] });
    expect((await run()).error?.message).toBe(
      `"Delete account" isn't shown in Search commands (${listed(agent)[0]?.ref}) now. Set the query or page that shows it, then run it.`,
    );
    await agent.act({ steps: [{ ref: 'Search commands', action: 'setQuery', args: [''] }] });
    await settle();
    expect((await run()).error?.message).toBe(
      'Needs a person: "Deletes your account". Ask them to make this change themselves.',
    );
    expect(onAction).not.toHaveBeenCalled();
  });

  // Ours: the first item is highlighted (autoHighlight), where upstream passes `defaultValue`.
  it("an agent's run with no command reads the highlighted command's mark", async () => {
    const onAction = rs.fn();
    render(<Commands rows={[...accountRows].reverse()} onAction={onAction} />);
    await settle();
    const agent = createAgent();
    for (const args of [[], [null]]) {
      const result = await agent.act({ steps: [{ ref: 'Search commands', action: 'run', args }] });
      expect(result.error?.message).toBe(
        'Needs a person: "Deletes your account". Ask them to make this change themselves.',
      );
    }
    expect(onAction).not.toHaveBeenCalled();
  });

  it("an agent's run with no command runs the one approved, though the highlight moves", async () => {
    const onAction = rs.fn();
    render(<Commands rows={accountRows} onAction={onAction} />);
    await settle();
    const input = screen.getByRole('combobox');
    const agent = createAgent({
      allow: async step => {
        await act(async () => {
          fireEvent.keyDown(input, { key: 'ArrowDown' });
        });
        return !step.confirm;
      },
    });
    const result = await agent.act({
      steps: [{ ref: 'Search commands', action: 'run', args: [] }],
    });
    expect(result.ok, result.error?.message).toBe(true);
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(onAction.mock.calls[0]?.[0]).toBe('calendar');
  });

  it("a component's own run action gets its arguments as written", async () => {
    const ran: string[] = [];
    const shell = definePrimitive({
      name: 'shell',
      state: () => ({}),
      api: () => ({
        run: (command: string, flag?: { verbose: boolean }) => {
          ran.push(flag?.verbose ? `${command} -v` : command);
        },
      }),
      agent: {
        actions: {
          run: (api, command: string, flag?: { verbose: boolean }) => api.run(command, flag),
        },
      },
      slots: { root: { role: 'group' } },
    });
    const Shell = createParts(shell, { root: 'div' });
    render(<Shell.Root aria-label='Shell' />);
    await settle();
    const agent = createAgent();
    const result = await agent.act({
      steps: [
        { ref: 'Shell', action: 'run', args: ['ls'] },
        { ref: 'Shell', action: 'run', args: ['pwd', { verbose: true }] },
      ],
    });
    expect(result.ok, result.error?.message).toBe(true);
    expect(ran).toEqual(['ls', 'pwd -v']);
  });
});

describe('agent file input', () => {
  const a = new File(['a'], 'a.pdf');
  const b = new File(['b'], 'b.pdf');
  const attachments = (onValueChange: (files: File[]) => void) =>
    render(
      <FileInput.Root
        defaultValue={[a, b]}
        maxFiles={2}
        aria-label='Attachments'
        onValueChange={onValueChange}
      >
        <FileInput.Trigger>Browse Files</FileInput.Trigger>
        <FileInput.HiddenInput />
      </FileInput.Root>,
    );

  // Ours: by its name only, since a step names no `fileKey`.
  it('an agent removes one file by its name', async () => {
    const onValueChange = rs.fn();
    attachments(onValueChange);
    await settle();
    const agent = createAgent();
    const [entry = { ref: '', actions: [] as string[] }] = listed(agent);
    expect(entry.actions).toContain('remove');
    await expect(
      agent.act({ steps: [{ ref: entry.ref, action: 'remove', args: ['a.pdf'] }] }),
    ).resolves.toMatchObject({ ok: true });
    expect(onValueChange.mock.calls.at(-1)?.[0]).toEqual([b]);
    await agent.act({ steps: [{ ref: entry.ref, action: 'remove', args: ['b.pdf'] }] });
    expect(onValueChange.mock.calls.at(-1)?.[0]).toEqual([]);
  });

  it('naming no file fails the step and lists the files', async () => {
    const onValueChange = rs.fn();
    attachments(onValueChange);
    await settle();
    const agent = createAgent();
    const [entry = { ref: '' }] = listed(agent);
    const result = await agent.act({
      steps: [{ ref: entry.ref, action: 'remove', args: ['c.pdf'] }],
    });
    expect(result).toMatchObject({ ok: false });
    expect(JSON.stringify(result)).toContain('a.pdf, b.pdf');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  // Ours: upstream's web case (90a50f2d), on our FileInput inside a secret region.
  it("a secret file input's files can't be found or listed by name", async () => {
    const onValueChange = rs.fn();
    render(
      <div data-agent-secret=''>
        <FileInput.Root
          defaultValue={[a, b]}
          maxFiles={2}
          aria-label='Attachments'
          onValueChange={onValueChange}
        >
          <FileInput.Trigger>Browse Files</FileInput.Trigger>
          <FileInput.HiddenInput />
        </FileInput.Root>
      </div>,
    );
    await settle();
    const agent = createAgent();
    const [entry = { ref: '' }] = listed(agent);
    const result = await agent.act({
      steps: [{ ref: entry.ref, action: 'remove', args: ['a.pdf'] }],
    });
    expect(result).toMatchObject({ ok: false });
    expect(result.error?.message).toMatch(/Its files: \[redacted\], \[redacted\]\.$/);
    expect(JSON.stringify(result)).not.toContain('b.pdf');
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe('agent open disabled trigger', () => {
  const opened: boolean[] = [];
  const onOpenChange = (open: boolean) => opened.push(open);
  const step = async (ref: string, action: string, args: unknown[] = []) =>
    (await createAgent().act({ steps: [{ ref, action, args }] })).ok;

  // Ours: our popups open by `setOpen` only, and no drawer, alert dialog or collapsible has a
  // primitive of its own (a dialog's and an accordion's stand for them). The context-area, combobox
  // and popover-beside-a-disabled-trigger cases are skipped: our context trigger takes no
  // `disabled`, we have no combobox, and an overlay keeps one element per keyless `trigger`.
  it.each([
    [
      'a Popover',
      <Popover.Root key='popover' onOpenChange={onOpenChange}>
        <Popover.Trigger disabled>Settings</Popover.Trigger>
      </Popover.Root>,
    ],
    [
      'a Dialog',
      <Dialog.Root key='dialog' onOpenChange={onOpenChange}>
        <Dialog.Trigger disabled>Settings</Dialog.Trigger>
      </Dialog.Root>,
    ],
    [
      'a Menu',
      <Menu.Root key='menu' onOpenChange={onOpenChange}>
        <Menu.Trigger disabled>Settings</Menu.Trigger>
      </Menu.Root>,
    ],
  ] as [string, ReactNode][])(
    '%s stays closed while its only trigger is disabled',
    async (_, view) => {
      opened.length = 0;
      render(view);
      await settle();
      expect(await step('Settings', 'setOpen', [true])).toBe(false);
      expect(opened).toEqual([]);
    },
  );

  // Ours: a submenu opens from its parent's `trigger-item`.
  it('a submenu stays closed while its trigger is disabled', async () => {
    opened.length = 0;
    render(
      <Menu.Root>
        <Menu.Trigger>File</Menu.Trigger>
        <Menu.Positioner>
          <Menu.Content>
            <Menu.Root onOpenChange={onOpenChange}>
              <Menu.TriggerItem disabled>More</Menu.TriggerItem>
              <Menu.Positioner>
                <Menu.Content>
                  <Menu.Item value='delete'>Delete</Menu.Item>
                </Menu.Content>
              </Menu.Positioner>
            </Menu.Root>
          </Menu.Content>
        </Menu.Positioner>
      </Menu.Root>,
    );
    await settle();
    expect(await step('File', 'setOpen', [true])).toBe(true);
    await settle();
    expect(await step('More', 'setOpen', [true])).toBe(false);
    expect(opened).toEqual([]);
  });

  // Ours: a hover card has no `disabled`, so only the tooltip's case is ported.
  it('a disabled Tooltip stays closed', async () => {
    opened.length = 0;
    render(
      <Tooltip.Root disabled onOpenChange={onOpenChange}>
        <Tooltip.Trigger aria-label='Save'>S</Tooltip.Trigger>
        <Tooltip.Positioner>
          <Tooltip.Content>Save</Tooltip.Content>
        </Tooltip.Positioner>
      </Tooltip.Root>,
    );
    await settle();
    expect(await step('Save', 'setOpen', [true])).toBe(false);
    expect(opened).toEqual([]);
  });
});

describe('agent toast', () => {
  type Content = { title: string; onUndo: () => void };
  function Toasts({ store }: { store: ToastStore<Content> }) {
    const [toasts, setToasts] = useState(store.toasts());
    useState(() => store.subscribe(() => setToasts(store.toasts())));
    return (
      <ToastRegion store={store as ToastStore}>
        {toasts.map(toast => (
          <ToastRoot key={toast.id} value={toast.id}>
            <ToastTitle>{toast.content.title}</ToastTitle>
            <button type='button' onClick={toast.content.onUndo}>
              Undo
            </button>
            <ToastClose>Dismiss</ToastClose>
          </ToastRoot>
        ))}
      </ToastRegion>
    );
  }

  // Ours: a toast's action is a button inside it (the lab Toast's `actions`), and our toast has
  // no action slot, so upstream's link action has no counterpart; one toast takes both presses,
  // since a dismissed one stays in the store until its exit ends.
  it("a toast's action and close are pressed by their text", async () => {
    const store = createToastStore<Content>();
    const undone: string[] = [];
    render(<Toasts store={store} />);
    const agent = createAgent();
    act(() => {
      store.create({
        id: 'deleted',
        duration: Infinity,
        content: { title: 'Deleted', onUndo: () => undone.push('Deleted') },
      });
    });
    await settle();
    expect(agent.snapshot().find(found => found.component === 'toast')).toMatchObject({
      buttons: ['Undo', 'Dismiss'],
      // The region's `pause` (c0159a7b) and the toast's `press`, as upstream's.
      actions: ['pause', 'press'],
    });
    const press = (text: string) =>
      agent.act({ steps: [{ ref: 'toast', action: 'press', args: [text] }] });
    const undo = await press('Undo');
    expect(undo.ok, undo.error?.message).toBe(true);
    expect(undone).toEqual(['Deleted']);
    const dismiss = await press('Dismiss');
    expect(dismiss.ok, dismiss.error?.message).toBe(true);
    expect(undone).toEqual(['Deleted']);
    expect(store.toasts().map(toast => toast.state)).toEqual(['closed']);
  });

  it('a toast region is listed only while it holds a toast', async () => {
    const store = createToastStore<Content>();
    render(<Toasts store={store} />);
    await settle();
    const agent = createAgent();
    const kinds = () => listed(agent).map(component => component.component);
    expect(kinds()).not.toContain('toast');
    act(() => {
      store.create({
        id: 'saved',
        duration: Infinity,
        content: { title: 'Saved', onUndo: rs.fn() },
      });
    });
    await settle();
    expect(kinds()).toContain('toast');
  });
});

const button = definePrimitive({
  name: 'button',
  state: () => ({}),
  api: () => ({}),
  slots: { root: {} },
});
const Button = createParts(button, { root: 'button' });

describe('agent labels and readings', () => {
  it('the snapshot leaves out a closed tooltip whose trigger is a listed Button', async () => {
    render(
      <>
        <Tooltip.Root>
          <Tooltip.Trigger asChild>
            <Button.Root aria-label='Account' />
          </Tooltip.Trigger>
        </Tooltip.Root>
        <Tooltip.Root>
          <Tooltip.Trigger aria-label='Help' />
        </Tooltip.Root>
      </>,
    );
    await settle();
    const agent = createAgent();
    expect(listed(agent).map(({ component, label }) => [component, label])).toEqual([
      ['button', 'Account'],
      ['tooltip', 'Help'],
    ]);
  });

  it("a dialog without a title is named by its content's label, not by a button inside it", async () => {
    render(
      <Dialog.Root defaultOpen>
        <Dialog.Positioner>
          <Dialog.Content aria-label='Review booking' data-testid='content'>
            <Dialog.Close aria-label='Close' />
          </Dialog.Content>
        </Dialog.Positioner>
      </Dialog.Root>,
    );
    await settle();
    const agent = createAgent();
    const label = () => agent.snapshot().find(component => component.component === 'dialog')?.label;
    expect(label()).toBe('Review booking');
    screen.getByTestId('content').removeAttribute('aria-label');
    expect(label()).toBeUndefined();
  });

  it("a single tab doesn't name its tabs over the list's label", async () => {
    render(
      <Tabs.Root>
        <Tabs.List aria-label='Open files'>
          <Tabs.Trigger value='index'>index.ts</Tabs.Trigger>
        </Tabs.List>
      </Tabs.Root>,
    );
    await settle();
    const agent = createAgent();
    expect(listed(agent).find(component => component.component === 'tabs')?.label).toBe(
      'Open files',
    );
  });

  it("a slider is named by its field's label, through its one thumb", async () => {
    render(
      <Field.Root>
        <Field.Label>Volume</Field.Label>
        <Slider.Root defaultValue={[50]}>
          <Slider.Control>
            <Slider.Track>
              <Slider.Range />
            </Slider.Track>
            <Slider.Thumb index={0} />
          </Slider.Control>
        </Slider.Root>
      </Field.Root>,
    );
    await settle();
    expect(createAgent().snapshot()).toContainEqual(
      expect.objectContaining({ component: 'slider', label: 'Volume' }),
    );
  });

  it('a switch or checkbox lists no value when it submits the default', async () => {
    render(
      <>
        <Switch.Root defaultChecked>
          <Switch.Control />
          <Switch.Label>Banner</Switch.Label>
          <Switch.Input />
        </Switch.Root>
        <Checkbox.Root>
          <Checkbox.Control />
          <Checkbox.Label>Terms</Checkbox.Label>
          <Checkbox.Input />
        </Checkbox.Root>
      </>,
    );
    await settle();
    const [banner, terms] = listed(createAgent());
    expect(banner).toMatchObject({ label: 'Banner', checked: true });
    expect(terms).toMatchObject({ label: 'Terms', checked: false });
    expect(banner).not.toHaveProperty('value');
    expect(terms).not.toHaveProperty('value');
  });

  it('a checkbox the page gives a value keeps it', async () => {
    render(
      <Checkbox.Root value='beta'>
        <Checkbox.Control />
        <Checkbox.Label>Beta</Checkbox.Label>
        <Checkbox.Input />
      </Checkbox.Root>,
    );
    await settle();
    expect(listed(createAgent())[0]).toMatchObject({ checked: false, value: 'beta' });
  });

  // Ours: a field's error reaches the agent as its text in `text` (no id list to read).
  it("a field's errors reach the agent as their text", async () => {
    render(
      <Field.Root invalid>
        <Field.Label>Email</Field.Label>
        <input />
        <Field.ErrorText>This email is already taken.</Field.ErrorText>
      </Field.Root>,
    );
    await settle();
    const entry = listed(createAgent()).find(component => component.component === 'field');
    expect(entry?.text).toEqual(['This email is already taken.']);
    expect(JSON.stringify(entry)).not.toMatch(/-error/);
  });
});

// Ours: no primitive of ours shares one popup between keyed triggers, so a test-local one with
// a keyed `trigger` (`data-open` on the one that opened it) stands in for the dialog controller.
const shared = definePrimitive({
  name: 'dialog',
  state: (): { open: boolean; opener: string | null } => ({ open: false, opener: null }),
  api: ctx => ({
    setOpen: (open: boolean, opener: string | null = null) =>
      ctx.store.set({ open, opener: open ? opener : null }),
  }),
  agent: { actions: { setOpen: (api, open: boolean) => api.setOpen(open) } },
  slots: {
    root: {},
    trigger: {
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => ({
        type: 'button',
        'data-open': state.open && state.opener === view.key ? '' : undefined,
      }),
      on: { click: (_event, ctx) => ctx.api.setOpen(true, ctx.key ?? null) },
    },
    content: { attrs: state => ({ hidden: !state.open }) },
    title: {},
    close: {
      attrs: () => ({ type: 'button' }),
      on: { click: (_event, ctx) => ctx.api.setOpen(false) },
    },
  },
});
const Shared = createParts(shared, {
  root: null,
  trigger: 'button',
  content: 'div',
  title: 'h2',
  close: 'button',
});

describe('agent shared dialog row', () => {
  const files = ['Report.pdf', 'Assets.zip', 'Roadmap.xlsx'];
  it('a dialog the rows share is on the row it opened from, and on none while closed', async () => {
    render(
      <Shared.Root>
        <ul>
          {files.map(file => (
            <li key={file}>
              {file}
              <Shared.Trigger value={file} aria-label={`Delete ${file}`}>
                Delete
              </Shared.Trigger>
            </li>
          ))}
        </ul>
        <Shared.Content>
          <Shared.Title>Delete?</Shared.Title>
          <Shared.Close>Cancel</Shared.Close>
        </Shared.Content>
      </Shared.Root>,
    );
    await settle();
    const agent = createAgent();
    const dialog = () => agent.snapshot().find(component => component.component === 'dialog');
    expect(dialog()?.row).toBeUndefined();
    act(() => screen.getByRole('button', { name: 'Delete Assets.zip' }).click());
    await settle();
    expect(dialog()).toMatchObject({ open: true, row: 'Assets.zip' });
    const outcome = await agent.act({
      steps: [{ ref: 'Report.pdf', action: 'press', args: ['Cancel'] }],
    });
    expect(outcome.ok).toBe(false);
  });
});
