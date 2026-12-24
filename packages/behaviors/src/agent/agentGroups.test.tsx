// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// The agent bridge on groups and lists: a toggle group's and a checkbox group's disabled and
// secret items, a checkbox group's checkboxes as its items, a tree's labels in its other sets, an
// expand with nowhere to go, items a person can't reach, and a name kept while hidden. Ours:
// React parts stand in for `bind`, state is read back from the page or the parts' callbacks, and
// upstream's single `toggle` parts are our ToggleGroup's items (each toggle there is its own
// instance; ours are the group's `item` parts). Upstream's toggle-own-callback case runs on our
// checkbox group, whose items keep their own `onCheckedChange` (our toggle items have none).

import { type ReactNode, useState } from 'react';

import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, cleanup, render } from '@testing-library/react';
import { flushSync } from 'react-dom';

import type { CheckedState } from '../behaviors/selection/checked';
import type { ChangeDetails } from '../kernel/types';
import * as Accordion from '../react/parts/accordion/Accordion';
import * as Checkbox from '../react/parts/checkbox/Checkbox';
import * as Listbox from '../react/parts/listbox/Listbox';
import * as Select from '../react/parts/select/Select';
import * as Slider from '../react/parts/slider/Slider';
import * as Switch from '../react/parts/switch/Switch';
import * as Tabs from '../react/parts/tabs/Tabs';
import * as ToggleGroup from '../react/parts/toggleGroup/ToggleGroup';
import * as Tree from '../react/parts/tree/Tree';
import { createAgent } from './index';
import { offPage } from './registry';

afterEach(() => {
  // Ours: the registry is realm-global, so one test's off-page components would reach the next.
  cleanup();
  offPage.clear();
});

const settle = () => act(async () => undefined);

const pressed = () =>
  [...document.querySelectorAll('[aria-pressed="true"]')].map(button => button.textContent);
// Ours: a checkbox is its input inside its label; the label's text names it.
const checked = () =>
  [...document.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')]
    .filter(input => input.checked)
    .map(input => input.closest('label')?.textContent);

type OnChecked = (
  checked: CheckedState,
  details: ChangeDetails<'press' | 'reset' | 'restore' | 'imperative'>,
) => void;

// A checkbox of a group, by its value, named by its text; `aria-*` name its input.
function Box({
  value,
  text,
  disabled,
  onCheckedChange,
  children,
  ...rest
}: {
  value: string;
  text?: string;
  disabled?: boolean;
  onCheckedChange?: OnChecked;
  children?: ReactNode;
  'aria-label'?: string;
  'aria-labelledby'?: string;
}) {
  return (
    <Checkbox.Root value={value} disabled={disabled} onCheckedChange={onCheckedChange}>
      <Checkbox.Control />
      {(children ?? text) !== undefined && <Checkbox.Label>{children ?? text}</Checkbox.Label>}
      <Checkbox.Input data-testid={`box-${value}`} {...rest} />
    </Checkbox.Root>
  );
}

async function act1(
  ref: string,
  action: string,
  args: unknown[],
  allow?: () => boolean,
): Promise<{ ok: boolean; message: string }> {
  let result: { ok: boolean; error?: { message: string } } | undefined;
  await act(async () => {
    result = await createAgent({ allow }).act({ steps: [{ ref, action, args }] });
  });
  return { ok: result?.ok ?? false, message: result?.error?.message ?? '' };
}

describe('agent toggle group disabled', () => {
  async function run(held: string[], action: string, value: unknown) {
    render(
      <ToggleGroup.Root multiple aria-label='Formats' defaultValue={held}>
        <ToggleGroup.Item value='bold' disabled>
          Bold
        </ToggleGroup.Item>
        <ToggleGroup.Item value='italic'>Italic</ToggleGroup.Item>
      </ToggleGroup.Root>,
    );
    const { ok } = await act1('Formats', action, [value]);
    return { ok, pressed: pressed() };
  }

  it.each([
    ['setValue', []],
    ['setValue', ['italic']],
  ])("an agent's %s(%j) keeps a disabled toggle pressed", async (action, value) => {
    expect(await run(['bold'], action, value)).toEqual({ ok: false, pressed: ['Bold'] });
  });

  it("an agent's setValue still releases an enabled toggle beside a disabled one", async () => {
    expect(await run(['bold', 'italic'], 'setValue', ['bold'])).toEqual({
      ok: true,
      pressed: ['Bold'],
    });
  });

  it("an agent's setValue keeps a disabled checkbox in a group checked", async () => {
    render(
      <Checkbox.GroupRoot aria-label='Channels' defaultValue={['email']}>
        <Box value='email' text='Email' disabled />
        <Box value='push' text='Push' />
      </Checkbox.GroupRoot>,
    );
    const { ok } = await act1('Channels', 'setValue', [['push']]);
    expect({ ok, checked: checked() }).toEqual({ ok: false, checked: ['Email'] });
  });

  it("an agent's setValue([]) keeps a toggle pressed in a group that can't be emptied", async () => {
    render(
      <ToggleGroup.Root aria-label='Align' defaultValue='left' deselectable={false}>
        <ToggleGroup.Item value='left'>Left</ToggleGroup.Item>
        <ToggleGroup.Item value='right'>Right</ToggleGroup.Item>
      </ToggleGroup.Root>,
    );
    // Ours: a single toggle group holds one value or none, so emptying it is `setValue(null)`.
    const { ok } = await act1('Align', 'setValue', [null]);
    expect({ ok, pressed: pressed() }).toEqual({ ok: false, pressed: ['Left'] });
  });

  async function clearSecret(allow?: () => boolean) {
    render(
      <div data-agent-secret=''>
        <Checkbox.GroupRoot aria-label='Channels' defaultValue={['email']}>
          <Box value='email' text='Email' disabled />
          <Box value='push' text='Push' />
        </Checkbox.GroupRoot>
      </div>,
    );
    return act1('Channels', 'setValue', [[]], allow);
  }

  it("an agent's setValue([]) on a secret group never names the disabled choice it keeps", async () => {
    const { ok, message } = await clearSecret();
    expect(ok).toBe(false);
    expect(message).not.toMatch(/email/i);
  });

  it("an agent's setValue([]) on a secret group hears no disabled choice when allow refuses", async () => {
    const { ok, message } = await clearSecret(() => false);
    expect(ok).toBe(false);
    expect(message).not.toMatch(/email/i);
  });

  async function secretAnswer(view: ReactNode, ref: string, action: string, args: unknown[]) {
    const { unmount } = render(<div data-agent-secret=''>{view}</div>);
    const { message } = await act1(ref, action, args, () => false);
    unmount();
    offPage.clear();
    return message.replace(/\(\w+\)/g, '(ref)');
  }

  const formats = (held: string[], deselectable = true) =>
    deselectable ? (
      <ToggleGroup.Root multiple aria-label='Formats' defaultValue={held}>
        <ToggleGroup.Item value='bold' disabled>
          Bold
        </ToggleGroup.Item>
        <ToggleGroup.Item value='italic'>Italic</ToggleGroup.Item>
      </ToggleGroup.Root>
    ) : (
      <ToggleGroup.Root aria-label='Formats' defaultValue={held[0] ?? null} deselectable={false}>
        <ToggleGroup.Item value='bold' disabled>
          Bold
        </ToggleGroup.Item>
        <ToggleGroup.Item value='italic'>Italic</ToggleGroup.Item>
      </ToggleGroup.Root>
    );

  const channels = (held: string[]) => (
    <Checkbox.GroupRoot aria-label='Channels' defaultValue={held}>
      <Box value='email' text='Email' disabled />
      <Box value='push' text='Push' />
    </Checkbox.GroupRoot>
  );

  // Ours: upstream's `toggle(bold)` case is left out: our toggle group takes no `toggle`.
  it.each([
    ['Formats', (on: boolean) => formats(on ? ['bold'] : []), 'setValue', [[]]],
    ['Formats', (on: boolean) => formats(on ? ['bold'] : []), 'setValue', [['bold']]],
    ['Formats', (on: boolean) => formats(on ? ['bold'] : ['italic'], false), 'setValue', [null]],
    ['Channels', (on: boolean) => channels(on ? ['email'] : []), 'setValue', [[]]],
  ] as const)(
    "an agent's answer on secret %s to %s(%j) is the same whatever it holds",
    async (ref, view, action, args) => {
      const on = await secretAnswer(view(true), ref, action, [...args]);
      const off = await secretAnswer(view(false), ref, action, [...args]);
      expect(on).toBe(off);
    },
  );

  it("an agent's setValue on a secret group with a disabled item leaves it as it is", async () => {
    render(<div data-agent-secret=''>{channels(['email'])}</div>);
    const { ok } = await act1('Channels', 'setValue', [['push']]);
    expect({ ok, checked: checked() }).toEqual({ ok: false, checked: ['Email'] });
  });

  // Ours: no controller; a controlled group the app checks, flushed while allow decides.
  it("an agent's setValue keeps a disabled checkbox the app checked while allow decided", async () => {
    let check: (value: string[]) => void = () => undefined;
    function Channels() {
      const [value, setValue] = useState<string[]>([]);
      // oxlint-disable-next-line react/globals -- the test checks the box from outside the tree, as the app would
      check = setValue;
      return (
        <Checkbox.GroupRoot aria-label='Channels' value={value} onValueChange={setValue}>
          <Box value='email' text='Email' disabled />
          <Box value='push' text='Push' />
        </Checkbox.GroupRoot>
      );
    }
    render(<Channels />);
    const allow = () => {
      flushSync(() => check(['email']));
      return true;
    };
    const { ok } = await act1('Channels', 'setValue', [['push']], allow);
    expect({ ok, checked: checked() }).toEqual({ ok: false, checked: ['Email'] });
  });
});

describe.each(['checkbox', 'toggle', 'single toggle'] as const)('%s group', kind => {
  // Ours: a group's value is held by mounting it with that default.
  function mountGroup(held: string[], secret = true, disabled = true) {
    const items = [
      ['private-key', 'Private label'],
      ['public-key', 'Public label'],
    ] as const;
    const group =
      kind === 'checkbox' ? (
        <Checkbox.GroupRoot aria-label='Choices' defaultValue={held}>
          {items.map(([value, text]) => (
            <Box
              key={value}
              value={value}
              text={text}
              disabled={disabled && value === 'private-key'}
            />
          ))}
        </Checkbox.GroupRoot>
      ) : kind === 'toggle' ? (
        <ToggleGroup.Root multiple aria-label='Choices' defaultValue={held}>
          {items.map(([value, text]) => (
            <ToggleGroup.Item
              key={value}
              value={value}
              data-testid={`box-${value}`}
              disabled={disabled && value === 'private-key'}
            >
              {text}
            </ToggleGroup.Item>
          ))}
        </ToggleGroup.Root>
      ) : (
        <ToggleGroup.Root aria-label='Choices' defaultValue={held[0] ?? null} deselectable={false}>
          {items.map(([value, text]) => (
            <ToggleGroup.Item
              key={value}
              value={value}
              data-testid={`box-${value}`}
              disabled={disabled && value === 'private-key'}
            >
              {text}
            </ToggleGroup.Item>
          ))}
        </ToggleGroup.Root>
      );
    const view = render(secret ? <div data-agent-secret=''>{group}</div> : group);
    return () => {
      view.unmount();
      offPage.clear();
    };
  }
  // Ours: a single toggle group holds one value or none, so it's asked for one or `null`.
  const asked = (list: string[]) => (kind === 'single toggle' ? (list[0] ?? null) : list);
  const value = () =>
    kind === 'checkbox'
      ? checked().map(text => (text === 'Private label' ? 'private-key' : 'public-key'))
      : pressed().map(text => (text === 'Private label' ? 'private-key' : 'public-key'));

  it('an empty replacement never names a held disabled selection', async () => {
    mountGroup(['private-key']);
    const outcome = await act1('Choices', 'setValue', [asked([])]);
    expect(outcome.ok).toBe(false);
    expect(outcome.message).not.toContain('private-key');
    expect(outcome.message).not.toContain('Private label');
    expect(value()).toEqual(['private-key']);
  });

  it('a secret replacement rechecks items disabled during authorization', async () => {
    mountGroup(['public-key'], true, false);
    const outcome = await act1('Choices', 'setValue', [asked(['public-key'])], () => {
      document
        .querySelector('[data-testid="box-private-key"]')
        ?.setAttribute('aria-disabled', 'true');
      return true;
    });
    expect(outcome.ok).toBe(false);
    expect(outcome.message).toContain('has a disabled item');
    expect(value()).toEqual(['public-key']);
  });

  it('a non-secret replacement keeps the disabled-release behavior', async () => {
    mountGroup(['private-key'], false);
    const outcome = await act1('Choices', 'setValue', [asked([])]);
    expect(outcome.ok).toBe(false);
    expect(outcome.message).toContain(
      kind === 'single toggle' ? 'keeps one toggle pressed' : 'is disabled now',
    );
    expect(value()).toEqual(['private-key']);
  });

  it.each([true, false])(
    'secret replacements reveal no selection when allow returns %s',
    async allowed => {
      for (const requested of [[], ['public-key'], ['private-key']]) {
        const messages: string[] = [];
        for (const held of [[], ['private-key'], ['public-key']]) {
          const unmount = mountGroup(held);
          const outcome = await act1('Choices', 'setValue', [asked(requested)], () => allowed);
          expect(outcome.ok).toBe(false);
          expect(value()).toEqual(held);
          messages.push(outcome.message.replace(/\(\w+\)/g, '(ref)'));
          expect(outcome.message).not.toContain('Private label');
          expect(outcome.message).not.toContain('private-key');
          unmount();
        }
        expect(new Set(messages).size).toBe(1);
      }
    },
  );

  it('secret groups with enabled items can still replace their selection', async () => {
    mountGroup(['private-key'], true, false);
    const outcome = await act1('Choices', 'setValue', [asked(['public-key'])]);
    expect(outcome.ok, outcome.message).toBe(true);
    expect(value()).toEqual(['public-key']);
  });
});

describe('agent secret single toggle', () => {
  it("a secret single toggle's empty replacement doesn't reveal whether it holds a value", async () => {
    const messages: string[] = [];
    for (const held of [null, 'private-key']) {
      const view = render(
        <div data-agent-secret=''>
          <ToggleGroup.Root aria-label='Choices' defaultValue={held} deselectable={false}>
            <ToggleGroup.Item value='private-key'>Private label</ToggleGroup.Item>
            <ToggleGroup.Item value='public-key'>Public label</ToggleGroup.Item>
          </ToggleGroup.Root>
        </div>,
      );
      const outcome = await act1('Choices', 'setValue', [null]);
      expect(outcome.ok).toBe(false);
      expect(pressed()).toEqual(held ? ['Private label'] : []);
      messages.push(outcome.message.replace(/\(\w+\)/g, '(ref)'));
      view.unmount();
      offPage.clear();
    }
    expect(new Set(messages).size).toBe(1);
  });
});

describe('agent toggle own callback', () => {
  // Ours: on a checkbox group, whose checkboxes keep their own `onCheckedChange`.
  async function run(held: string[], value: unknown, heard: [string, boolean][] = []) {
    const cancelBold: OnChecked = (next, details) => {
      heard.push(['bold', next === true]);
      details.cancel();
    };
    const hearItalic: OnChecked = next => {
      heard.push(['italic', next === true]);
    };
    render(
      <Checkbox.GroupRoot aria-label='Formats' defaultValue={held}>
        <Box value='bold' text='Bold' onCheckedChange={cancelBold} />
        <Box value='italic' text='Italic' onCheckedChange={hearItalic} />
      </Checkbox.GroupRoot>,
    );
    const { ok } = await act1('Formats', 'setValue', [value]);
    return { ok, pressed: checked() };
  }

  // Ours: upstream's two `toggle` cases are left out: our groups take no `toggle`.
  it.each([
    ['setValue', [], ['bold']],
    ['setValue', ['bold'], []],
  ])(
    "an agent's %s(%j) runs the toggle's own onPressedChange, which cancels it",
    async (_action, value, held) => {
      const result = await run(held, value);
      expect(result.ok).toBe(false);
      expect(result.pressed).toEqual(held.length ? ['Bold'] : []);
    },
  );

  it("an agent's setValue tells each toggle it changes, and applies when none cancels", async () => {
    const heard: [string, boolean][] = [];
    expect(await run(['bold'], ['bold', 'italic'], heard)).toEqual({
      ok: true,
      pressed: ['Bold', 'Italic'],
    });
    expect(heard).toEqual([['italic', true]]);
  });

  it("each value once in a toggle group's setValue", async () => {
    const onValueChange = rs.fn();
    render(
      <ToggleGroup.Root multiple aria-label='Formatting' onValueChange={onValueChange}>
        <ToggleGroup.Item value='bold'>Bold</ToggleGroup.Item>
        <ToggleGroup.Item value='italic'>Italic</ToggleGroup.Item>
      </ToggleGroup.Root>,
    );
    const { ok } = await act1('Formatting', 'setValue', [['italic', 'bold', 'italic', 'bold']]);
    expect(ok).toBe(true);
    expect(onValueChange.mock.calls.at(-1)?.[0]).toEqual(['italic', 'bold']);
  });
});

describe('agent checkbox group items', () => {
  async function channels() {
    const onValueChange = rs.fn();
    render(
      <Checkbox.GroupRoot
        aria-label='Channels'
        defaultValue={['email']}
        onValueChange={onValueChange}
      >
        <Box value='email' text='Email' />
        <Box value='push' text='Push' />
      </Checkbox.GroupRoot>,
    );
    await settle();
    const agent = createAgent();
    const set = async (value: string[]) => {
      let outcome: Awaited<ReturnType<typeof agent.act>> | undefined;
      await act(async () => {
        outcome = await agent.act({
          steps: [{ ref: 'Channels', action: 'setValue', args: [value] }],
        });
      });
      return outcome;
    };
    const group = () =>
      agent.snapshot().find(entry => entry.label === 'Channels' && !entry.offPage);
    return { set, group, onValueChange };
  }

  it("an agent's setValue on a checkbox group takes a checkbox's label", async () => {
    const { set, group } = await channels();
    expect(group()?.items).toEqual([
      { value: 'email', label: 'Email' },
      { value: 'push', label: 'Push' },
    ]);
    expect(await set(['Email', 'Push'])).toMatchObject({ ok: true });
    expect(group()?.value).toEqual(['email', 'push']);
    expect(checked()).toEqual(['Email', 'Push']);
  });

  it("an agent's setValue on a checkbox group refuses a value none of its checkboxes has", async () => {
    const { set, group } = await channels();
    const result = await set(['pigeon']);
    expect(result?.ok).toBe(false);
    expect(result?.error?.message).toMatch(/^No item "pigeon" in Channels/);
    expect(group()?.value).toEqual(['email']);
    expect(checked()).toEqual(['Email']);
  });

  it("a checkbox group's items keep what data-agent-hidden marks from the agent", async () => {
    render(
      <Checkbox.GroupRoot aria-label='Accounts'>
        <Box value='main'>
          Main <span data-agent-hidden=''>4111 0000</span>
        </Box>
        <span id='team-name' data-agent-hidden=''>
          Payroll 2210
        </span>
        <Box value='team' aria-labelledby='team-name' aria-label='Team' />
        <div data-agent-hidden=''>
          <Box value='vault' text='Vault 9931' />
        </div>
      </Checkbox.GroupRoot>,
    );
    await settle();
    const agent = createAgent();
    const group = agent.snapshot().find(entry => entry.label === 'Accounts' && !entry.offPage);
    expect(group?.items).toEqual([
      { value: 'main', label: 'Main' },
      { value: 'team', label: 'Team' },
    ]);
    expect(JSON.stringify(agent.snapshot())).not.toMatch(/4111|2210|9931/);
    const result = await act1('Accounts', 'setValue', [['vault']]);
    expect(result.ok).toBe(false);
    expect(checked()).toEqual([]);
  });

  it.each([
    ['the hidden attribute', { hidden: true }],
    ['aria-hidden', { 'aria-hidden': true }],
    ['display: none', { style: { display: 'none' } }],
    ['visibility: hidden', { style: { visibility: 'hidden' } }],
    ['inert', { inert: true }],
  ] as const)("a checkbox group's items leave out a checkbox hidden by %s", async (_, hiddenBy) => {
    const checkVisibility = HTMLElement.prototype.checkVisibility;
    const shows = (start: HTMLElement) => {
      for (let el: HTMLElement | null = start; el; el = el.parentElement) {
        if (el.hidden || el.style.display === 'none' || el.style.visibility === 'hidden') {
          return false;
        }
      }
      return true;
    };
    HTMLElement.prototype.checkVisibility = function (this: HTMLElement) {
      return shows(this);
    };
    try {
      render(
        <Checkbox.GroupRoot aria-label='Accounts'>
          <Box value='main' text='Main' />
          <div {...hiddenBy}>
            <Box value='vault' text='Vault 9931' />
          </div>
        </Checkbox.GroupRoot>,
      );
      await settle();
      const agent = createAgent();
      const group = agent.snapshot().find(entry => entry.label === 'Accounts' && !entry.offPage);
      expect(group?.items).toEqual([{ value: 'main', label: 'Main' }]);
      expect(JSON.stringify(group)).not.toMatch(/vault|9931/);
      const result = await act1('Accounts', 'setValue', [['vault']]);
      expect(result.ok).toBe(false);
    } finally {
      HTMLElement.prototype.checkVisibility = checkVisibility;
    }
  });

  it('an agent checks and unchecks every checkbox in a group with setAll', async () => {
    const values: string[][] = [];
    const onValueChange = (value: string[], details: ChangeDetails<string>) => {
      values.push(value);
      // An agent's change is `imperative` (UI SDK's) and reports the agent.
      expect(details).toMatchObject({ reason: 'imperative', source: 'agent' });
    };
    render(
      <Checkbox.GroupRoot aria-label='Toppings' defaultValue={['a']} onValueChange={onValueChange}>
        <Box value='a' text='A' />
        <Box value='b' text='B' />
        <Box value='c' text='C' disabled />
      </Checkbox.GroupRoot>,
    );
    expect(await act1('Toppings', 'setAll', [true])).toMatchObject({ ok: true });
    expect(await act1('Toppings', 'setAll', [false])).toMatchObject({ ok: true });
    expect(values).toEqual([['a', 'b'], []]);
  });

  it("setAll(false) keeps a disabled checkbox's check, which a person can't take off", async () => {
    const values: string[][] = [];
    const onValueChange = (value: string[]) => {
      values.push(value);
    };
    render(
      <Checkbox.GroupRoot
        aria-label='Toppings'
        defaultValue={['a', 'c']}
        onValueChange={onValueChange}
      >
        <Box value='a' text='A' />
        <Box value='c' text='C' disabled />
      </Checkbox.GroupRoot>,
    );
    expect(await act1('Toppings', 'setAll', [false])).toMatchObject({ ok: true });
    expect(values).toEqual([['c']]);
  });
});

describe('agent tree item names', () => {
  function mountTree(extra: { defaultChecked?: string[]; defaultValue?: string } = {}) {
    const onExpandedChange = rs.fn();
    const onCheckedChange = rs.fn();
    render(
      <Tree.Root
        aria-label='Files'
        items={[
          { value: 'src', label: 'Source', children: [{ value: 'page', label: 'Page' }] },
          { value: 'readme', label: 'Readme' },
        ]}
        onExpandedChange={onExpandedChange}
        onCheckedChange={onCheckedChange}
        {...extra}
      />,
    );
    return { expanded: onExpandedChange, checked: onCheckedChange };
  }

  // Ours: the waterfall's cases are left out (R292).
  it.each([
    ['tree', 'setExpanded', 'expanded'],
    ['tree', 'setChecked', 'checked'],
  ] as const)("%s %s takes an item's label", async (_kind, action, key) => {
    for (const value of ['Source', ['Source']]) {
      const spies = mountTree();
      expect((await act1('Files', action, [value])).ok).toBe(true);
      expect(spies[key]).toHaveBeenLastCalledWith(['src'], expect.anything());
      cleanup();
      offPage.clear();
    }
  });

  it.each([
    ['tree', 'setExpanded', 'expanded'],
    ['tree', 'setChecked', 'checked'],
  ] as const)('%s %s refuses a name no item has', async (_kind, action, key) => {
    const spies = mountTree();
    const outcome = await act1('Files', action, [['nope']]);
    expect(outcome.ok).toBe(false);
    expect(outcome.message).toMatch(/No item "nope" in Files/);
    expect(spies[key]).not.toHaveBeenCalled();
  });

  // Ours: no `expand` action; setExpanded's half only.
  it('tree setExpanded refuses an item with no children, as expand does', async () => {
    const spies = mountTree();
    const outcome = await act1('Files', 'setExpanded', [['src', 'readme']]);
    expect(outcome.ok).toBe(false);
    expect(outcome.message).toMatch(/takes items with children, and "readme" has none\.$/);
    expect(spies.expanded).not.toHaveBeenCalled();
  });

  it('a set keeps a name it already holds that no item has now', async () => {
    const onCheckedChange = rs.fn();
    render(
      <Tree.Root
        aria-label='Files'
        defaultChecked={['gone']}
        items={[{ value: 'readme', label: 'Readme' }]}
        onCheckedChange={onCheckedChange}
      />,
    );
    const outcome = await act1('Files', 'setChecked', [['gone', 'Readme']]);
    expect(outcome.ok, outcome.message).toBe(true);
    expect(onCheckedChange).toHaveBeenLastCalledWith(['gone', 'readme'], expect.anything());
  });

  it.each([
    ['setChecked', [['gone']], [['never']]],
    ['setValue', ['gone'], ['never']],
  ] as const)(
    "a secret tree's %s answers a name it holds as one it doesn't",
    async (action, held, unheld) => {
      const onCheckedChange = rs.fn();
      const onValueChange = rs.fn();
      render(
        <div data-agent-secret=''>
          <Tree.Root
            aria-label='Files'
            selectable
            defaultChecked={['gone']}
            defaultValue='gone'
            items={[{ value: 'readme', label: 'Readme' }]}
            onCheckedChange={onCheckedChange}
            onValueChange={onValueChange}
          />
        </div>,
      );
      const messages: string[] = [];
      for (const args of [held, unheld]) {
        const outcome = await act1('Files', action, [...args], () => false);
        messages.push(outcome.message.replace(/"(gone|never)"/, '"?"'));
      }
      expect(messages[0]).toBe(messages[1]);
      expect(onCheckedChange).not.toHaveBeenCalled();
      expect(onValueChange).not.toHaveBeenCalled();
    },
  );
});

describe('agent expand nowhere', () => {
  // Ours: no `expand` or `collapse`; an accordion's open and close stand in for the tree's, and
  // the waterfall's and resizable's cases are left out (R292).
  function sections(collapsible: boolean, onValueChange = rs.fn()) {
    render(
      <Accordion.Root
        aria-label='Files'
        defaultValue={['src']}
        collapsible={collapsible}
        onValueChange={onValueChange}
      >
        {(
          [
            ['src', 'Source'],
            ['readme', 'Readme'],
          ] as const
        ).map(([value, text]) => (
          <Accordion.Item key={value} value={value}>
            <Accordion.Heading>
              <Accordion.Trigger value={value}>{text}</Accordion.Trigger>
            </Accordion.Heading>
            <Accordion.Content value={value}>{text} body</Accordion.Content>
          </Accordion.Item>
        ))}
      </Accordion.Root>,
    );
    return onValueChange;
  }

  it.each([
    ['accordion', 'open', 'Readme'],
    ['accordion', 'close', 'Source'],
  ] as const)('%s %s %j passes', async (_kind, action, value) => {
    sections(true);
    expect((await act1('Files', action, [value])).ok).toBe(true);
  });

  it.each([
    ['accordion', 'open', ['readme']],
    ['accordion', 'close', 'Source'],
  ] as const)('%s %s %j fails', async (_kind, action, value) => {
    const changed = sections(false);
    expect((await act1('Files', action, [value])).ok).toBe(false);
    expect(changed).not.toHaveBeenCalled();
  });

  it.each([
    ['accordion', 'close', 'Readme'],
    ['accordion', 'open', 'Source'],
  ] as const)('%s %s %j where it already is passes', async (_kind, action, value) => {
    sections(false);
    expect((await act1('Files', action, [value])).ok).toBe(true);
  });
});

describe('agent one item label', () => {
  it('a tree that shows one item is named by its own label', async () => {
    render(
      <Tree.Root aria-label='Files'>
        <Tree.Item value='src'>Source</Tree.Item>
      </Tree.Root>,
    );
    await settle();
    expect(createAgent().snapshot()[0]?.label).toBe('Files');
  });

  it('an accordion with one section is named by its own label', async () => {
    render(
      <Accordion.Root aria-label='Questions'>
        <Accordion.Item value='shipping'>
          <Accordion.Heading>
            <Accordion.Trigger value='shipping'>Shipping</Accordion.Trigger>
          </Accordion.Heading>
        </Accordion.Item>
      </Accordion.Root>,
    );
    await settle();
    expect(createAgent().snapshot()[0]?.label).toBe('Questions');
  });
});

describe('agent hidden items', () => {
  it("a query doesn't list an item in a hidden part of the page", async () => {
    // Ours: a listbox stands in for upstream's board primitive.
    render(
      <Listbox.Root aria-label='Board'>
        <Listbox.Item value='a'>Alpha card</Listbox.Item>
        <div hidden>
          <Listbox.Item value='h'>Hidden card</Listbox.Item>
        </div>
      </Listbox.Root>,
    );
    await settle();
    const found = await createAgent().query({ within: 'Board' });
    expect(found).toEqual([
      expect.objectContaining({ items: [expect.objectContaining({ value: 'a' })] }),
    ]);
  });

  it("a step doesn't reach an item in a hidden part of the page by its text", async () => {
    const onValueChange = rs.fn();
    render(
      <Listbox.Root aria-label='Board' onValueChange={onValueChange}>
        <Listbox.Item value='a'>Alpha card</Listbox.Item>
        <div hidden>
          <Listbox.Item value='h'>Hidden card</Listbox.Item>
        </div>
      </Listbox.Root>,
    );
    await act1('Board', 'setValue', ['Hidden card']);
    expect(onValueChange).not.toHaveBeenCalledWith('h', expect.anything());
  });

  it.each([
    ['itself', true],
    ['by an ancestor', false],
  ] as const)('setValue refuses a disabled option that is hidden %s', async (_, itself) => {
    const onValueChange = rs.fn();
    const frankfurt = (
      <Select.Item value='fra' disabled hidden={itself || undefined}>
        <Select.ItemText>Frankfurt</Select.ItemText>
      </Select.Item>
    );
    render(
      <Select.Root
        defaultOpen
        items={() => [
          { value: 'fra', label: 'Frankfurt' },
          { value: 'tyo', label: 'Tokyo' },
        ]}
        onValueChange={onValueChange}
      >
        <Select.Trigger aria-label='Region' />
        <Select.Positioner>
          <Select.Content>
            {itself ? frankfurt : <div hidden>{frankfurt}</div>}
            <Select.Item value='tyo'>
              <Select.ItemText>Tokyo</Select.ItemText>
            </Select.Item>
          </Select.Content>
        </Select.Positioner>
      </Select.Root>,
    );
    await settle();
    const outcome = await act1('Region', 'setValue', ['fra']);
    expect(outcome.ok).toBe(false);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("a step doesn't open an accordion section whose trigger is disabled", async () => {
    const onValueChange = rs.fn();
    render(
      <Accordion.Root onValueChange={onValueChange}>
        {(
          [
            ['team', 'Team', false],
            ['billing', 'Billing', true],
          ] as const
        ).map(([value, text, disabled]) => (
          <Accordion.Item key={value} value={value}>
            <Accordion.Heading>
              <Accordion.Trigger value={value} disabled={disabled}>
                {text}
              </Accordion.Trigger>
            </Accordion.Heading>
          </Accordion.Item>
        ))}
      </Accordion.Root>,
    );
    const outcome = await act1('accordion', 'open', ['billing']);
    expect(outcome.ok).toBe(false);
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe('agent hidden name', () => {
  // Ours: a slider named by its one thumb stands in for upstream's resizable named by its handle.
  it('a component replaced while its tab is hidden takes back its ref, with no nameless copy', async () => {
    const volume = (key: string) => (
      <Slider.Root key={key} defaultValue={[30]}>
        <Slider.Control>
          <Slider.Track>
            <Slider.Range />
          </Slider.Track>
          <Slider.Thumb index={0} aria-label='Resize files' />
        </Slider.Control>
      </Slider.Root>
    );
    const view = (tab: string, key: string) => (
      <Tabs.Root value={tab}>
        <Tabs.List aria-label='Views'>
          <Tabs.Trigger value='code'>Code</Tabs.Trigger>
          <Tabs.Trigger value='notes'>Notes</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value='code'>{volume(key)}</Tabs.Content>
        <Tabs.Content value='notes'>No notes yet.</Tabs.Content>
      </Tabs.Root>
    );
    const agent = createAgent();
    const sliders = () => agent.snapshot().filter(({ component }) => component === 'slider');
    const { rerender } = render(view('code', 'one'));
    await settle();
    const [first] = sliders();
    expect(first?.label).toBe('Resize files');
    rerender(view('notes', 'one'));
    await settle();
    sliders();
    rerender(view('notes', 'two'));
    await settle();
    sliders();
    rerender(view('code', 'two'));
    await settle();
    expect(sliders().map(entry => [entry.ref, entry.label, !!entry.offPage])).toEqual([
      [first?.ref, 'Resize files', false],
    ]);
  });
});

describe('agent toggle value', () => {
  // Ours: React parts stand in for `bind`; their labels name them. Upstream's `a checkbox the
  // page gives a value keeps it` comes with cdc84c2c, which Task 15 ports.
  it('a switch or checkbox lists no value when it submits the default', async () => {
    render(
      <>
        <Switch.Root defaultChecked>
          <Switch.Control />
          <Switch.Label>Banner</Switch.Label>
          <Switch.Input />
        </Switch.Root>
        <Box value='on' text='Terms' />
      </>,
    );
    await settle();
    const agent = createAgent();
    const banner = agent.snapshot().find(entry => entry.label === 'Banner');
    const terms = agent.snapshot().find(entry => entry.label === 'Terms');
    expect(banner).toMatchObject({ label: 'Banner', checked: true });
    expect(terms).toMatchObject({ label: 'Terms', checked: false });
    expect(banner).not.toHaveProperty('value');
    expect(terms).not.toHaveProperty('value');
  });
});
