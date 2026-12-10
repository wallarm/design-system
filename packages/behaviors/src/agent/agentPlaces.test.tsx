// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// An agent's step reaches its component behind closed tabs, sections and pages, `expect`
// checks a value without changing it, and `act` checks the shape of a call before any step
// runs. Ours: React parts stand in for `bind`; a tab's panel and a section's fields mount
// while they're open, with their state kept above, as upstream's adapter renders them; a
// one-item Accordion stands in for upstream's collapsible, which we don't have (R292); the
// web half (`agent-marked-places.test.ts`) runs on our Tabs, Accordion and Menu.
import { type ReactNode, useState } from 'react';
import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, cleanup, render, screen } from '@testing-library/react';
import { setAnnouncer } from '../behaviors/platform/announce';
import { definePrimitive } from '../kernel/definePrimitive';
import { createParts } from '../react/createParts';
import * as Accordion from '../react/parts/accordion/Accordion';
import * as Checkbox from '../react/parts/checkbox/Checkbox';
import { ErrorText, Root as FieldRoot, Label } from '../react/parts/field/Field';
import * as Menu from '../react/parts/menu/Menu';
import * as NumberInput from '../react/parts/numberInput/NumberInput';
import * as Pagination from '../react/parts/pagination/Pagination';
import * as Popover from '../react/parts/popover/Popover';
import * as Select from '../react/parts/select/Select';
import * as Slider from '../react/parts/slider/Slider';
import * as Tabs from '../react/parts/tabs/Tabs';
import { useNativeField } from '../react/useNativeField';
import {
  AGENT_ACTION_EVENT,
  type AgentActionDetail,
  type AgentComponent,
  type AgentStep,
  createAgent,
  registerTools,
} from './index';
import { offPage } from './registry';

afterEach(() => {
  cleanup();
  // Ours: the registry is realm-global, so one test's off-page components would reach the next.
  offPage.clear();
});

const settle = () => act(async () => undefined);

// A checkbox with its label, the way the lab renders one.
function Switch({
  text,
  defaultChecked,
  onCheckedChange,
}: {
  text: string;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: unknown, details: { cancel(): void }) => void;
}) {
  return (
    <Checkbox.Root defaultChecked={defaultChecked} onCheckedChange={onCheckedChange}>
      <Checkbox.Control />
      <Checkbox.Label>{text}</Checkbox.Label>
      <Checkbox.Input />
    </Checkbox.Root>
  );
}

// A switch whose state is kept above it, in `saved`, so it comes back as it was.
function Saved({ id, text, saved }: { id: string; text: string; saved: Record<string, boolean> }) {
  const keep = (checked: unknown) => {
    saved[id] = checked === true;
  };
  return <Switch text={text} defaultChecked={saved[id] ?? false} onCheckedChange={keep} />;
}

// A plain field joined to the kernel, as an app writes one.
function Field({
  label,
  defaultValue,
  type,
}: {
  label: string;
  defaultValue?: string;
  type?: string;
}) {
  const ref = useNativeField();
  return <input aria-label={label} ref={ref} defaultValue={defaultValue} type={type} />;
}

// Ours: a button primitive of its own, since the kernel has none yet.
const button = definePrimitive({
  name: 'button',
  state: () => ({}),
  api: () => ({}),
  slots: { root: {} },
});
const Button = createParts(button, { root: 'button' });

// The members tab's rows: each a member's name and role, a checkbox and, when removable, a Remove button.
function Members({ count, removable }: { count: number; removable?: boolean }) {
  return (
    <ul>
      {Array.from({ length: count }, (_, at) => at + 1).map(index => (
        <li key={index}>
          {`Member ${index} Admin`}
          <Checkbox.Root>
            <Checkbox.Control />
            <Checkbox.Input aria-label='Select' />
          </Checkbox.Root>
          {removable && <Button.Root>Remove</Button.Root>}
        </li>
      ))}
    </ul>
  );
}

type Settings = {
  saved: Record<string, boolean>;
  moves: string[];
};

// The Email and Slack sections, each with its switches while it's open.
function Channels({ multiple, page }: { multiple?: boolean; page: Settings }) {
  const [open, setOpen] = useState<string[]>([]);
  const move = (value: string[]) => {
    page.moves.push(`channels ${value.join(' ') || 'none'}`);
    setOpen(value);
  };
  return (
    <Accordion.Root multiple={multiple} onValueChange={move}>
      {[
        ['email', 'Email'],
        ['slack', 'Slack'],
      ].map(([value = '', text]) => (
        <Accordion.Item key={value} value={value}>
          <Accordion.Heading>
            <Accordion.Trigger value={value} data-testid={`section-${value}`}>
              {text}
            </Accordion.Trigger>
          </Accordion.Heading>
          <Accordion.Content value={value}>
            {open.includes(value) && (
              <>
                <Saved id={`${value}-deploys`} text='Deploy failures' saved={page.saved} />
                {value === 'email' && (
                  <Saved id='email-digest' text='Weekly digest' saved={page.saved} />
                )}
              </>
            )}
          </Accordion.Content>
        </Accordion.Item>
      ))}
    </Accordion.Root>
  );
}

// A settings page as an adapter renders it: a panel mounts while its tab is
// selected and a section's switches while it's open, with their state kept above.
function SettingsPage({
  page,
  disabledTab,
  multiple,
  held,
  members = 0,
  removable,
}: {
  page: Settings;
  disabledTab?: string;
  multiple?: boolean;
  held?: boolean;
  members?: number;
  removable?: boolean;
}) {
  const [tab, setTab] = useState('general');
  const select = (value: string) => {
    page.moves.push(`settings ${value}`);
    setTab(value);
  };
  // Held, the tabs are controlled by a parent that takes each change 100ms later.
  const later = (value: string | null) => {
    setTimeout(() => select(value ?? ''), 100);
  };
  const onValueChange = held ? later : select;
  return (
    <Tabs.Root
      {...(held ? { value: tab } : { defaultValue: 'general' })}
      onValueChange={onValueChange}
    >
      <Tabs.List aria-label='Settings'>
        {['General', 'Members', 'Notifications'].map(text => (
          <Tabs.Trigger
            key={text}
            value={text.toLowerCase()}
            disabled={text.toLowerCase() === disabledTab}
            data-testid={`tab-${text.toLowerCase()}`}
          >
            {text}
          </Tabs.Trigger>
        ))}
      </Tabs.List>
      <Tabs.Content value='general'>
        {tab === 'general' && <Saved id='public' text='Public project' saved={page.saved} />}
      </Tabs.Content>
      <Tabs.Content value='members'>
        {tab === 'members' && (
          <>
            <Saved id='invite' text='Invite only' saved={page.saved} />
            <Members count={members} removable={removable} />
          </>
        )}
      </Tabs.Content>
      <Tabs.Content value='notifications'>
        {tab === 'notifications' && <Channels multiple={multiple} page={page} />}
      </Tabs.Content>
    </Tabs.Root>
  );
}

function mountSettings(
  options: {
    disabledTab?: string;
    multiple?: boolean;
    held?: boolean;
    members?: number;
    removable?: boolean;
  } = {},
) {
  const page: Settings = { saved: {}, moves: [] };
  render(<SettingsPage page={page} {...options} />);
  return {
    ...page,
    // The selected tab and the open sections, as the page shows them.
    tab: () =>
      ['general', 'members', 'notifications'].find(
        value => screen.getByTestId(`tab-${value}`).getAttribute('aria-selected') === 'true',
      ),
    channels: () =>
      ['email', 'slack'].filter(
        value => screen.queryByTestId(`section-${value}`)?.getAttribute('aria-expanded') === 'true',
      ),
  };
}

const check = (ref: string, checked = true) => ({
  ref,
  action: 'setChecked',
  args: [checked],
});

// An orders list as an adapter renders it: a page's rows mount while it's the
// current page, and the fields under More options while that is open. Ours: a one-item
// Accordion stands in for upstream's collapsible.
function Orders({
  saved,
  label = 'More options',
}: {
  saved: Record<string, boolean>;
  label?: string;
}) {
  const [page, setPage] = useState(1);
  const [more, setMore] = useState<string[]>([]);
  return (
    <div data-testid='orders'>
      <div>
        <Saved key={page} id={`order-${page}`} text={`Order ${page}`} saved={saved} />
      </div>
      <Pagination.Root aria-label='Pages' total={3} defaultPageSize={1} onPageChange={setPage} />
      <Accordion.Root onValueChange={setMore}>
        <Accordion.Item value='more'>
          <Accordion.Heading>
            <Accordion.Trigger value='more' data-testid='more'>
              {label}
            </Accordion.Trigger>
          </Accordion.Heading>
          <Accordion.Content value='more'>
            {more.includes('more') && <Saved id='gift' text='Gift wrap' saved={saved} />}
          </Accordion.Content>
        </Accordion.Item>
      </Accordion.Root>
    </div>
  );
}

function mountOrders() {
  const saved: Record<string, boolean> = {};
  render(<Orders saved={saved} />);
  return {
    saved,
    page: () => screen.getByTestId('orders').querySelector('label')?.textContent,
    more: () => screen.getByTestId('more').getAttribute('aria-expanded') === 'true',
  };
}

// A closed select labelled `label`, whose options are its data.
function Region({
  items,
  onValueChange,
}: {
  items: { value: string; label: string }[];
  onValueChange?: (value: string[][]) => void;
}) {
  const data = () => items;
  return (
    <Select.Root items={data} onValueChange={onValueChange}>
      <Select.Trigger aria-label='Region' />
      <Select.Positioner>
        <Select.Content />
      </Select.Positioner>
    </Select.Root>
  );
}

// A popover of actions on a member's row, open, with its buttons.
function RowActions({ texts, onClick }: { texts: string[]; onClick: (text: string) => void }) {
  return (
    <Popover.Root defaultOpen>
      <Popover.Positioner>
        <Popover.Content aria-label='Actions for Noor Rahman'>
          {texts.map(text => (
            <button key={text} type='button' onClick={() => onClick(text)}>
              {text}
            </button>
          ))}
        </Popover.Content>
      </Popover.Positioner>
    </Popover.Root>
  );
}

describe('agent', () => {
  it('a value its parent takes a moment later did take', async () => {
    const agent = createAgent();
    function Late() {
      const [checked, setChecked] = useState(false);
      const take = (next: unknown) => {
        setTimeout(() => setChecked(next === true), 100);
      };
      return (
        <Checkbox.Root checked={checked} onCheckedChange={take}>
          <Checkbox.Control />
          <Checkbox.Label>Accept the terms</Checkbox.Label>
          <Checkbox.Input data-testid='terms' />
        </Checkbox.Root>
      );
    }
    render(<Late />);
    const outcome = await agent.act({
      steps: [{ ref: 'Accept the terms', action: 'setChecked', args: [true] }],
    });
    expect(outcome.ok).toBe(true);
    expect((screen.getByTestId('terms') as HTMLInputElement).checked).toBe(true);
  });

  it('a step on what an open modal covers is refused, with what is open', async () => {
    const agent = createAgent();
    const onCheckedChange = rs.fn();
    render(
      <main inert>
        <Switch text='Accept the terms' onCheckedChange={onCheckedChange} />
      </main>,
    );
    const outcome = await agent.act({
      steps: [{ ref: 'Accept the terms', action: 'setChecked', args: [true] }],
    });
    expect(outcome.error?.message).toMatch(
      /^Accept the terms \(c\d+\) is behind what is open\. Finish that or close it first\.$/,
    );
    expect(onCheckedChange).not.toHaveBeenCalled();
  });

  it('a private field is never checked by expect', async () => {
    const agent = createAgent();
    render(
      <div data-agent-secret=''>
        <Field label='Password' defaultValue='swordfish' />
      </div>,
    );
    const guess = await agent.act({
      steps: [{ ref: 'Password', action: 'expect', args: ['swordfish'] }],
    });
    expect(guess.error?.message).toMatch(/ is private, so expect can't check it\.$/);
  });

  it("an expect step checks a value or its item's label, changes nothing, and stops the call when it differs", async () => {
    const agent = createAgent();
    const onValueChange = rs.fn();
    render(
      <Region
        items={[
          { value: 'fra', label: 'Frankfurt' },
          { value: 'sin', label: 'Singapore' },
        ]}
        onValueChange={onValueChange}
      />,
    );
    const outcome = await agent.act({
      steps: [
        { ref: 'Region', action: 'setValue', args: ['Singapore'] },
        { ref: 'Region', action: 'expect', args: ['Singapore'] },
        { ref: 'Region', action: 'expect', args: ['sin'] },
        { ref: 'Region', action: 'expect', args: ['Frankfurt'] },
        { ref: 'Region', action: 'setValue', args: ['Frankfurt'] },
      ],
    });
    expect(outcome.error?.step).toBe(3);
    // Ours: a select reads its value as its label (D3), so the message names the label.
    expect(outcome.error?.message).toMatch(
      /^Region \(c\d+\) is "Singapore", not "Frankfurt"\. The steps before this one stay done\. Send it again with the step after it, 2 steps in one call\.$/,
    );
    expect(onValueChange).toHaveBeenCalledTimes(1);
    const unsaid = await agent.act({ steps: [{ ref: 'Region', action: 'expect' }] });
    expect(unsaid.error?.message).toMatch(
      /^expect on "Region" needs what to check, as "args": \[value\]\. No step ran\.$/,
    );
  });

  // Ours (R297).
  it('an expect step reports one wds:agent-action and announces nothing', async () => {
    const said: string[] = [];
    setAnnouncer(message => {
      said.push(message);
    });
    try {
      const agent = createAgent();
      render(<Switch text='Accept the terms' />);
      const heard: AgentActionDetail[] = [];
      const hear = (event: Event) => {
        heard.push((event as CustomEvent<AgentActionDetail>).detail);
      };
      document.addEventListener(AGENT_ACTION_EVENT, hear);
      try {
        expect(
          (
            await agent.act({
              steps: [{ ref: 'Accept the terms', action: 'expect', args: [false] }],
            })
          ).ok,
        ).toBe(true);
        expect(
          (
            await agent.act({
              steps: [{ ref: 'Accept the terms', action: 'expect', args: [true] }],
            })
          ).ok,
        ).toBe(false);
      } finally {
        document.removeEventListener(AGENT_ACTION_EVENT, hear);
      }
      expect(heard).toEqual([
        {
          source: 'agent',
          component: 'checkbox',
          action: 'expect',
          reason: null,
          ok: true,
          canceled: false,
        },
        {
          source: 'agent',
          component: 'checkbox',
          action: 'expect',
          reason: null,
          ok: false,
          canceled: false,
        },
      ]);
      expect(said).toEqual([]);
    } finally {
      setAnnouncer(undefined);
    }
  });

  it("a call that isn't { steps } fails before anything runs, and says what act takes", async () => {
    const agent = createAgent();
    const onCheckedChange = rs.fn();
    render(<Switch text='Accept the terms' onCheckedChange={onCheckedChange} />);
    const step = { ref: 'Accept the terms', action: 'setChecked', args: [true] };
    const run = (input: unknown) => agent.act(input as { steps: AgentStep[] });
    const shape = 'act takes { "steps": [{ "ref": "…", "action": "…", "args": […] }] }';
    expect(await run(step)).toMatchObject({
      ok: false,
      steps: [],
      error: { step: 0, message: `${shape}, not a step on its own. No step ran.` },
    });
    expect((await run([step])).error?.message).toBe(
      `${shape}, not a list on its own. No step ran.`,
    );
    expect((await run({ actions: [] })).error?.message).toBe(
      `${shape}, not {"actions":[]}. No step ran.`,
    );
    expect((await run(null)).error?.message).toBe(`${shape}, not null. No step ran.`);
    expect((await run({ steps: [] })).error?.message).toBe(
      `${shape}, not {"steps":[]}. No step ran.`,
    );
    expect((await run({ steps: [step], dryRun: true })).error?.message).toBe(
      'act takes "steps" and nothing else, not "dryRun". No step ran.',
    );
    expect(onCheckedChange).not.toHaveBeenCalled();
  });

  it("a step with a key it doesn't take, or args that aren't a list, fails before any step runs", async () => {
    const agent = createAgent();
    const onCheckedChange = rs.fn();
    render(
      <>
        <Switch text='Accept the terms' onCheckedChange={onCheckedChange} />
        <Field label='Workspace name' defaultValue='Atlashh' />
      </>,
    );
    const step = { ref: 'Accept the terms', action: 'setChecked', args: [true] };
    const run = (...steps: unknown[]) => agent.act({ steps } as { steps: AgentStep[] });
    expect(
      await run(step, { ref: 'Workspace name', action: 'setValue', value: 'Atlas' }),
    ).toMatchObject({
      ok: false,
      steps: [],
      error: {
        step: 1,
        message:
          'steps[1] has "value", which a step doesn\'t take: a step is { "ref": "…", "action": "…", "args": […] }. A value goes in "args", like "args": ["Atlas"]. No step ran.',
      },
    });
    expect(
      (
        await run(step, {
          ref: 'Workspace name',
          action: 'setValue',
          args: ['Atlas'],
          note: 'rename',
        })
      ).error?.message,
    ).toBe(
      'steps[1] has "note", which a step doesn\'t take: a step is { "ref": "…", "action": "…", "args": […] }. No step ran.',
    );
    expect(
      (await run(step, { ref: 'Workspace name', action: 'setValue', args: 'Atlas' })).error
        ?.message,
    ).toBe('steps[1] takes "args" as a list, like "args": ["Atlas"], not "Atlas". No step ran.');
    expect((await run(step, null)).error?.message).toBe(
      'steps[1] is null, not { "ref": "…", "action": "…", "args": […] }. No step ran.',
    );
    expect((await run(step, { ref: 'Workspace name', action: 'setValue' })).error?.message).toBe(
      'setValue on "Workspace name" needs its value, as "args": [value]. No step ran.',
    );
    expect(onCheckedChange).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Workspace name')).toHaveProperty('value', 'Atlashh');
  });

  it("a number past a slider's range is refused, not clamped, and one off its steps fails the step", async () => {
    const agent = createAgent();
    render(
      <Slider.Root min={1} max={20} defaultValue={[12]}>
        <Slider.Control>
          <Slider.Thumb index={0} aria-label='Seats' />
        </Slider.Control>
      </Slider.Root>,
    );
    const set = (value: unknown) =>
      agent.act({ steps: [{ ref: 'Seats', action: 'setValue', args: [value] }] });
    const seats = () => agent.snapshot().find(component => component.label === 'Seats')?.value;
    expect((await set(25)).error?.message).toMatch(
      /^setValue on Seats \(c\d+\) takes a number from 1 to 20, not 25\.$/,
    );
    expect((await set('0')).error?.message).toMatch(/takes a number from 1 to 20, not 0\.$/);
    expect(seats()).toEqual([12]);
    // Ours: a slider holds a list, one number per thumb.
    expect((await set(2.5)).error?.message).toMatch(
      /^setValue on Seats \(c\d+\) took \[3\], not 2\.5: it moves in steps of 1\. It is \[3\] now\.$/,
    );
    expect(await set(2)).toMatchObject({ ok: true });
    expect(seats()).toEqual([2]);
    expect((await set(2.4)).error?.message).toMatch(
      /didn't take: it is still \[2\], and it moves in steps of 1\.$/,
    );
  });

  it("a range slider's numbers that moved fail the step too", async () => {
    const agent = createAgent();
    render(
      <Slider.Root min={0} max={10} defaultValue={[1, 9]}>
        <Slider.Control>
          <Slider.Thumb index={0} aria-label='Price' />
          <Slider.Thumb index={1} aria-label='Price' />
        </Slider.Control>
      </Slider.Root>,
    );
    const set = (value: number[]) =>
      agent.act({ steps: [{ ref: 'Price', action: 'setValue', args: [value] }] });
    expect((await set([2.4, 7.6])).error?.message).toMatch(
      /^setValue on Price \(c\d+\) took \[2,8\], not \[2\.4,7\.6\]: it moves in steps of 1\. It is \[2,8\] now\.$/,
    );
    expect(await set([3, 7])).toMatchObject({ ok: true });
    expect(agent.snapshot().find(component => component.label === 'Price')?.value).toEqual([3, 7]);
  });

  it('a private field a callback keeps as it is passes a right guess and a wrong one alike', async () => {
    const agent = createAgent();
    function Pin() {
      const [value, setValue] = useState('4821');
      const ref = useNativeField();
      const keep = () => setValue(value);
      return (
        <div data-agent-secret=''>
          <input aria-label='PIN' ref={ref} value={value} onChange={keep} />
        </div>
      );
    }
    render(<Pin />);
    const guess = (value: string) =>
      agent.act({ steps: [{ ref: 'PIN', action: 'setValue', args: [value] }] });
    const right = await guess('4821');
    const wrong = await guess('0000');
    expect(wrong).toEqual(right);
    expect(screen.getByLabelText('PIN')).toHaveProperty('value', '4821');
  });

  it('a set to the value a field already holds, or one it formats, takes', async () => {
    const agent = createAgent();
    function Code() {
      const ref = useNativeField();
      const keep = () => undefined;
      return <input aria-label='Code' ref={ref} value='ATLAS' onChange={keep} />;
    }
    render(<Code />);
    const outcome = await agent.act({
      steps: [{ ref: 'Code', action: 'setValue', args: ['atlas '] }],
    });
    expect(outcome.ok).toBe(true);
  });

  it('a number field with only a max says so', async () => {
    const agent = createAgent();
    render(
      <NumberInput.Root defaultValue={10} max={10}>
        <NumberInput.Input aria-label='Seats' />
      </NumberInput.Root>,
    );
    const outcome = await agent.act({ steps: [{ ref: 'Seats', action: 'setValue', args: [11] }] });
    expect(outcome.error?.message).toMatch(
      /^setValue on Seats \(c\d+\) takes a number of 10 or less, not 11\.$/,
    );
    expect(agent.snapshot().find(component => component.label === 'Seats')?.value).toBe(10);
  });

  it('a number is text to a field that holds text', async () => {
    const agent = createAgent();
    render(<Field label='Zip code' defaultValue='' />);
    const outcome = await agent.act({
      steps: [{ ref: 'Zip code', action: 'setValue', args: [94107] }],
    });
    expect(outcome.ok).toBe(true);
    expect(screen.getByLabelText('Zip code')).toHaveProperty('value', '94107');
  });

  it('the bridge carries its tools, for an agent that finds it on the page', () => {
    const agent = createAgent();
    expect(agent.tools.map(tool => tool.name)).toEqual(['act', 'query', 'snapshot']);
    expect(agent.tools[0]?.inputSchema).toMatchObject({
      required: ['steps'],
      additionalProperties: false,
    });
  });

  it('press takes a button whose words the text holds in order from its first, and refuses any other near miss', async () => {
    const agent = createAgent();
    const pressed: string[] = [];
    const onClick = (text: string) => {
      pressed.push(text);
    };
    render(<RowActions texts={['Edit', 'Mark paid', 'Archive']} onClick={onClick} />);
    await settle();
    const press = (text: string) =>
      agent.act({ steps: [{ ref: 'Noor Rahman', action: 'press', args: [text] }] });
    expect((await press('Mark as paid')).ok).toBe(true);
    expect((await press('Mark it paid now')).ok).toBe(true);
    expect(pressed).toEqual(['Mark paid', 'Mark paid']);
    for (const text of ['Paid mark', 'Do not mark paid', 'Archive order']) {
      expect((await press(text)).error?.message).toContain(`No button "${text}"`);
    }
    expect(pressed).toHaveLength(2);
  });

  it('a click is a press, and so is a value that names a button on a component with only buttons', async () => {
    const agent = createAgent();
    const pressed: string[] = [];
    const onClick = (text: string) => {
      pressed.push(text);
    };
    render(<RowActions texts={['Remove']} onClick={onClick} />);
    await settle();
    for (const action of ['click', 'setValue']) {
      const outcome = await agent.act({
        steps: [{ ref: 'Noor Rahman', action, args: ['Remove'] }],
      });
      expect(outcome.ok).toBe(true);
    }
    expect(pressed).toEqual(['Remove', 'Remove']);
  });
});

describe('agent query', () => {
  function Country({ label = 'Country', count }: { label?: string; count: number }) {
    const data = () =>
      Array.from({ length: count }, (_, index) => ({
        value: `${label.toLowerCase()}-${index + 1}`,
        label: `${label === 'Country' ? 'Country' : 'Zone'} ${index + 1}`,
      }));
    return (
      <Select.Root items={data}>
        <Select.Trigger aria-label={label} />
        <Select.Positioner>
          <Select.Content />
        </Select.Positioner>
      </Select.Root>
    );
  }

  it('from skips items, so a long list reads past its first 50', async () => {
    const agent = createAgent();
    render(<Country count={70} />);
    const [next] = (await agent.query({ within: 'Country', from: 10 })) as AgentComponent[];
    expect(next?.items?.[0]?.label).toBe('Country 11');
    expect(next?.items).toHaveLength(50);
    expect(next?.more).toBe(10);
    const [last] = (await agent.query({ within: 'Country', from: 50 })) as AgentComponent[];
    expect(last?.items?.map(item => item.label)).toEqual(
      Array.from({ length: 20 }, (_, index) => `Country ${index + 51}`),
    );
    expect(last && 'more' in last).toBe(false);
    const [matched] = (await agent.query({
      within: 'Country',
      text: 'Country 6',
      from: 1,
    })) as AgentComponent[];
    expect(matched?.items?.map(item => item.label)).toEqual(
      Array.from({ length: 10 }, (_, index) => `Country ${index + 60}`),
    );
  });

  it('from needs within and a count of items to skip', async () => {
    const agent = createAgent();
    render(<Country count={1} />);
    const error = {
      error:
        'from goes with within and counts the items to skip, like { "within": "Country", "from": 50 }.',
    };
    expect(await agent.query({ text: 'Country', from: 50 })).toEqual(error);
    expect(await agent.query({ within: 'Country', from: -1 })).toEqual(error);
    expect(await agent.query({ within: 'Country', from: 1.5 })).toEqual(error);
  });

  it('a list with more items than a snapshot lists says how many it has', async () => {
    const agent = createAgent();
    render(
      <>
        <Country label='Timezone' count={10} />
        <Country count={12} />
      </>,
    );
    const named = (label: string) =>
      agent.snapshot().find(component => component.label === label && !component.offPage);
    expect(named('Timezone')?.items).toHaveLength(10);
    expect('more' in (named('Timezone') ?? {})).toBe(false);
    expect('items' in (named('Country') ?? {})).toBe(false);
    expect(named('Country')?.more).toBe(12);
    const [country] = (await agent.query({ within: 'Country' })) as AgentComponent[];
    expect(country?.items).toHaveLength(12);
    expect(country && 'more' in country).toBe(false);
  });
});

describe('agent rows', () => {
  it("an expect step checks a row's text and a checked state", async () => {
    const agent = createAgent();
    render(
      <ul>
        <li>
          <span>Priya Shah Admin</span>
          <Checkbox.Root>
            <Checkbox.Control />
            <Checkbox.Input aria-label='Select' />
          </Checkbox.Root>
        </li>
      </ul>,
    );
    const outcome = await agent.act({
      steps: [
        { ref: 'Priya Shah', action: 'expect', args: ['Admin'] },
        { ref: 'Priya Shah', action: 'expect', args: [false] },
        { ref: 'Priya Shah', action: 'expect', args: ['Member'] },
      ],
    });
    expect(outcome.steps).toHaveLength(2);
    expect(outcome.error?.message).toMatch(
      /^Select \(c\d+\) is "Priya Shah Admin", not "Member"\. The steps before this one stay done\.$/,
    );
  });
});

describe('agent rows, pressed', () => {
  it("a row's text is whole on its first component and brief on the next, and a press with the row's name and a button's text is on that button", async () => {
    const agent = createAgent();
    const about =
      '1042 Walnut standing desk, 160 by 80 cm, oiled finish, shipped from Leeds on 2026-12-04 by freight, assembly and removal of the old desk included, $912';
    const pressed: string[] = [];
    const onNotes = () => pressed.push('Notes (2)');
    const onRefund = () => pressed.push('Refund 1042');
    render(
      <ul>
        <li>
          {about}
          <Button.Root onClick={onNotes}>Notes (2)</Button.Root>
          <Button.Root onClick={onRefund}>Refund 1042</Button.Root>
        </li>
      </ul>,
    );
    const shown = agent.snapshot().filter(component => !component.offPage);
    expect(shown.map(component => component.row)).toEqual([
      `${about} Refund 1042`,
      `${about} Notes (2)`.slice(0, 80),
    ]);
    expect(
      await agent.act({ steps: [{ ref: '1042', action: 'press', args: ['Notes'] }] }),
    ).toMatchObject({ ok: true });
    expect(pressed).toEqual(['Notes (2)']);
    const both = await agent.act({ steps: [{ ref: '1042', action: 'press' }] });
    expect(both.error?.message).toContain('"1042" names 2 components');
    expect(await agent.act({ steps: [{ ref: 'Refund 1042', action: 'press' }] })).toMatchObject({
      ok: true,
    });
    expect(pressed).toEqual(['Notes (2)', 'Refund 1042']);
  });
});

describe('agent act behind a closed tab or section', () => {
  it('a step finds its component on another tab, selects the tab and says what came with it', async () => {
    const agent = createAgent();
    const { tab, saved } = mountSettings();
    const outcome = await agent.act({ steps: [check('Invite only')] });
    expect(outcome).toMatchObject({
      ok: true,
      steps: [
        {
          changes: [
            { component: 'tabs', key: 'value', value: 'members' },
            { label: 'Invite only', key: 'checked', value: true },
          ],
        },
      ],
    });
    expect(tab()).toBe('members');
    expect(saved.invite).toBe(true);
    expect(outcome.appeared.map(component => component.label)).toContain('Invite only');
    expect(outcome.steps[0]?.gone).toHaveLength(1);
  });

  it('a step finds its component in a closed section of another tab', async () => {
    const agent = createAgent();
    const { tab, saved, channels } = mountSettings();
    const outcome = await agent.act({ steps: [check('Public project'), check('Weekly digest')] });
    expect(outcome.ok).toBe(true);
    expect(tab()).toBe('notifications');
    expect(channels()).toEqual(['email']);
    expect(saved).toEqual({ public: true, 'email-digest': true });
  });

  it('a name two sections behind a tab share is refused, and the page goes back', async () => {
    const agent = createAgent();
    const { tab, saved } = mountSettings();
    const outcome = await agent.act({ steps: [check('Deploy failures')] });
    expect(outcome.error?.message).toBe(
      '"Deploy failures" is in 2 closed sections: Notifications > Email, Notifications > Slack. Put the one you mean first, like "Email > Deploy failures".',
    );
    expect(tab()).toBe('general');
    expect(saved).toEqual({});
  });

  it('a section before the name picks between look-alikes, by the words it shares with where each is', async () => {
    const agent = createAgent();
    const { saved, channels } = mountSettings();
    const missing = await agent.act({ steps: [check('Billing > Deploy failures')] });
    expect(missing.error?.message).toBe(
      'No "Deploy failures" in a section or tab named like "Billing". Behind what is closed: Members: Invite only. Notifications > Email: Deploy failures, Weekly digest. Notifications > Slack: Deploy failures.',
    );
    expect(await agent.act({ steps: [check('Slack > Deploy failures')] })).toMatchObject({
      ok: true,
    });
    expect(saved).toEqual({ 'slack-deploys': true });
    expect(
      await agent.act({ steps: [check('Email notifications > Deploy failures')] }),
    ).toMatchObject({ ok: true });
    expect(saved).toEqual({ 'slack-deploys': true, 'email-deploys': true });
    expect(channels()).toEqual(['email']);
  });

  it('a place that only half fits is refused, with what each closed place holds', async () => {
    const agent = createAgent();
    const { saved, tab } = mountSettings();
    const outcome = await agent.act({ steps: [check('Slack notifications > Weekly digest')] });
    expect(outcome.error?.message).toBe(
      'No "Weekly digest" in a section or tab named like "Slack notifications". Behind what is closed: Members: Invite only. Notifications > Email: Deploy failures, Weekly digest. Notifications > Slack: Deploy failures.',
    );
    expect(saved).toEqual({});
    expect(tab()).toBe('general');
  });

  it('a wrong guess says what the closed tabs and sections hold, so the steps after it can be fixed with it', async () => {
    const agent = createAgent();
    const { tab, moves } = mountSettings();
    const outcome = await agent.act({
      steps: [
        { ref: 'Settings', action: 'setValue', args: ['Billing'] },
        check('Email > Weekly summary'),
      ],
    });
    expect(outcome.error?.message).toMatch(
      /^No item "Billing" in Settings \(c\d+\)\. Its items: General, Members, Notifications\. Behind what is closed: Members: Invite only\. Notifications > Email: Deploy failures, Weekly digest\. Notifications > Slack: Deploy failures\. Send it again with the step after it, 2 steps in one call\.$/,
    );
    expect(tab()).toBe('general');
    const looks = moves.length;
    const refused = await agent.act({
      steps: [check('Public project'), { ref: 'Public project', action: 'press' }],
    });
    expect(refused.error?.message).not.toContain('Behind what is closed');
    expect(moves).toHaveLength(looks);
  });

  it('a closed query reads what the other tabs and closed sections hold, and goes back', async () => {
    const agent = createAgent();
    const { tab, saved } = mountSettings();
    saved['email-digest'] = true;
    const read = (components: unknown) =>
      (components as AgentComponent[])
        .filter(
          component =>
            component.component === 'checkbox' && (!component.offPage || component.section),
        )
        .map(
          ({ label, section, checked, offPage }) =>
            `${offPage ? `${section} > ` : ''}${label}: ${checked}`,
        );
    expect(read(await agent.query({ closed: true }))).toEqual([
      'Public project: false',
      'Members > Invite only: false',
      'Notifications > Email > Deploy failures: false',
      'Notifications > Email > Weekly digest: true',
      'Notifications > Slack > Deploy failures: false',
    ]);
    expect(tab()).toBe('general');
    expect(read(await agent.query({ text: 'deploy failures', closed: true }))).toEqual([
      'Notifications > Email > Deploy failures: false',
      'Notifications > Slack > Deploy failures: false',
    ]);
    // Without it, a query opens nothing.
    expect(read(await agent.query({ text: 'Invite only' }))).toEqual([
      'Members > Invite only: false',
    ]);
    const listed = await agent.query({ text: 'Weekly digest' });
    expect(listed).toMatchObject([{ offPage: true, actions: [] }]);
  });

  it("a closed query asks allow before each look, and a browser agent's asks registerTools' allow too", async () => {
    const asked: string[] = [];
    const agent = createAgent({
      allow: step => {
        asked.push(`${step.action} ${step.args[0]}`);
        return step.args[0] !== 'members';
      },
    });
    mountSettings();
    const labels = async (components: unknown) =>
      ((await components) as AgentComponent[]).flatMap(component =>
        component.actions.length ? (component.label ?? []) : [],
      );
    expect(await labels(agent.query({ closed: true }))).toEqual([
      'Settings',
      'Public project',
      'Deploy failures',
      'Weekly digest',
      'Deploy failures',
    ]);
    expect(asked).toEqual([
      'setValue members',
      'setValue notifications',
      'open email',
      'open slack',
    ]);
    const tools = new Map<string, { execute: (input: object) => unknown }>();
    const registerTool = async (tool: { name: string; execute: (input: object) => unknown }) => {
      tools.set(tool.name, tool);
    };
    Object.assign(document, { modelContext: { registerTool } });
    try {
      const remove = registerTools(agent, {
        allow: step => step.args[0] !== 'notifications',
      });
      expect(await labels(tools.get('query')?.execute({ closed: true }))).toEqual([
        'Settings',
        'Public project',
      ]);
      remove();
    } finally {
      Reflect.deleteProperty(document, 'modelContext');
    }
  });

  it('a name with its tab or section in front and no > finds the component there', async () => {
    const agent = createAgent();
    const { tab, saved, moves, channels } = mountSettings();
    expect(await agent.act({ steps: [check('Members invite only')] })).toMatchObject({ ok: true });
    expect(tab()).toBe('members');
    expect(await agent.act({ steps: [check('Slack deploy failures')] })).toMatchObject({
      ok: true,
    });
    expect(channels()).toEqual(['slack']);
    const looks = moves.length;
    expect(await agent.act({ steps: [check('Slack Deploy failures', false)] })).toMatchObject({
      ok: true,
    });
    expect(saved).toEqual({ invite: true, 'slack-deploys': false });
    expect(moves.slice(looks)).toEqual([]);
    const missing = await agent.act({ steps: [check('Billing deploy failures')] });
    expect(missing.error?.message).toContain('No component "Billing deploy failures" on the page.');
  });

  it('snapshot ends by naming the closed tabs and sections, which act reaches', async () => {
    const agent = createAgent();
    mountSettings();
    expect(agent.snapshot().at(-1)).toMatchObject({
      ref: 'closed',
      component: 'closed',
      closed: ['Members', 'Notifications'],
      actions: [],
    });
    await agent.act({ steps: [{ ref: 'Notifications', action: 'press' }] });
    expect(agent.snapshot().at(-1)?.closed).toEqual(['General', 'Members', 'Email', 'Slack']);
  });

  it('snapshot has no closed entry on a page with nothing closed', () => {
    const agent = createAgent();
    render(<Switch text='Accept the terms' />);
    expect(agent.snapshot().map(component => component.ref)).not.toContain('closed');
  });

  it('a closed query whose look nobody answers says so and leaves the page as it was', async () => {
    const agent = createAgent({
      timeout: 50,
      allow: () => new Promise<boolean>(() => undefined),
    });
    const { tab } = mountSettings();
    expect(await agent.query({ closed: true })).toEqual({
      error: expect.stringMatching(
        /^No answer to setValue on c\d+ in 50 ms, so it didn't run\. The page asks before an agent's step and nobody answered: tell the person what you could and couldn't do before trying again\. What is closed wasn't read\.$/,
      ),
    });
    expect(tab()).toBe('general');
    // The next call isn't held up.
    expect(await agent.query({ text: 'Public project' })).toMatchObject([
      { label: 'Public project' },
    ]);
  });

  it("a wrong guess still fails as a step when the look for what is closed isn't answered", async () => {
    const agent = createAgent({
      timeout: 50,
      allow: step => (step.args[0] === 'members' ? new Promise<boolean>(() => undefined) : true),
    });
    const { tab } = mountSettings();
    const outcome = await agent.act({
      steps: [{ ref: 'Settings', action: 'setValue', args: ['Billing'] }],
    });
    expect(outcome.ok).toBe(false);
    expect(outcome.error?.message).toMatch(
      /^No item "Billing" in Settings \(c\d+\)\. Its items: General, Members, Notifications\./,
    );
    expect(tab()).toBe('general');
  });

  it("a browser agent's call that is cancelled or throws gets an error it can read", async () => {
    const agent = createAgent();
    const { tab } = mountSettings();
    const tools = new Map<string, { execute: (input: object, context?: object) => unknown }>();
    const registerTool = async (tool: {
      name: string;
      execute: (input: object, context?: object) => unknown;
    }) => {
      tools.set(tool.name, tool);
    };
    Object.assign(document, { modelContext: { registerTool } });
    try {
      const remove = registerTools(agent, {
        allow: step => (step.args[0] === 'members' ? new Promise<boolean>(() => undefined) : true),
      });
      const stop = new AbortController();
      const cancelled = tools.get('query')?.execute({ closed: true }, { signal: stop.signal });
      await Promise.resolve();
      stop.abort();
      expect(await cancelled).toEqual({
        error: expect.stringMatching(
          /^setValue on c\d+ was cancelled\. What is closed wasn't read\.$/,
        ),
      });
      expect(tab()).toBe('general');
      // A value JSON can't hold makes the call itself throw.
      expect(
        await tools.get('act')?.execute({
          steps: [{ ref: 'Public project', action: 'press', extra: 1n }],
        }),
      ).toEqual({ ok: false, error: { step: 0, message: expect.any(String) } });
      remove();
    } finally {
      Reflect.deleteProperty(document, 'modelContext');
    }
  });

  it('a listing of the whole page shows three rows of each closed place and counts the rest, and text finds them all', async () => {
    const agent = createAgent();
    mountSettings({ members: 5 });
    const rows = (components: unknown) =>
      (components as AgentComponent[]).flatMap(({ row, section }) =>
        section === 'Members' && row ? row : [],
      );
    const listed = (await agent.query({ closed: true })) as AgentComponent[];
    expect(rows(listed)).toEqual(['Member 1 Admin', 'Member 2 Admin', 'Member 3 Admin']);
    expect(listed.at(-1)).toMatchObject({ ref: 'more', more: 2 });
    expect(rows(await agent.query({ text: 'Member', closed: true }))).toEqual([
      'Member 1 Admin',
      'Member 2 Admin',
      'Member 3 Admin',
      'Member 4 Admin',
      'Member 5 Admin',
    ]);
  });

  it('a listing of one kind shows every row of a closed place', async () => {
    const agent = createAgent();
    mountSettings({ members: 5 });
    const listed = (await agent.query({ kind: 'checkbox', closed: true })) as AgentComponent[];
    const rows = listed.flatMap(({ section, row }) => (section === 'Members' && row ? row : []));
    expect(new Set(rows).size).toBe(5);
    expect(listed.at(-1)).not.toMatchObject({ ref: 'more' });
  });

  it("two controls on one row count as one of a closed place's three rows", async () => {
    const agent = createAgent();
    mountSettings({ members: 5, removable: true });
    const listed = (await agent.query({ closed: true })) as AgentComponent[];
    const rows = (label: string) =>
      listed.flatMap(component =>
        component.label === label && component.row?.includes('Member') ? component.row : [],
      );
    expect(rows('Remove')).toEqual(['Member 1 Admin', 'Member 2 Admin', 'Member 3 Admin']);
    expect(rows('Select').filter(row => row.endsWith('Remove'))).toEqual([
      'Member 1 Admin Remove',
      'Member 2 Admin Remove',
      'Member 3 Admin Remove',
    ]);
    expect(listed.at(-1)).toMatchObject({ ref: 'more', more: 2 });
  });

  it('a long list of what left the page stops at ten and counts the rest', async () => {
    const agent = createAgent();
    mountSettings({ members: 12 });
    await agent.act({ steps: [{ ref: 'Members', action: 'press' }] });
    const outcome = await agent.act({ steps: [{ ref: 'General', action: 'press' }] });
    expect(outcome.steps[0]?.gone).toHaveLength(11);
    expect(outcome.steps[0]?.gone?.at(-1)).toBe('and 3 more');
  });

  it('a set with no value, or a call with no steps, fails', async () => {
    const agent = createAgent();
    const { saved } = mountSettings();
    const unset = await agent.act({ steps: [{ ref: 'Public project', action: 'setChecked' }] });
    expect(unset.error?.message).toMatch(
      /^setChecked on "Public project" needs its value, as "args": \[value\]\. No step ran\.$/,
    );
    expect(saved).toEqual({});
    const empty = await agent.act({} as { steps: AgentStep[] });
    expect(empty).toMatchObject({ ok: false, error: { step: 0 } });
  });

  it('look-alikes in two sections keep their own refs, and say their section', async () => {
    const agent = createAgent();
    mountSettings({ multiple: true });
    const outcome = await agent.act({
      steps: [check('Email > Deploy failures'), { ref: 'Slack', action: 'open' }],
    });
    expect(outcome.ok).toBe(true);
    const alike = agent
      .snapshot()
      .filter(component => component.label === 'Deploy failures' && !component.offPage);
    expect(alike.map(component => component.section)).toEqual([
      'Notifications > Email',
      'Notifications > Slack',
    ]);
    const [email, slack] = alike as [AgentComponent, AgentComponent];
    expect(email.ref).not.toBe(slack.ref);
    expect(outcome.values).toMatchObject({
      [`${email.ref} Email > Deploy failures`]: true,
      [`${slack.ref} Slack > Deploy failures`]: false,
    });
    const both = await agent.act({ steps: [check('Deploy failures', false)] });
    expect(both.error?.message).toContain(
      `"Deploy failures" names 2 components: ${email.ref} Deploy failures (in Email), ${slack.ref} Deploy failures (in Slack). Use a ref, or put its section first, like "Email > Deploy failures".`,
    );
  });

  it("a row whose text holds a place and a name doesn't take the step for them", async () => {
    const agent = createAgent();
    const onCheckedChange = rs.fn();
    const page: Settings = { saved: {}, moves: [] };
    render(
      <>
        <SettingsPage page={page} />
        <ul>
          <li>
            Email Deploy failures
            <Switch text='Admin' onCheckedChange={onCheckedChange} />
          </li>
        </ul>
      </>,
    );
    expect(agent.snapshot().find(({ label }) => label === 'Admin')?.row).toBe(
      'Email Deploy failures',
    );
    const outcome = await agent.act({ steps: [check('Email > Deploy failures')] });
    expect(outcome.ok).toBe(true);
    expect(onCheckedChange).not.toHaveBeenCalled();
    expect(page.saved['email-deploys']).toBe(true);
  });

  it('a step that names a tab or a section and gives no value means that one', async () => {
    const agent = createAgent();
    const { tab, channels } = mountSettings();
    const outcome = await agent.act({
      steps: [
        { ref: 'Notifications', action: 'press' },
        { ref: 'Email', action: 'open' },
      ],
    });
    expect(outcome.ok).toBe(true);
    expect(tab()).toBe('notifications');
    expect(channels()).toEqual(['email']);
    expect(
      await agent.act({ steps: [{ ref: 'accordion', action: 'press', args: ['Slack'] }] }),
    ).toMatchObject({ ok: true });
    expect(channels()).toEqual(['slack']);
    const unnamed = await agent.act({ steps: [{ ref: 'accordion', action: 'open' }] });
    expect(unnamed.error?.message).toMatch(
      /^open on accordion \(c\d+\) takes one of its items: Email, Slack\.$/,
    );
    expect(channels()).toEqual(['slack']);
  });

  it("values keep a field its framework hasn't let go of yet", async () => {
    const agent = createAgent();
    function Page() {
      const [news, setNews] = useState(true);
      const leave = () => setNews(false);
      return (
        <>
          {news && <Switch text='Newsletter' defaultChecked />}
          <Switch text='Accept the terms' onCheckedChange={leave} />
        </>
      );
    }
    render(<Page />);
    const outcome = await agent.act({ steps: [check('Accept the terms')] });
    expect(Object.entries(outcome.values)).toContainEqual([
      expect.stringMatching(/^c\d+ Newsletter$/),
      true,
    ]);
  });

  it("a section isn't named by a heading inside data-agent-hidden, and one that holds some names it with its other text", async () => {
    const agent = createAgent();
    render(
      <div>
        <h3 id='plan' data-agent-hidden=''>
          Canary plan
        </h3>
        <div role='group' aria-labelledby='plan'>
          <Switch text='Deploy failures' />
        </div>
        <h3 id='chat'>
          Slack <span data-agent-hidden=''>for Canary</span>
        </h3>
        <div role='group' aria-labelledby='chat'>
          <Switch text='Deploy failures' />
        </div>
        <h3 id='mail'>Email</h3>
        <div role='group' aria-labelledby='mail'>
          <Switch text='Deploy failures' />
        </div>
      </div>,
    );
    const page = agent.snapshot().filter(component => !component.offPage);
    expect(page.map(component => component.section)).toEqual([undefined, 'Slack', 'Email']);
    const outcome = await agent.act({ steps: [check('Email > Deploy failures')] });
    expect(outcome.ok).toBe(true);
    expect(JSON.stringify([page, outcome])).not.toContain('Canary');
  });

  it("a component isn't named by text inside data-agent-hidden", async () => {
    const agent = createAgent();
    render(
      <div>
        <h3 id='owner' data-agent-hidden=''>
          Canary owner
        </h3>
        <h3 id='alerts'>
          Alerts <span data-agent-hidden=''>for Canary</span>
        </h3>
        <Checkbox.Root>
          <Checkbox.Input aria-labelledby='owner' />
        </Checkbox.Root>
        <Checkbox.Root>
          <Checkbox.Input aria-labelledby='alerts' />
        </Checkbox.Root>
        <Checkbox.Root>
          <Checkbox.Label>
            Deploys <span data-agent-hidden=''>at Canary</span>
          </Checkbox.Label>
          <Checkbox.Input />
        </Checkbox.Root>
        <Checkbox.Root>
          <Checkbox.Input aria-label='Digest' />
          <span data-agent-hidden=''>Canary</span>
        </Checkbox.Root>
      </div>,
    );
    const page = agent.snapshot().filter(component => !component.offPage);
    expect(page.map(component => component.label)).toEqual([
      undefined,
      'Alerts',
      'Deploys',
      'Digest',
    ]);
    const outcome = await agent.act({ steps: [check('Nowhere')] });
    expect(outcome.ok).toBe(false);
    expect(JSON.stringify([page, await agent.query({ kind: 'checkbox' }), outcome])).not.toContain(
      'Canary',
    );
  });

  it("what a field holds, or what hidden takes off the page, is never read as a name or as a row's text", async () => {
    const agent = createAgent();
    render(
      <div>
        <Checkbox.Root>
          <Checkbox.Label>
            Plan <span data-agent-hidden=''>for Canary</span>
            <span hidden>zq7canary</span>
            <select defaultValue='zq7canary'>
              <option>zq7canary</option>
            </select>
          </Checkbox.Label>
          <Checkbox.Input />
        </Checkbox.Root>
        <ul>
          <li>
            Jane <span hidden>zq7canary</span>
            <textarea data-agent-secret='' defaultValue='zq7canary' />
            <Checkbox.Root>
              <Checkbox.Input aria-label='Select' />
            </Checkbox.Root>
          </li>
        </ul>
      </div>,
    );
    const page = agent.snapshot().filter(component => !component.offPage);
    expect(page.map(component => [component.label, component.row])).toEqual([
      ['Plan', undefined],
      ['Select', 'Jane'],
    ]);
    const outcome = await agent.act({ steps: [check('Nowhere')] });
    expect(JSON.stringify([page, await agent.query({ kind: 'checkbox' }), outcome])).not.toMatch(
      /canary/i,
    );
  });

  it("a field that was never shown isn't in a call's values, on a failed call either", async () => {
    const agent = createAgent();
    function Page({ codes }: { codes: boolean }) {
      return (
        <>
          <Switch text='Accept the terms' />
          {codes && (
            <>
              <div hidden>
                <Field label='Promo code hidden' defaultValue='zq7canary' />
              </div>
              <div aria-hidden='true'>
                <Field label='Promo code aria-hidden' defaultValue='zq7canary' />
              </div>
            </>
          )}
        </>
      );
    }
    const view = render(<Page codes />);
    const done = await agent.act({ steps: [check('Accept the terms')] });
    expect(done.ok).toBe(true);
    const failed = await agent.act({ steps: [check('Nowhere')] });
    expect(failed.ok).toBe(false);
    // Gone from the page, they aren't remembered either.
    view.rerender(<Page codes={false} />);
    const after = await agent.act({ steps: [check('Accept the terms', false)] });
    expect(JSON.stringify([done, failed, after, agent.snapshot()])).not.toMatch(
      /zq7canary|Promo code/,
    );
  });

  it('a failed step says the steps before it stay done and what to send again', async () => {
    const agent = createAgent();
    const { saved } = mountSettings();
    const outcome = await agent.act({
      steps: [
        check('Public project'),
        check('Nothing by this name'),
        check('Invite only'),
        check('Weekly digest'),
      ],
    });
    expect(outcome.error).toMatchObject({
      step: 1,
      message: expect.stringMatching(
        / The steps before this one stay done\. Send it again with the 2 steps after it, 3 steps in one call\.$/,
      ),
    });
    expect(outcome.error?.message).toContain('Behind what is closed: Members');
    expect(outcome.error?.message).not.toContain('which a step can open first');
    expect(saved).toEqual({ public: true });
  });

  it('allow is asked before each tab or section opens to look, and a no keeps it closed', async () => {
    const asked: string[] = [];
    const agent = createAgent({
      allow: step => {
        asked.push(`${step.action} ${step.args[0]}`);
        return step.args[0] !== 'notifications';
      },
    });
    const { tab, moves } = mountSettings();
    const outcome = await agent.act({ steps: [check('Weekly digest')] });
    expect(outcome.error?.message).toMatch(
      /^No component "Weekly digest" on the page\. .* It may be behind one of these, which a step can open first: Settings \(c\d+\): Members, Notifications\. Behind what is closed: Members: Invite only\.$/,
    );
    expect(asked).toEqual(['setValue members', 'setValue notifications']);
    expect(moves).toEqual(['settings members', 'settings general']);
    expect(tab()).toBe('general');
  });

  it('a tab its parent selects a moment later is still looked behind', async () => {
    const agent = createAgent();
    const { tab, saved } = mountSettings({ held: true });
    const outcome = await agent.act({ steps: [check('Invite only')] });
    expect(outcome.ok).toBe(true);
    expect(tab()).toBe('members');
    expect(saved).toEqual({ invite: true });
  });

  it('a tab its parent selects a moment later is back before the next one opens', async () => {
    const agent = createAgent();
    const { tab, moves } = mountSettings({ held: true });
    const outcome = await agent.act({ steps: [check('Nowhere')] });
    expect(outcome.ok).toBe(false);
    await act(() => new Promise(resolve => setTimeout(resolve, 300)));
    expect(moves).toEqual([
      'settings members',
      'settings general',
      'settings notifications',
      'channels email',
      'channels none',
      'channels slack',
      'channels none',
      'settings general',
    ]);
    expect(tab()).toBe('general');
  });

  it("a tab inside data-agent-confirm isn't opened to look, and a step on it needs a person", async () => {
    const asked: string[] = [];
    const { moves } = mountSettings();
    screen
      .getByTestId('tab-members')
      .setAttribute('data-agent-confirm', 'Shows who is on the project');
    const outcome = await createAgent().act({ steps: [check('Invite only')] });
    expect(outcome.ok).toBe(false);
    const guarded = createAgent({
      allow: step => {
        asked.push(`${step.action} ${step.args[0]}`);
        return true;
      },
    });
    await guarded.act({ steps: [check('Invite only')] });
    await guarded.query({ closed: true });
    expect(asked).not.toContain('setValue members');
    expect(moves).not.toContain('settings members');
    const named = await createAgent().act({
      steps: [{ ref: 'Settings', action: 'setValue', args: ['Members'] }],
    });
    expect(named.error?.message).toMatch(/^Needs a person: "Shows who is on the project"\./);
    expect(moves).not.toContain('settings members');
  });

  it('a look that allow stops part way puts the tab back', async () => {
    const { tab, moves } = mountSettings();
    const agent = createAgent({
      allow: step => {
        if (step.component === 'accordion') {
          throw new Error('Nobody answered');
        }
        return true;
      },
    });
    const outcome = await agent.act({ steps: [check('Nowhere')] });
    expect(outcome.ok).toBe(false);
    expect(moves).toContain('settings notifications');
    expect(tab()).toBe('general');
  });

  it("a disabled tab isn't opened to look", async () => {
    const agent = createAgent();
    const { moves } = mountSettings({ disabledTab: 'members' });
    const outcome = await agent.act({ steps: [check('Invite only')] });
    expect(outcome.ok).toBe(false);
    expect(moves).not.toContain('settings members');
  });

  it('sections open to look before tabs do, and tabs stay when a section has it', async () => {
    const agent = createAgent();
    const { moves } = mountSettings();
    await agent.act({ steps: [{ ref: 'Notifications', action: 'press' }] });
    moves.length = 0;
    const outcome = await agent.act({ steps: [check('Weekly digest')] });
    expect(outcome.ok).toBe(true);
    expect(moves).toEqual([
      'channels email',
      'channels none',
      'channels slack',
      'channels none',
      'channels email',
    ]);
  });

  it('a name the page has twice is refused without opening anything', async () => {
    const agent = createAgent();
    const page: Settings = { saved: {}, moves: [] };
    render(
      <>
        <SettingsPage page={page} />
        <Switch text='Public project' />
      </>,
    );
    const outcome = await agent.act({ steps: [check('Public project')] });
    expect(outcome.error?.message).toMatch(/^"Public project" names 2 components/);
    expect(page.moves).toEqual([]);
  });

  it("a section and a collapsible inside data-agent-confirm aren't opened to look, and a step on one needs a person", async () => {
    const page: Settings = { saved: {}, moves: [] };
    const saved: Record<string, boolean> = {};
    render(
      <>
        <SettingsPage page={page} />
        <Orders saved={saved} />
      </>,
    );
    const agent = createAgent();
    await agent.act({ steps: [{ ref: 'Notifications', action: 'press' }] });
    screen
      .getByTestId('section-email')
      .setAttribute('data-agent-confirm', 'Shows the email settings');
    screen.getByTestId('more').setAttribute('data-agent-confirm', 'Shows the gift options');
    const section = await agent.act({ steps: [{ ref: 'Email', action: 'open' }] });
    expect(section.error?.message).toMatch(/^Needs a person: "Shows the email settings"\./);
    // Ours: the one-item Accordion opens its section by name.
    const options = await agent.act({
      steps: [{ ref: 'More options', action: 'open', args: ['More options'] }],
    });
    expect(options.error?.message).toMatch(/^Needs a person: "Shows the gift options"\./);
    expect((await agent.act({ steps: [check('Gift wrap')] })).ok).toBe(false);
    expect(page.moves).toContain('channels slack');
    expect(page.moves).not.toContain('channels email');
    expect(screen.getByTestId('more').getAttribute('aria-expanded')).toBe('false');
  });

  it('a step finds its component on another page of a pagination and goes there', async () => {
    const agent = createAgent();
    const { page, saved } = mountOrders();
    const outcome = await agent.act({ steps: [check('Order 3')] });
    expect(outcome).toMatchObject({
      ok: true,
      steps: [
        {
          changes: [
            { label: 'Order 3', key: 'checked', value: true },
            { component: 'pagination', key: 'page', value: 3 },
          ],
        },
      ],
    });
    expect(page()).toBe('Order 3');
    expect(saved['order-3']).toBe(true);
  });

  it('a step finds its component in a closed collapsible and opens it', async () => {
    const agent = createAgent();
    const { more, saved } = mountOrders();
    const outcome = await agent.act({ steps: [check('Gift wrap')] });
    expect(outcome.ok).toBe(true);
    expect(more()).toBe(true);
    expect(saved.gift).toBe(true);
  });

  it('a wrong guess says what the other pages and a closed collapsible hold, and the page goes back', async () => {
    const agent = createAgent();
    const { page, more } = mountOrders();
    const outcome = await agent.act({ steps: [check('Order 9')] });
    expect(outcome.error?.message).toMatch(
      /^No component "Order 9" on the page\. Its labels: Order 1, Pages, More options\. Behind what is closed: More options: Gift wrap\. page 2: Order 2\. page 3: Order 3\.$/,
    );
    expect(page()).toBe('Order 1');
    expect(more()).toBe(false);
  });

  it("what one step's look found is not said again by a later step that looks nowhere", async () => {
    const agent = createAgent();
    const { page } = mountOrders();
    const outcome = await agent.act({
      steps: [check('Order 2'), { ref: 'Order 2', action: 'press' }],
    });
    expect(page()).toBe('Order 2');
    expect(outcome.error?.step).toBe(1);
    expect(outcome.error?.message).not.toContain('Behind what is closed');
  });

  it('a press that names a button and no component presses it in the popup that is open', async () => {
    const agent = createAgent();
    const saved: Record<string, boolean> = {};
    const pressed: string[] = [];
    const onClick = (text: string) => pressed.push(text);
    render(
      <>
        <div inert>
          <Orders saved={saved} />
        </div>
        <RowActions texts={['Cancel', 'Apply']} onClick={onClick} />
      </>,
    );
    await settle();
    const outcome = await agent.act({ steps: [{ ref: 'Apply', action: 'press' }] });
    expect(outcome).toMatchObject({ ok: true, steps: [{ result: 'Pressed "Apply".' }] });
    expect(pressed).toEqual(['Apply']);
    const missing = await agent.act({ steps: [{ ref: 'Discard', action: 'press' }] });
    expect(missing.error?.message).toContain('No component "Discard"');
  });

  it('an open popover says its own text beside its buttons, up to a limit', async () => {
    const agent = createAgent();
    render(
      <Popover.Root defaultOpen>
        <Popover.Positioner>
          <Popover.Content aria-label='Order details' data-testid='details'>
            <p>Ships in two days.</p>
            <ul>
              <li>Gift wrap included</li>
            </ul>
            <button type='button'>Close</button>
          </Popover.Content>
        </Popover.Positioner>
      </Popover.Root>,
    );
    await settle();
    const shown = () => agent.snapshot().find(component => component.label === 'Order details');
    expect(shown()).toMatchObject({
      text: ['Ships in two days. Gift wrap included'],
      buttons: ['Close'],
    });
    const said = screen.getByTestId('details').querySelector('p') as HTMLElement;
    said.textContent = 'word '.repeat(400);
    expect(shown()?.text?.[0]).toHaveLength(1501);
  });

  // Ours: a Field around a password input stands in for upstream's password input.
  it("an open popover's text leaves out what a private field or region inside it says", async () => {
    const agent = createAgent();
    render(
      <Popover.Root defaultOpen>
        <Popover.Positioner>
          <Popover.Content aria-label='Reset password'>
            <p>Choose a new password.</p>
            <div data-agent-secret>
              <p>Recovery code 4821</p>
            </div>
            <FieldRoot invalid>
              <Label>New password</Label>
              <Field label='New password' type='password' />
              <ErrorText>hunter2 is too short</ErrorText>
            </FieldRoot>
          </Popover.Content>
        </Popover.Positioner>
      </Popover.Root>,
    );
    await settle();
    const shown = agent.snapshot().find(component => component.label === 'Reset password');
    expect(shown?.text).toEqual(['Choose a new password.']);
  });

  it('a name the page lacks under an open modal says what is open over it, with its buttons', async () => {
    const agent = createAgent();
    const saved: Record<string, boolean> = {};
    render(
      <>
        <div inert>
          <Orders saved={saved} />
        </div>
        <Popover.Root defaultOpen>
          <Popover.Positioner>
            <Popover.Content aria-label='Edit order'>
              <button type='button'>Apply</button>
            </Popover.Content>
          </Popover.Positioner>
        </Popover.Root>
      </>,
    );
    await settle();
    const outcome = await agent.act({ steps: [check('Order 3')] });
    expect(outcome.error?.message).toMatch(
      /Edit order \(c\d+\) is open over the rest of the page, with the buttons Apply: finish it or close it before a step on what it covers\.$/,
    );
  });

  it('a name can put a component around it first, by its label or its kind', async () => {
    const agent = createAgent();
    const saved: Record<string, boolean> = {};
    render(
      <>
        <Orders saved={saved} />
        <Popover.Root defaultOpen>
          <Popover.Positioner>
            <Popover.Content aria-label='Edit order'>
              <Saved id='priority' text='Priority' saved={saved} />
            </Popover.Content>
          </Popover.Positioner>
        </Popover.Root>
      </>,
    );
    await settle();
    const byKind = await agent.act({ steps: [check('popover > Priority')] });
    expect(byKind.ok).toBe(true);
    expect(saved.priority).toBe(true);
    const byLabel = await agent.act({ steps: [check('Edit order > Priority', false)] });
    expect(byLabel.ok).toBe(true);
    expect(saved.priority).toBe(false);
    const elsewhere = await agent.act({ steps: [check('popover > Order 1')] });
    expect(elsewhere.error?.message).toMatch(
      /^No "Order 1" in a section or tab named like "popover"\./,
    );
  });

  it('a cancelled call stops looking behind what is closed', async () => {
    const agent = createAgent();
    const stop = new AbortController();
    const page: Settings = { saved: {}, moves: [] };
    const moves = new Proxy(page.moves, {
      get(target, key, receiver) {
        if (key === 'push') {
          return (move: string) => {
            if (move !== 'settings general') {
              stop.abort();
            }
            return target.push(move);
          };
        }
        return Reflect.get(target, key, receiver);
      },
    });
    render(<SettingsPage page={{ ...page, moves }} />);
    const outcome = await agent.act(
      { steps: [check('Nothing by this name')] },
      { signal: stop.signal },
    );
    expect(outcome.ok).toBe(false);
    expect(page.moves).toEqual(['settings members', 'settings general']);
  });
});

// Upstream's web `agent-marked-places.test.ts` on our parts. Ours: a one-item Accordion stands in
// for the collapsible, whose keyed trigger is a web adapter's (R291).
describe('agent marked places', () => {
  const gift = { ref: 'Gift wrap', action: 'setChecked', args: [true] };

  function Place({ name, mark }: { name: 'tab' | 'accordion section'; mark: object }) {
    const [open, setOpen] = useState<string>('');
    const show = (value: string | string[] | null) => {
      setOpen([value].flat()[0] ?? '');
    };
    const field: ReactNode = open === 'gifts' && <Switch text='Gift wrap' />;
    return name === 'tab' ? (
      <Tabs.Root defaultValue='general' onValueChange={show}>
        <Tabs.List aria-label='Settings'>
          <Tabs.Trigger value='general'>General</Tabs.Trigger>
          <Tabs.Trigger value='gifts' {...mark}>
            Gifts
          </Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value='general'>Nothing here</Tabs.Content>
        <Tabs.Content value='gifts'>{field}</Tabs.Content>
      </Tabs.Root>
    ) : (
      <Accordion.Root onValueChange={show}>
        <Accordion.Item value='gifts'>
          <Accordion.Heading>
            <Accordion.Trigger value='gifts' {...mark}>
              Gifts
            </Accordion.Trigger>
          </Accordion.Heading>
          <Accordion.Content value='gifts'>{field}</Accordion.Content>
        </Accordion.Item>
      </Accordion.Root>
    );
  }

  const names = ['tab', 'accordion section'] as const;

  it.each(names)("a %s inside data-agent-confirm isn't opened to look", async name => {
    const view = render(
      <Place name={name} mark={{ 'data-agent-confirm': 'Shows the gift options' }} />,
    );
    await settle();
    const before = view.container.innerHTML;
    const outcome = await createAgent().act({ steps: [gift] });
    expect(outcome.ok).toBe(false);
    expect(view.container.innerHTML).toBe(before);
  });

  it.each(names)('a %s with no mark opens for the step', async name => {
    render(<Place name={name} mark={{}} />);
    await settle();
    const outcome = await createAgent().act({ steps: [gift] });
    expect(outcome.ok).toBe(true);
  });

  it('a mark on one menu item asks for that item only', async () => {
    render(
      <Menu.Root>
        <Menu.Trigger>Project</Menu.Trigger>
        <Menu.Positioner>
          <Menu.Content>
            <Menu.Item value='rename'>Rename</Menu.Item>
            <Menu.Item value='delete' data-agent-confirm='Deletes the project'>
              Delete
            </Menu.Item>
          </Menu.Content>
        </Menu.Positioner>
      </Menu.Root>,
    );
    await settle();
    const agent = createAgent();
    expect(agent.snapshot()[0]?.confirm).toBeUndefined();
    const press = (text: string) =>
      agent.act({ steps: [{ ref: 'Project', action: 'press', args: [text] }] });
    expect((await press('Rename')).ok).toBe(true);
    expect((await press('Delete')).error?.message).toMatch(/^Needs a person: /);
  });
});
