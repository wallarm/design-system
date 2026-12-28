// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// The agent bridge: what an agent sees of the page's components, through the
// public entry. Ours: React parts stand in for `bind`, plain inputs join through
// `useNativeField`, and the `snapshot` / `query` halves are here; `act` halves
// follow with `act` (Task 12).
import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, cleanup, render, screen } from '@testing-library/react';

import { definePrimitive } from '../kernel/definePrimitive';
import { prop } from '../kernel/narrow';
import type { AgentSurface } from '../kernel/types';
import { checkbox } from '../primitives/checkbox/checkboxPrimitive';
import { createParts } from '../react/createParts';
import * as Button from '../react/parts/button/Button';
import * as Checkbox from '../react/parts/checkbox/Checkbox';
import { DateRoot, DateSegment } from '../react/parts/dateInput/DateInput';
import * as Dialog from '../react/parts/dialog/Dialog';
import * as NumberInput from '../react/parts/numberInput/NumberInput';
import * as Slider from '../react/parts/slider/Slider';
import * as Switch from '../react/parts/switch/Switch';
import * as Toolbar from '../react/parts/toolbar/Toolbar';
import { useNativeField } from '../react/useNativeField';
import { ofType } from '../tests/dom';
import { createAgent } from './index';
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
  defaultChecked?: boolean;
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
  placeholder?: string;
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

// A reading nothing sets, like a progress bar.
const progress = definePrimitive({
  name: 'progress',
  state: (options: { value?: number; max?: number }) => ({
    value: options.value ?? 0,
    max: options.max ?? 100,
  }),
  sync: options => ({ value: options.value ?? 0, max: options.max ?? 100 }),
  controlled: [],
  options: { value: 'number', max: 'number' },
  api: () => ({}),
  slots: { root: {} },
});
const Progress = createParts(progress, { root: 'div' });

// A list with items as data, the way a select keeps them. Ours: named `picker`, since the real
// select's `agent` key lands with the others (Task 14).
const picker = definePrimitive({
  name: 'picker',
  state: (options: {
    items?: string[];
    defaultOpen?: boolean;
  }): { value: string | null; items: string[] } => ({
    value: null,
    items: options.items ?? [],
  }),
  api: ({ store }) => ({ setValue: (value: string) => store.set({ value }) }),
  slots: { root: {} },
});
const Picker = createParts(picker, { root: 'div' });

describe('agent', () => {
  it('lists the components on the page with their label, state and actions', () => {
    const agent = createAgent();
    render(<Terms />);
    // Made and never mounted, like a render a framework threw away.
    checkbox.create({}, 'spare');
    const shown = agent.snapshot();
    expect(shown).toHaveLength(1);
    expect(shown[0]).toMatchObject({
      component: 'checkbox',
      label: 'Accept the terms',
      checked: false,
    });
    expect(shown[0]?.actions).toContain('setChecked');
    expect(shown[0]?.actions).not.toContain('focus');
  });

  it("a root's string value is its option, not a part key, so the root keeps its test id and label", () => {
    const agent = createAgent();
    render(
      <Checkbox.Root value='yes' data-testid='terms-yes'>
        <Checkbox.Control />
        <Checkbox.Label>Accept the terms</Checkbox.Label>
        <Checkbox.Input />
      </Checkbox.Root>,
    );
    expect(agent.snapshot()[0]).toMatchObject({ testId: 'terms-yes', label: 'Accept the terms' });
  });

  it('a disabled component takes no actions, and a call says what it takes', () => {
    const agent = createAgent();
    render(<Terms disabled />);
    const [component] = agent.snapshot();
    expect(component).toMatchObject({ disabled: true, actions: [] });
  });

  it('a component inside a disabled fieldset takes no actions', () => {
    const agent = createAgent();
    // Ours: a checkbox stands in for upstream's select, whose `agent` key lands later.
    render(
      <fieldset disabled>
        <Terms text='Visibility' />
      </fieldset>,
    );
    const [component] = agent.snapshot();
    expect(component).toMatchObject({ label: 'Visibility', disabled: true, actions: [] });
  });

  it.each(['input', 'textarea'] as const)(
    'a %s inside a disabled fieldset takes no actions',
    tag => {
      const agent = createAgent();
      render(
        <fieldset disabled>
          <Field tag={tag} label='Note' />
        </fieldset>,
      );
      const [component] = agent.snapshot();
      expect(component).toMatchObject({ label: 'Note', disabled: true, actions: [] });
    },
  );

  it('a number input at its max still takes actions, though its increment button is disabled', () => {
    const agent = createAgent();
    render(
      <NumberInput.Root defaultValue={10} max={10}>
        <NumberInput.Input aria-label='Seats' />
        <NumberInput.Control>
          <NumberInput.IncrementTrigger data-testid='increment' aria-label='More' />
        </NumberInput.Control>
      </NumberInput.Root>,
    );
    ofType(screen.getByTestId('increment'), HTMLButtonElement).disabled = true;
    const component = agent.snapshot().find(found => found.label === 'Seats');
    expect(component?.disabled).toBeUndefined();
    expect(component?.actions).toContain('setValue');
  });

  it("a number input takes its field's name, not the name of a step button before it", () => {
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
    const shown = agent.snapshot().filter(found => !found.offPage);
    expect(shown.map(found => found.label)).toEqual(['People']);
  });

  it('a component that leaves the page stays in the snapshot as off the page, with the state it had', () => {
    const agent = createAgent();
    const { unmount } = render(<Terms defaultChecked text='Send a weekly digest' />);
    const [{ ref } = { ref: '' }] = agent.snapshot();
    unmount();
    expect(agent.snapshot().find(component => component.ref === ref)).toEqual({
      ref,
      component: 'checkbox',
      offPage: true,
      label: 'Send a weekly digest',
      checked: true,
      actions: [],
    });
  });

  it("a password field isn't kept once it leaves the page", () => {
    const agent = createAgent();
    const { unmount } = render(<Field label='Password' type='password' defaultValue='hunter2' />);
    const password = () => agent.snapshot().filter(component => component.label === 'Password');
    expect(password()).toHaveLength(1);
    unmount();
    expect(password()).toEqual([]);
  });

  it("an empty field lists its placeholder, and a filled one doesn't", async () => {
    const agent = createAgent();
    render(<Field label='Invite' placeholder='Name or email' />);
    const field = () => agent.snapshot().find(component => component.label === 'Invite');
    expect(field()).toMatchObject({ placeholder: 'Name or email' });
    await agent.act({
      steps: [{ ref: 'Invite', action: 'setValue', args: ['jane@example.com'] }],
    });
    expect(field()).toMatchObject({ value: 'jane@example.com' });
    expect(field()).not.toHaveProperty('placeholder');
  });

  // Ours: a segment is a span; `asChild` renders one as an input with the placeholder upstream's has.
  it("an empty date field's segment dashes aren't its placeholder", () => {
    const agent = createAgent();
    render(
      <DateRoot aria-label='Due' data-testid='due'>
        <DateSegment asChild type='day'>
          <input placeholder='––' />
        </DateSegment>
      </DateRoot>,
    );
    const due = agent.snapshot().find(component => component.label === 'Due');
    expect(screen.getByTestId('due').querySelector('input')?.placeholder).toBe('––');
    expect(due).toBeDefined();
    expect(due).not.toHaveProperty('placeholder');
  });

  it("a toolbar's buttons are pressed by their text", () => {
    const agent = createAgent();
    render(
      <Toolbar.Root aria-label='Format'>
        <Toolbar.Item>Bold</Toolbar.Item>
        <Toolbar.Item>Italic</Toolbar.Item>
      </Toolbar.Root>,
    );
    const component = agent.snapshot().find(found => found.label === 'Format');
    expect(component).toMatchObject({ buttons: ['Bold', 'Italic'], actions: ['press'] });
  });

  it("a password's value never reaches the agent, even while it's shown", () => {
    const agent = createAgent();
    // Ours: a shown password is a text field its autocomplete names, as a password input's toggle leaves it.
    render(
      <Field
        label='Password'
        type='text'
        autoComplete='current-password'
        defaultValue='swordfish'
      />,
    );
    expect(JSON.stringify(agent.snapshot())).not.toContain('swordfish');
    expect(agent.snapshot()[0]).toMatchObject({
      component: 'native-field',
      value: '[redacted]',
    });
  });

  it("a component whose elements are all hidden, like one in a closed dialog, isn't on the page", () => {
    const agent = createAgent();
    render(
      <>
        <Terms text='Status' />
        <div hidden>
          <Terms text='Status' />
        </div>
      </>,
    );
    expect(agent.snapshot().filter(component => component.label === 'Status')).toHaveLength(1);
  });

  it("a component inside aria-hidden isn't on the page", () => {
    const agent = createAgent();
    render(
      <>
        <Terms text='Shown' />
        <div aria-hidden='true'>
          <Terms text='Decorative' />
        </div>
      </>,
    );
    expect(
      agent
        .snapshot()
        .filter(component => !component.offPage)
        .map(component => component.label),
    ).toEqual(['Shown']);
  });

  it("a reading, like a progress bar's value, is in the snapshot", () => {
    const agent = createAgent();
    render(<Progress.Root aria-label='Upload' value={2} max={4} />);
    expect(agent.snapshot().find(component => component.label === 'Upload')).toMatchObject({
      value: 2,
      max: 4,
    });
  });

  it('a reading inside data-agent-secret is redacted', () => {
    const agent = createAgent();
    render(
      <div data-agent-secret=''>
        <Progress.Root aria-label='Credit score' value={3} max={4} />
      </div>,
    );
    expect(agent.snapshot().find(component => component.label === 'Credit score')).toMatchObject({
      value: '[redacted]',
    });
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
    expect(agent.snapshot().find(component => component.component === 'dialog')?.buttons).toEqual([
      'Close',
    ]);
  });

  it("a button with no text but what's off-limits isn't named by it", async () => {
    const agent = createAgent();
    render(
      <Dialog.Root defaultOpen>
        <Dialog.Positioner>
          <Dialog.Content aria-label='Token'>
            <Dialog.Close>
              <span data-agent-hidden=''>sk-123</span>
            </Dialog.Close>
          </Dialog.Content>
        </Dialog.Positioner>
      </Dialog.Root>,
    );
    await settle();
    expect(agent.snapshot().find(component => component.component === 'dialog')?.buttons).toEqual([
      '',
    ]);
  });

  it("a component carries its root part's data-testid, so a test id can name it", () => {
    const agent = createAgent();
    render(<Terms data-testid='terms' />);
    expect(agent.snapshot()[0]).toMatchObject({ label: 'Accept the terms', testId: 'terms' });
  });

  it("each primitive's agent key lists its adapters as its actions", async () => {
    const agent = createAgent();
    render(
      <>
        <Switch.Root>
          <Switch.Control />
          <Switch.Label>Dark mode</Switch.Label>
          <Switch.Input />
        </Switch.Root>
        <Slider.Root defaultValue={[20]}>
          <Slider.Control>
            <Slider.Thumb index={0} aria-label='Volume' />
          </Slider.Control>
        </Slider.Root>
        <NumberInput.Root defaultValue={1}>
          <NumberInput.Input aria-label='Seats' />
        </NumberInput.Root>
        <Dialog.Root>
          <Dialog.Trigger>Invite people</Dialog.Trigger>
        </Dialog.Root>
        <Field label='Display name' />
      </>,
    );
    await settle();
    const actions = Object.fromEntries(
      agent.snapshot().map(component => [component.label, component.actions]),
    );
    expect(actions).toEqual({
      'Dark mode': ['setChecked'],
      Volume: ['setValue'],
      Seats: ['setValue'],
      'Invite people': ['setOpen', 'press'],
      'Display name': ['setValue'],
    });
  });
});

describe('agent query', () => {
  it('finds components by the words of their label, and lists with matching items under them', async () => {
    const agent = createAgent();
    // Ours: checkboxes stand in for upstream's buttons, and a picker for its select.
    render(
      <>
        <Terms text='Save draft' />
        <Terms text='Saved replies' />
        <Picker.Root
          aria-label='Timezone'
          items={['Europe/Paris', 'Asia/Tokyo', 'America/Toronto']}
        />
      </>,
    );
    expect(await agent.query({ text: 'save' })).toEqual([
      expect.objectContaining({ label: 'Save draft' }),
    ]);
    expect(await agent.query({ text: 'to' })).toEqual([
      expect.objectContaining({
        label: 'Timezone',
        items: [
          { value: 'Asia/Tokyo', label: 'Asia/Tokyo' },
          { value: 'America/Toronto', label: 'America/Toronto' },
        ],
      }),
    ]);
  });

  it('kind keeps one kind of component, and a query needs something to look for', async () => {
    const agent = createAgent();
    render(
      <>
        <Terms text='Save' />
        <Picker.Root aria-label='Region' items={['Tokyo']} />
      </>,
    );
    const pickers = await agent.query({ kind: 'picker' });
    expect(pickers).toEqual([expect.objectContaining({ label: 'Region' })]);
    expect(await agent.query({})).toEqual({
      error: 'query takes text, within, kind or closed. snapshot lists what is on the page.',
    });
  });

  it("a long list's items stop at 50 and say how many more there were", async () => {
    const agent = createAgent();
    render(
      <Picker.Root
        aria-label='Country'
        items={Array.from({ length: 70 }, (_, index) => `Country ${index + 1}`)}
      />,
    );
    const found = await agent.query({ within: 'Country' });
    const country: unknown = Array.isArray(found) ? found[0] : undefined;
    expect(prop(country, 'items')).toHaveLength(50);
    expect(prop(country, 'more')).toBe(20);
  });

  it("a long page's snapshot stops at 100, keeps what's open and ends with how many were left out", async () => {
    const rows = Array.from({ length: 120 }, (_, index) => `Row ${index + 1}`);
    const agent = createAgent();
    render(
      <>
        {rows.map(text => (
          <Terms key={text} text={text} />
        ))}
        <Dialog.Root defaultOpen>
          <Dialog.Positioner>
            <Dialog.Content>
              <Dialog.Title>Status</Dialog.Title>
            </Dialog.Content>
          </Dialog.Positioner>
        </Dialog.Root>
      </>,
    );
    await settle();
    const shown = agent.snapshot();
    expect(shown).toHaveLength(101);
    expect(shown).toContainEqual(expect.objectContaining({ label: 'Status', open: true }));
    expect(shown.at(-1)).toEqual({
      ref: 'more',
      component: 'more',
      more: expect.any(Number),
      use: 'query',
      actions: [],
    });
    expect(shown.at(-1)?.more).toBeGreaterThanOrEqual(21);
  });
});

// A checkbox on a row of its own, beside the row's text.
function Row({ name, title = 'Admin' }: { name: string; title?: string }) {
  return (
    <li>
      <span>{`${name} ${title}`}</span>
      <Checkbox.Root>
        <Checkbox.Control />
        <Checkbox.Input aria-label='Select' />
      </Checkbox.Root>
    </li>
  );
}

describe('agent rows', () => {
  it("a component on a row carries the row's text, so rows with the same controls differ", () => {
    const agent = createAgent();
    render(
      <ul>
        <Row name='Priya Shah' />
        <Row name='Tom Becker' />
      </ul>,
    );
    const shown = agent.snapshot().filter(component => !component.offPage);
    expect(shown.map(component => component.row)).toEqual(['Priya Shah Admin', 'Tom Becker Admin']);
  });

  it('a row holding many components reads only as much of its text as it keeps', () => {
    const agent = createAgent();
    const count = 200;
    const cards = Array.from({ length: count }, (_, index) => `Open card ${index}`);
    render(
      <ul>
        <li>
          Column
          {cards.map(card => (
            <article key={card}>
              <Button.Root>{card}</Button.Root>
              {'Some text'}
              {'More text'}
              {'Status'}
            </article>
          ))}
        </li>
      </ul>,
    );
    const nextNode = rs.spyOn(TreeWalker.prototype, 'nextNode');
    const shown = agent.snapshot().filter(component => !component.offPage);
    const words = ['Column', 'Some text', 'More text', 'Status'];
    for (let index = 1; index < count; index++) {
      words.push(`Open card ${index}`, 'Some text', 'More text', 'Status');
    }
    expect(shown[0]?.row).toBe(words.join(' ').slice(0, 200));
    expect(nextNode.mock.calls.length).toBeLessThan(count * 100);
    nextNode.mockRestore();
  });

  it("a component that leaves and comes back, like a tab's, keeps its ref", () => {
    const agent = createAgent();
    const { unmount } = render(
      <ul>
        <Row name='Priya Shah' />
      </ul>,
    );
    const [{ ref } = { ref: '' }] = agent.snapshot();
    unmount();
    expect(agent.snapshot().find(component => component.ref === ref)?.offPage).toBe(true);
    render(
      <ul>
        <Row name='Priya Shah' />
      </ul>,
    );
    const back = agent.snapshot().filter(component => component.ref === ref);
    expect(back).toHaveLength(1);
    expect(back[0]?.offPage).toBeUndefined();
  });
});

describe('agent refs', () => {
  it('twins with the same label that leave and come back keep their own refs, with no off-page copy left', () => {
    const agent = createAgent();
    const first = render(
      <>
        <Terms text='Notify me' defaultChecked />
        <Terms text='Notify me' />
      </>,
    );
    const [refA, refB] = agent.snapshot().map(component => component.ref);
    first.unmount();
    render(
      <>
        <Terms text='Notify me' defaultChecked />
        <Terms text='Notify me' />
      </>,
    );
    const twins = agent.snapshot().filter(component => component.label === 'Notify me');
    expect(twins).toEqual([
      expect.objectContaining({ ref: refA, checked: true }),
      expect.objectContaining({ ref: refB, checked: false }),
    ]);
    expect(twins.some(component => component.offPage)).toBe(false);
  });

  it('only the last 500 labels that left keep a ref for when they come back', () => {
    const agent = createAgent();
    // A text field named by `aria-label`, which the agent reads quickly.
    const mountField = (label: string) => {
      const { unmount } = render(<Field label={label} />);
      const ref = agent
        .snapshot()
        .find(component => component.label === label && !component.offPage)?.ref;
      return { ref, unmount };
    };
    const first = mountField('Note 0');
    first.unmount();
    let last = first;
    for (let index = 1; index <= 500; index++) {
      last = mountField(`Note ${index}`);
      last.unmount();
    }
    const again = mountField('Note 0');
    const lastAgain = mountField('Note 500');
    expect(again.ref).not.toBe(first.ref);
    expect(lastAgain.ref).toBe(last.ref);
  });

  it("a row's text leaves out the component's own label", () => {
    const agent = createAgent();
    render(
      <ul>
        <li>
          Alice
          <Terms text='Make admin' />
        </li>
      </ul>,
    );
    expect(agent.snapshot().find(component => component.label === 'Make admin')?.row).toBe('Alice');
  });

  it("a component keeps its ref when its row's text changed before it left", () => {
    const agent = createAgent();
    const { rerender } = render(
      <ul>
        <Row name='Priya Shah' title='Member' key='first' />
      </ul>,
    );
    const [{ ref } = { ref: '' }] = agent.snapshot();
    rerender(
      <ul>
        <Row name='Priya Shah' title='Admin' key='first' />
      </ul>,
    );
    agent.snapshot();
    // A new instance on the same row, as a remount makes.
    rerender(
      <ul>
        <Row name='Priya Shah' title='Admin' key='again' />
      </ul>,
    );
    expect(
      agent
        .snapshot()
        .filter(component => !component.offPage)
        .map(component => component.ref),
    ).toEqual([ref]);
  });
});

describe("a primitive's agent key", () => {
  // A size picker built from scratch, the way someone builds their own primitive.
  type SizeState = { value: string; items: string[]; visible: boolean };
  type SizeApi = { setValue(value: string): void; resetSizes(): void };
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
        setValue: (value: string) => store.set({ value }),
        resetSizes: () => store.set({ value: 'm' }),
      }),
      slots: { root: {} },
      ...(agent && { agent }),
    });

  it('its items show in the snapshot when none are on the page', () => {
    const agent = createAgent();
    const Sizes = createParts(sizes(), { root: 'div' });
    render(<Sizes.Root aria-label='Size' />);
    expect(agent.snapshot()[0]?.items).toEqual([
      { value: 's', label: 's' },
      { value: 'm', label: 'm' },
      { value: 'l', label: 'l' },
    ]);
  });

  it('the items its agent key gives show in the snapshot for any action', () => {
    const steps = [
      { value: 'account', label: 'Account' },
      { value: 'profile', label: 'Profile' },
    ];
    const stepper = definePrimitive({
      name: 'stepper',
      state: () => ({ value: 'account' }),
      api: ({ store }) => ({ goTo: (value: string) => store.set({ value }) }),
      agent: {
        actions: { goTo: (api, value: string) => api.goTo(value) },
        items: () => steps,
      },
      slots: { root: {} },
    });
    const Stepper = createParts(stepper, { root: 'div' });
    render(<Stepper.Root aria-label='Signup' />);
    const agent = createAgent();
    const [{ items } = { items: [] }] = agent.snapshot();
    expect(items).toEqual(steps);
  });

  it('a closed popup with an api setOpen but no setOpen adapter offers no press (D1)', () => {
    const rowMenu = definePrimitive({
      name: 'row-menu',
      state: () => ({ open: false }),
      api: ({ store }) => ({ setOpen: (open: boolean) => store.set({ open }) }),
      slots: { root: {} },
    });
    const RowMenu = createParts(rowMenu, { root: 'div' });
    render(<RowMenu.Root aria-label='Row menu' />);
    expect(createAgent().snapshot()[0]?.actions).toEqual([]);
  });

  it('its actions are the only ones an agent sees and takes', () => {
    const agent = createAgent();
    const Sizes = createParts(
      sizes({ actions: { setValue: (api, value: string) => api.setValue(value) } }),
      { root: 'div' },
    );
    render(<Sizes.Root aria-label='Size' />);
    expect(agent.snapshot()[0]?.actions).toEqual(['setValue']);
  });

  it('shown hides it from the agent while it returns false', () => {
    const agent = createAgent();
    const Sizes = createParts(sizes({ shown: state => state.visible }), { root: 'div' });
    render(<Sizes.Root aria-label='Size' visible={false} />);
    expect(agent.snapshot().filter(component => !component.offPage)).toHaveLength(0);
  });
});

describe('agent source', () => {
  it('names where the app writes a component, from the nearest stamped element', () => {
    const agent = createAgent();
    render(
      <div data-review-loc='components/settings.tsx:12'>
        <Terms text='Notify me' />
      </div>,
    );
    expect(agent.snapshot()[0]).toMatchObject({
      label: 'Notify me',
      source: 'components/settings.tsx:12',
    });
  });

  it('leaves it out when nothing says where', () => {
    const agent = createAgent();
    render(<Terms />);
    expect(agent.snapshot()[0]).not.toHaveProperty('source');
  });
});
