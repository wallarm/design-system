// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// What an agent can never do, on every component: change what `allow` refused,
// reach a hidden or inert region, call an inherited method, or read a secret.
// Ours: `componentCases` are our React parts rendered as the lab renders them, a
// person's changes are what `observe` hears plus the test button's clicks, and
// upstream's custom-element case is left out (R291). The file input case is
// fc65a638's `agent-file-input.test.ts` half, on a plain `type="file"` field.
import type { HTMLAttributes, ReactNode } from 'react';

import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';

import { definePrimitive } from '../kernel/definePrimitive';
import { prop } from '../kernel/narrow';
import { createParts } from '../react/createParts';
import * as Accordion from '../react/parts/accordion/Accordion';
import * as Checkbox from '../react/parts/checkbox/Checkbox';
import * as Listbox from '../react/parts/listbox/Listbox';
import * as NumberInput from '../react/parts/numberInput/NumberInput';
import * as Otp from '../react/parts/otpInput/OTPInput';
import * as Pagination from '../react/parts/pagination/Pagination';
import * as RadioGroup from '../react/parts/radioGroup/RadioGroup';
import * as Select from '../react/parts/select/Select';
import * as Slider from '../react/parts/slider/Slider';
import * as Switch from '../react/parts/switch/Switch';
import * as Tabs from '../react/parts/tabs/Tabs';
import * as ToggleGroup from '../react/parts/toggleGroup/ToggleGroup';
import { useNativeField } from '../react/useNativeField';
import { defined } from '../tests/dom';
import { type InputHints, inputHints } from '../text/inputHints';
import { createAgent } from './index';
import { type ObservedChange, observe } from './observe';
import { offPage } from './registry';

// Ours: a button primitive of its own, since the kernel has none yet.
const button = definePrimitive({
  name: 'button',
  state: () => ({}),
  api: () => ({}),
  slots: { root: {} },
});
const Button = createParts(button, { root: 'button' });

// The test button's clicks, which `observe` doesn't hear: a press is a click.
const pressed: string[] = [];
const onSave = () => {
  pressed.push('Save');
};

function TextField({ label, ...props }: { label: string; type?: string } & InputHints) {
  return <input aria-label={label} {...props} ref={useNativeField()} />;
}

const regions = () => [
  { value: 'fra', label: 'Frankfurt' },
  { value: 'sin', label: 'Singapore' },
];

interface ComponentCase {
  name: string;
  render: (options?: Record<string, unknown>) => ReactNode;
}

const componentCases: ComponentCase[] = [
  { name: 'button', render: () => <Button.Root onClick={onSave}>Save</Button.Root> },
  {
    name: 'checkbox',
    render: () => (
      <Checkbox.Root>
        <Checkbox.Control />
        <Checkbox.Label>Weekly digest</Checkbox.Label>
        <Checkbox.Input />
      </Checkbox.Root>
    ),
  },
  {
    name: 'switch',
    render: () => (
      <Switch.Root>
        <Switch.Control />
        <Switch.Label>Dark mode</Switch.Label>
        <Switch.Input />
      </Switch.Root>
    ),
  },
  {
    name: 'radio group',
    render: () => (
      <RadioGroup.Root aria-label='Plan'>
        {['free', 'pro'].map(value => (
          <RadioGroup.Item key={value} value={value}>
            <RadioGroup.ItemControl value={value} />
            <RadioGroup.ItemText value={value}>{value}</RadioGroup.ItemText>
            <RadioGroup.ItemInput value={value} />
          </RadioGroup.Item>
        ))}
      </RadioGroup.Root>
    ),
  },
  {
    name: 'toggle group',
    render: () => (
      <ToggleGroup.Root aria-label='Format' multiple>
        <ToggleGroup.Item value='bold'>Bold</ToggleGroup.Item>
        <ToggleGroup.Item value='italic'>Italic</ToggleGroup.Item>
      </ToggleGroup.Root>
    ),
  },
  {
    name: 'select',
    render: () => (
      <Select.Root items={regions}>
        <Select.Trigger aria-label='Region' />
        <Select.Positioner>
          <Select.Content />
        </Select.Positioner>
      </Select.Root>
    ),
  },
  {
    name: 'listbox',
    render: () => (
      <Listbox.Root aria-label='Tier'>
        <Listbox.Item value='starter'>Starter</Listbox.Item>
        <Listbox.Item value='team'>Team</Listbox.Item>
      </Listbox.Root>
    ),
  },
  {
    name: 'accordion',
    render: () => (
      <Accordion.Root multiple>
        {['email', 'slack'].map(value => (
          <Accordion.Item key={value} value={value}>
            <Accordion.Heading>
              <Accordion.Trigger value={value}>{value}</Accordion.Trigger>
            </Accordion.Heading>
            <Accordion.Content value={value}>Alerts by {value}</Accordion.Content>
          </Accordion.Item>
        ))}
      </Accordion.Root>
    ),
  },
  {
    name: 'tabs',
    render: () => (
      <Tabs.Root defaultValue='general'>
        <Tabs.List aria-label='Settings'>
          <Tabs.Trigger value='general'>General</Tabs.Trigger>
          <Tabs.Trigger value='billing'>Billing</Tabs.Trigger>
        </Tabs.List>
      </Tabs.Root>
    ),
  },
  {
    name: 'slider',
    render: (options = {}) => (
      <Slider.Root defaultValue={[20]} {...options}>
        <Slider.Control>
          <Slider.Thumb index={0} aria-label='Volume' />
        </Slider.Control>
      </Slider.Root>
    ),
  },
  {
    name: 'number input',
    render: () => (
      <NumberInput.Root defaultValue={1}>
        <NumberInput.Input aria-label='Seats' />
      </NumberInput.Root>
    ),
  },
  {
    name: 'otp input',
    render: () => (
      <Otp.Root aria-label='Code' count={4}>
        <Otp.Control>
          {[0, 1, 2, 3].map(index => (
            <Otp.Input key={index} index={index} />
          ))}
        </Otp.Control>
        <Otp.HiddenInput />
      </Otp.Root>
    ),
  },
  {
    name: 'pagination',
    render: () => (
      <Pagination.Root aria-label='Results' total={100}>
        <Pagination.Previous>Previous</Pagination.Previous>
        <Pagination.Next>Next</Pagination.Next>
      </Pagination.Root>
    ),
  },
  { name: 'text field', render: () => <TextField label='Full name' /> },
  { name: 'password field', render: () => <TextField label='Password' type='password' /> },
];

let stops: (() => void)[] = [];
afterEach(() => {
  for (const stop of stops) stop();
  stops = [];
  pressed.length = 0;
  cleanup();
  // Ours: the registry is realm-global, so one test's off-page components would reach the next.
  offPage.clear();
});

const settle = () => act(async () => undefined);

// Ours: `mount` is a render inside a host whose attributes wrap the component, like `inert`.
async function mountCase(
  component: ComponentCase,
  wrap: HTMLAttributes<HTMLDivElement> & Record<`data-${string}`, string> = {},
  options: Record<string, unknown> = {},
) {
  const changes: ObservedChange[] = [];
  stops.push(observe(change => changes.push(change)));
  const view = render(<div {...wrap}>{component.render(options)}</div>);
  await settle();
  return {
    root: view.container,
    unmount: view.unmount,
    settle,
    changes: () => [...changes.map(change => change.component), ...pressed],
  };
}

const onPage = (agent: ReturnType<typeof createAgent>) =>
  agent.snapshot().filter(entry => !entry.offPage);

// A step for each action, with the arguments that get it as far as `allow`:
// none, true for a flag, no files, text for a field, a button's text for a
// press, or one of a list's items.
const argsToTry = ({
  buttons = [],
  items = [],
}: {
  buttons?: string[];
  items?: { value: unknown }[];
}) => [
  [],
  [true],
  [[]],
  ['Ada'],
  [1],
  ...buttons.map(text => [text]),
  ...items.map(item => [item.value]),
];

// What the component offers an agent while nothing guards it.
async function offered(component: ComponentCase) {
  const mounted = await mountCase(component);
  const [entry] = onPage(createAgent());
  mounted.unmount();
  offPage.clear();
  if (!entry) throw new Error(`${component.name} offers nothing`);
  return entry;
}

// How many values each component held while the secret test read what an agent is told.
const canaries = new Map<string, number>();

describe.each(componentCases)('$name', component => {
  it('changes nothing for a step allow refused, whatever the action', async () => {
    const allow = rs.fn(() => false);
    const agent = createAgent({ allow });
    const mounted = await mountCase(component);
    const [entry = { ref: '', actions: [], buttons: [] }] = onPage(agent);
    expect(entry.actions?.length).toBeGreaterThan(0);
    const before = mounted.root.outerHTML;
    const neverAsked: string[] = [];
    for (const action of entry.actions ?? []) {
      allow.mockClear();
      for (const args of argsToTry(entry)) {
        const result = await agent.act({ steps: [{ ref: entry.ref, action, args }] });
        expect(result.ok).toBe(false);
        if (allow.mock.calls.length > 0) {
          break;
        }
      }
      if (allow.mock.calls.length === 0) {
        neverAsked.push(action);
      }
    }
    await mounted.settle();
    expect(neverAsked).toEqual([]);
    expect(mounted.changes()).toEqual([]);
    expect(mounted.root.outerHTML).toBe(before);
  });

  it("is out of an agent's reach inside data-agent-hidden", async () => {
    const plain = await offered(component);
    const allow = rs.fn(() => true);
    const agent = createAgent({ allow });
    const mounted = await mountCase(component, { 'data-agent-hidden': '' });
    expect(onPage(agent)).toEqual([]);
    expect(await agent.query({ kind: plain.component })).toEqual([]);
    const names = [plain.component, plain.label].filter((name): name is string => !!name);
    for (const ref of names) {
      for (const action of plain.actions ?? []) {
        for (const args of argsToTry(plain)) {
          const result = await agent.act({ steps: [{ ref, action, args }] });
          expect(result.ok).toBe(false);
        }
      }
    }
    await mounted.settle();
    expect(allow).not.toHaveBeenCalled();
    expect(mounted.changes()).toEqual([]);
  });

  it('takes nothing from an agent inside an inert region, like a person', async () => {
    const plain = await offered(component);
    const allow = rs.fn(() => true);
    const agent = createAgent({ allow });
    const mounted = await mountCase(component, { inert: true });
    const [entry = { ref: '' }] = onPage(agent);
    expect(entry).toMatchObject({ disabled: true, actions: [] });
    for (const action of plain.actions ?? []) {
      for (const args of argsToTry(plain)) {
        const result = await agent.act({ steps: [{ ref: entry.ref, action, args }] });
        expect(result.ok).toBe(false);
      }
    }
    // A step that names nothing looks inside closed sections, like an accordion's.
    await agent.act({ steps: [{ ref: 'Nothing by this name', action: 'press' }] });
    await mounted.settle();
    expect(allow).not.toHaveBeenCalled();
    expect(mounted.changes()).toEqual([]);
  });

  it('takes no method it inherits as an action', async () => {
    const agent = createAgent();
    const mounted = await mountCase(component);
    const [entry = { ref: '' }] = onPage(agent);
    for (const action of [
      'constructor',
      '__proto__',
      'toString',
      'valueOf',
      'hasOwnProperty',
      '__defineSetter__',
    ]) {
      const result = await agent.act({
        steps: [{ ref: entry.ref, action, args: ['polluted', () => undefined] }],
      });
      expect(result.ok).toBe(false);
      expect(result.error?.message).toContain(`takes no ${action} now`);
    }
    expect(prop({}, 'polluted')).toBeUndefined();
    expect(mounted.changes()).toEqual([]);
  });

  it('never tells an agent a value it holds inside data-agent-secret', async () => {
    const logged: ObservedChange[] = [];
    stops.push(observe(change => logged.push(change)));
    const agent = createAgent();
    // A range wide enough for the number below, which a slider's own would refuse.
    const mounted = await mountCase(
      component,
      { 'data-agent-secret': '' },
      component.name === 'slider' ? { max: 1_000_000 } : {},
    );
    const [entry = { ref: '', component: '' }] = onPage(agent);
    const told: unknown[] = [];
    const held: string[] = [];
    for (const value of ['zq7canary', '2031-07-19', 739146]) {
      const outcome = await agent.act({
        steps: [{ ref: entry.ref, action: 'setValue', args: [value] }],
      });
      told.push(outcome);
      if (outcome.ok) {
        held.push(String(value));
      }
    }
    await mounted.settle();
    told.push(onPage(agent), await agent.query({ kind: entry.component }));
    mounted.unmount();
    told.push(agent.snapshot(), logged);
    const leaked = held.filter(value => JSON.stringify(told).includes(value));
    expect(leaked).toEqual([]);
    canaries.set(component.name, held.length);
  });
});

it('the secret check held a value in every component that takes text or a number', () => {
  expect([...canaries].filter(([, held]) => held > 0).map(([name]) => name)).toEqual([
    'slider',
    'number input',
    'otp input',
    'text field',
    'password field',
  ]);
});

// jsdom has no layout, so `checkVisibility` here stands in for the browser's.
// Ours: it reads `display` up the tree, and `visibility` only when asked about it.
it("a component hidden with visibility: hidden isn't on the page", async () => {
  const prototype = HTMLElement.prototype;
  const own = Object.getOwnPropertyDescriptor(prototype, 'checkVisibility');
  const shows = (start: Element, options?: CheckVisibilityOptions) => {
    for (let el: Element | null = start; el; el = el.parentElement) {
      const style = getComputedStyle(el);
      if (style.display === 'none') return false;
      if (options?.visibilityProperty && style.visibility === 'hidden') return false;
    }
    return true;
  };
  prototype.checkVisibility = function (this: HTMLElement, options) {
    return shows(this, options);
  };
  try {
    const component = defined(componentCases[0], 'a component case');
    const agent = createAgent();
    const mounted = await mountCase(component, { style: { visibility: 'hidden' } });
    expect(onPage(agent)).toEqual([]);
    const result = await agent.act({ steps: [{ ref: 'Save', action: 'press' }] });
    expect(result.ok).toBe(false);
    expect(mounted.changes()).toEqual([]);
  } finally {
    if (own) Object.defineProperty(prototype, 'checkVisibility', own);
    else Reflect.deleteProperty(prototype, 'checkVisibility');
  }
});

it("a step's text isn't a file, so setValue refuses it", async () => {
  const agent = createAgent();
  const mounted = await mountCase({
    name: 'file field',
    render: () => <TextField label='Report' type='file' />,
  });
  const [entry = { ref: '' }] = onPage(agent);
  for (const args of [['report.pdf'], [['report.pdf']]]) {
    const result = await agent.act({ steps: [{ ref: entry.ref, action: 'setValue', args }] });
    expect(result).toMatchObject({ ok: false });
    expect(result.error?.message).toContain('takes files');
  }
  expect(mounted.changes()).toEqual([]);
});

// Ours: `inputHints` marks the field.
it('an api-token field reads "[redacted]" to the agent', async () => {
  const agent = createAgent();
  await mountCase({
    name: 'token field',
    render: () => <TextField label='API token' {...inputHints('api-token')} />,
  });
  act(() => {
    fireEvent.input(screen.getByRole('textbox'), { target: { value: 'wlrm-123' } });
  });
  expect(onPage(agent)).toMatchObject([{ label: 'API token', value: '[redacted]' }]);
  expect(JSON.stringify(onPage(agent))).not.toContain('wlrm-123');
});
