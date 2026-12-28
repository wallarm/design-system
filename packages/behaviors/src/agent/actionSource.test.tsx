// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// An action hears how it was pressed, so the changes it makes after an
// `await`, once the press is over, can still report it: an agent's press stays
// the agent's for `observe` and `undoSource`. Ours: we have no button
// primitive, so a menu item's `onSelect(details)` stands in for a button's action.
import type { ComponentProps } from 'react';

import { afterEach, expect, it } from '@rstest/core';
import { act, cleanup, render, screen } from '@testing-library/react';

import { createController } from '../kernel/controller';
import type { ChangeSource } from '../kernel/types';
import * as Button from '../react/parts/button/Button';
import * as Checkbox from '../react/parts/checkbox/Checkbox';
import * as Menu from '../react/parts/menu/Menu';
import { trustedEvent } from '../testing/input';
import { createAgent, createHistory, type ObservedChange, observe, withSource } from './index';
import { offPage } from './registry';

let cleanups: (() => void)[] = [];
afterEach(() => {
  for (const run of cleanups) run();
  cleanups = [];
  cleanup();
  offPage.clear();
});

type CheckboxApi = Required<NonNullable<ComponentProps<typeof Checkbox.Root>['controller']>>;

function Actions({ onSelect }: { onSelect: (details: { source: ChangeSource }) => void }) {
  return (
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
  );
}

function Box({
  label,
  controller,
  onCheckedChange,
}: {
  label: string;
  controller?: CheckboxApi;
  onCheckedChange?: () => void;
}) {
  return (
    <Checkbox.Root controller={controller} data-testid={label} onCheckedChange={onCheckedChange}>
      <Checkbox.Control />
      <Checkbox.Label>{label}</Checkbox.Label>
      <Checkbox.Input />
    </Checkbox.Root>
  );
}

const checkedOf = (agent: ReturnType<typeof createAgent>, label: string) =>
  agent.snapshot().find(component => component.label === label && !component.offPage)?.checked;

it('a press hands its action how the button was pressed', async () => {
  const agent = createAgent();
  const sources: string[] = [];
  const onSelect = ({ source }: { source: ChangeSource }) => {
    sources.push(source);
  };
  render(<Actions onSelect={onSelect} />);
  await act(async () => {
    screen.getByRole('button', { name: 'Actions' }).click();
  });
  act(() => {
    screen
      .getByTestId('save')
      .dispatchEvent(trustedEvent(new MouseEvent('click', { bubbles: true, detail: 1 })));
  });
  expect(
    await agent.act({ steps: [{ ref: 'Actions', action: 'press', args: ['Save'] }] }),
  ).toMatchObject({
    ok: true,
  });
  expect(sources).toEqual(['mouse', 'agent']);
});

it('a change made after an await under withSource keeps the agent, and undoSource reverts only it', async () => {
  const changes: ObservedChange[] = [];
  cleanups.push(observe(change => changes.push(change)));
  const agent = createAgent();
  const history = createHistory(agent);
  cleanups.push(history.destroy);
  const status = createController<CheckboxApi>();
  let saved: Promise<void> | undefined;
  const onSelect = (details: { source: ChangeSource }) => {
    saved = (async () => {
      await Promise.resolve();
      withSource(details.source, () => status.setChecked(true));
    })();
  };
  render(
    <>
      <Actions onSelect={onSelect} />
      <Box label='Saved' controller={status} />
      <Box label='Weekly digest' />
    </>,
  );

  expect(
    await agent.act({ steps: [{ ref: 'Actions', action: 'press', args: ['Save'] }] }),
  ).toMatchObject({
    ok: true,
  });
  await act(() => saved);
  // A person checks another checkbox once the action is done.
  act(() => {
    screen
      .getByLabelText('Weekly digest')
      .dispatchEvent(trustedEvent(new MouseEvent('click', { bubbles: true, detail: 1 })));
  });

  expect(
    changes
      .filter(change => change.key === 'checked')
      .map(({ label, value, source }) => ({ label, value, source })),
  ).toEqual([
    { label: 'Saved', value: true, source: 'agent' },
    { label: 'Weekly digest', value: true, source: 'mouse' },
  ]);
  await act(() => history.undoSource('agent'));
  expect(checkedOf(agent, 'Saved')).toBe(false);
  expect(checkedOf(agent, 'Weekly digest')).toBe(true);
});

const checkedChanges = (changes: ObservedChange[]) =>
  changes
    .filter(change => change.key === 'checked')
    .map(({ label, source }) => ({ label, source }));

it('a change the action makes after an await reports the keyboard that pressed', async () => {
  const changes: ObservedChange[] = [];
  cleanups.push(observe(change => changes.push(change)));
  const status = createController<CheckboxApi>();
  let finish = () => {};
  let saved: Promise<unknown> | undefined;
  const onClick = (_event: unknown, { source }: { source: ChangeSource }) => {
    saved = new Promise<void>(resolve => {
      finish = resolve;
    }).then(() => withSource(source, () => status.setChecked(true)));
    return saved;
  };
  render(
    <>
      <Button.Root onClick={onClick}>Save</Button.Root>
      <Box label='Status' controller={status} />
    </>,
  );
  const save = screen.getByRole('button', { name: 'Save' });
  act(() => {
    save.focus();
    save.dispatchEvent(
      trustedEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })),
    );
    save.dispatchEvent(trustedEvent(new MouseEvent('click', { bubbles: true, detail: 0 })));
  });
  finish();
  await act(() => saved);
  expect(checkedChanges(changes)).toEqual([{ label: 'Status', source: 'keyboard' }]);
  // Outside `withSource`, the same call is the code's.
  act(() => status.setChecked(false));
  expect(changes.at(-1)?.source).toBe('programmatic');
});

it("a controller call from a person's change callback stays the code's", () => {
  const changes: ObservedChange[] = [];
  cleanups.push(observe(change => changes.push(change)));
  const status = createController<CheckboxApi>();
  const onCheckedChange = () => status.setChecked(true);
  render(
    <>
      <Box label='Status' controller={status} />
      <Box label='Box' onCheckedChange={onCheckedChange} />
    </>,
  );
  act(() => {
    screen
      .getByLabelText('Box')
      .dispatchEvent(trustedEvent(new MouseEvent('click', { bubbles: true, detail: 1 })));
  });
  expect(checkedChanges(changes)).toEqual([
    { label: 'Status', source: 'programmatic' },
    { label: 'Box', source: 'mouse' },
  ]);
});

it("a controller call from a change callback inside `withSource` stays the code's", () => {
  const changes: ObservedChange[] = [];
  cleanups.push(observe(change => changes.push(change)));
  const status = createController<CheckboxApi>();
  const box = createController<CheckboxApi>();
  const onCheckedChange = () => status.setChecked(true);
  render(
    <>
      <Box label='Status' controller={status} />
      <Box label='Box' controller={box} onCheckedChange={onCheckedChange} />
    </>,
  );
  act(() => withSource('keyboard', () => box.setChecked(true)));
  expect(checkedChanges(changes)).toEqual([
    { label: 'Status', source: 'programmatic' },
    { label: 'Box', source: 'keyboard' },
  ]);
});
