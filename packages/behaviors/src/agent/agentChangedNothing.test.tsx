// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// A step the app cancels, or one that changed nothing, fails (60c23848, 1eb139e1).
// Ours: React parts stand in for `bind`. Our NumberInput, Popover and FileInput take no
// `increment`, `close` or `clear` (D1), so: a set of `''` on a `useNativeField` input stands in
// for an input's clear, `setOpen(false)` for a popover's close, and test-local primitives with
// those adapters for the number input's increment and the file input's clear.
import { type ChangeEvent, useState } from 'react';
import { afterEach, describe, expect, it } from '@rstest/core';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createChange } from '../kernel/createChange';
import { definePrimitive } from '../kernel/definePrimitive';
import type { ChangeDetails } from '../kernel/types';
import { createParts } from '../react/createParts';
import * as Accordion from '../react/parts/accordion/Accordion';
import {
  ImageCropperFrame,
  ImageCropperImage,
  ImageCropperRoot,
  ImageCropperViewport,
} from '../react/parts/imageCropper/ImageCropper';
import * as NumberInput from '../react/parts/numberInput/NumberInput';
import * as Popover from '../react/parts/popover/Popover';
import { useNativeField } from '../react/useNativeField';
import { AGENT_ACTION_EVENT, type AgentActionDetail, createAgent } from './index';
import { offPage } from './registry';

afterEach(() => {
  cleanup();
  offPage.clear();
});

const refusesAgents = (_value: unknown, details: { source: string; cancel: () => void }) => {
  if (details.source === 'agent') {
    details.cancel();
  }
};

type ValueChange<V> = (value: V, details: ChangeDetails) => void;

// Ours: a number input with `increment` and `decrement` adapters, for UI SDK's number input.
const counter = definePrimitive({
  name: 'number-input',
  options: { onValueChange: 'callback' },
  controlled: ['value'],
  state: (options: {
    value?: number;
    defaultValue?: number;
    max?: number;
    onValueChange?: ValueChange<number>;
  }) => ({ value: options.value ?? options.defaultValue ?? 0, max: options.max ?? 100 }),
  api: ctx => {
    const change = createChange(ctx);
    const by = (delta: number) => {
      const { value, max } = ctx.store.get();
      return value + delta <= max && change('value', value + delta, { reason: 'imperative' });
    };
    return {
      increment: () => by(1),
      decrement: () => by(-1),
      setValue: (value: number) => change('value', value, { reason: 'imperative' }),
    };
  },
  agent: {
    actions: {
      increment: api => api.increment(),
      decrement: api => api.decrement(),
    },
  },
  slots: { root: {} },
});
const Counter = createParts(counter, { root: 'div' });

// Ours: a file input with a `clear` adapter, for UI SDK's file input.
const files = definePrimitive({
  name: 'attachments',
  options: { onValueChange: 'callback' },
  controlled: ['value'],
  state: (options: { defaultValue?: File[]; onValueChange?: ValueChange<File[]> }) => ({
    value: options.defaultValue ?? [],
  }),
  api: ctx => {
    const change = createChange(ctx);
    return { clear: () => change('value', [], { reason: 'imperative' }) };
  },
  agent: { actions: { clear: api => api.clear() } },
  slots: { root: {} },
});
const Files = createParts(files, { root: 'div' });

// Ours: a field whose change goes through and whose save then fails.
const draft = definePrimitive({
  name: 'draft',
  options: { onValueChange: 'callback' },
  controlled: ['value'],
  state: (options: { value?: string; onValueChange?: ValueChange<string> }) => ({
    value: options.value ?? '',
  }),
  api: ctx => {
    const change = createChange(ctx);
    return {
      setValue: async (value: string) => {
        change('value', value, { reason: 'imperative' });
        throw new Error('Offline');
      },
    };
  },
  agent: { actions: { setValue: (api, value: string) => api.setValue(value) } },
  slots: { root: {} },
});
const Draft = createParts(draft, { root: 'div' });

// Cancels the change and makes it itself at once.
function RoutedDraft() {
  const [value, setValue] = useState('');
  const onValueChange = (next: string, details: ChangeDetails) => {
    details.cancel();
    setValue(next);
  };
  return <Draft.Root aria-label='Draft' value={value} onValueChange={onValueChange} />;
}

// A plain input whose owner keeps its value when the agent changes it.
function Note({ initial = '', refuses = false }: { initial?: string; refuses?: boolean }) {
  const ref = useNativeField();
  const [value, setValue] = useState(initial);
  const onChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (!refuses) {
      setValue(event.target.value);
    }
  };
  return <input aria-label='Note' ref={ref} value={value} onChange={onChange} />;
}

function Share(props: {
  text: string;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: { source: string; cancel: () => void }) => void;
}) {
  const { text, ...rest } = props;
  return (
    <Popover.Root {...rest}>
      <Popover.Trigger>{text}</Popover.Trigger>
      <Popover.Positioner>
        <Popover.Content aria-label={text}>Link</Popover.Content>
      </Popover.Positioner>
    </Popover.Root>
  );
}

function Faq(props: {
  defaultValue?: string[];
  onValueChange?: (value: string[], details: { source: string; cancel: () => void }) => void;
}) {
  return (
    <Accordion.Root {...props}>
      <Accordion.Item value='refunds'>
        <Accordion.Heading>
          <Accordion.Trigger value='refunds'>Refunds</Accordion.Trigger>
        </Accordion.Heading>
        <Accordion.Content value='refunds'>Within 30 days.</Accordion.Content>
      </Accordion.Item>
    </Accordion.Root>
  );
}

// A price whose owner turns an agent's change down and makes it itself a moment later.
function RoutedPrice() {
  const [value, setValue] = useState(5);
  const onValueChange = (next: number, details: ChangeDetails) => {
    if (details.source === 'agent') {
      details.cancel();
      setTimeout(() => setValue(next), 50);
      return;
    }
    setValue(next);
  };
  return <Counter.Root aria-label='Price' value={value} onValueChange={onValueChange} />;
}

const accordionRef = (agent: ReturnType<typeof createAgent>) =>
  agent.snapshot().find(component => component.component === 'accordion')?.ref ?? '';

describe('a step that changed nothing', () => {
  it("a clear the app cancels fails, and the step after it doesn't run", async () => {
    render(
      <>
        <Note initial='Draft' refuses />
        <Counter.Root aria-label='Price' defaultValue={5} />
      </>,
    );
    const agent = createAgent();
    const outcome = await agent.act({
      steps: [
        { ref: 'Note', action: 'setValue', args: [''] },
        { ref: 'Price', action: 'increment' },
      ],
    });
    expect(outcome.error?.step).toBe(0);
    expect(outcome.error?.message).toMatch(
      /setValue on Note \(c\d+\) didn't take: it is still "Draft"\./,
    );
    expect(agent.snapshot().find(found => found.label === 'Price')).toMatchObject({ value: 5 });
  });

  it('a clear of an empty field passes', async () => {
    render(<Note />);
    const outcome = await createAgent().act({
      steps: [{ ref: 'Note', action: 'setValue', args: [''] }],
    });
    expect(outcome.ok).toBe(true);
  });

  it('a clear of files the app cancels fails', async () => {
    render(
      <Files.Root
        aria-label='Resume'
        defaultValue={[new File(['a'], 'a.pdf')]}
        onValueChange={refusesAgents}
      />,
    );
    const outcome = await createAgent().act({ steps: [{ ref: 'Resume', action: 'clear' }] });
    expect(outcome.error?.message).toMatch(/clear on Resume \(c\d+\) didn't take\./);
  });

  it('a close the app cancels fails, and a close of a closed popover passes', async () => {
    render(
      <>
        <Share text='Share' defaultOpen onOpenChange={refusesAgents} />
        <Share text='Invite' />
      </>,
    );
    const agent = createAgent();
    const refused = await agent.act({
      steps: [{ ref: 'Share', action: 'setOpen', args: [false] }],
    });
    expect(refused.error?.message).toMatch(
      /setOpen on Share \(c\d+\) didn't take: it is still true\./,
    );
    expect(agent.snapshot().find(found => found.label === 'Share')).toMatchObject({ open: true });
    const closed = await agent.act({
      steps: [{ ref: 'Invite', action: 'setOpen', args: [false] }],
    });
    expect(closed.ok).toBe(true);
  });

  it('an increment the app turns down and makes itself a moment later passes', async () => {
    render(<RoutedPrice />);
    const agent = createAgent();
    const outcome = await agent.act({ steps: [{ ref: 'Price', action: 'increment' }] });
    expect(outcome.ok).toBe(true);
    expect(agent.snapshot().find(found => found.label === 'Price')).toMatchObject({ value: 6 });
  });

  it('an increment at the max fails and says what the field holds', async () => {
    render(<Counter.Root aria-label='Price' defaultValue={10} max={10} />);
    const agent = createAgent();
    const stuck = await agent.act({ steps: [{ ref: 'Price', action: 'increment' }] });
    expect(stuck.error?.message).toMatch(
      /increment on Price \(c\d+\) changed nothing: it is still 10\./,
    );
    const moved = await agent.act({ steps: [{ ref: 'Price', action: 'decrement' }] });
    expect(moved.ok).toBe(true);
    expect(agent.snapshot().find(found => found.label === 'Price')).toMatchObject({ value: 9 });
  });

  it("a private field's increment at the max says nothing", async () => {
    render(
      <div data-agent-secret=''>
        <Counter.Root aria-label='Limit' defaultValue={10} max={10} />
      </div>,
    );
    const outcome = await createAgent().act({ steps: [{ ref: 'Limit', action: 'increment' }] });
    expect(outcome.ok).toBe(true);
    expect(outcome.steps).toEqual([{ step: 0, ref: expect.any(String), result: false }]);
  });

  it('an open the app cancels fails and says what the accordion holds', async () => {
    render(<Faq onValueChange={refusesAgents} />);
    const agent = createAgent();
    const outcome = await agent.act({
      steps: [{ ref: accordionRef(agent), action: 'open', args: ['refunds'] }],
    });
    expect(outcome.error?.message).toMatch(
      /open on .+ \(c\d+\) changed nothing: it is still \[\]\./,
    );
    expect(agent.snapshot().find(found => found.component === 'accordion')).toMatchObject({
      value: [],
    });
  });

  it('an open of a section that is open already passes', async () => {
    render(<Faq defaultValue={['refunds']} />);
    const agent = createAgent();
    const outcome = await agent.act({
      steps: [{ ref: accordionRef(agent), action: 'open', args: ['refunds'] }],
    });
    expect(outcome.ok).toBe(true);
  });

  // Ours (R296): the analytics event of a canceled step.
  it('a canceled step reports ok false and canceled true in wds:agent-action', async () => {
    const heard: AgentActionDetail[] = [];
    const listener = (event: Event) => heard.push((event as CustomEvent<AgentActionDetail>).detail);
    document.addEventListener(AGENT_ACTION_EVENT, listener);
    try {
      render(<Faq onValueChange={refusesAgents} />);
      const agent = createAgent();
      await agent.act({ steps: [{ ref: accordionRef(agent), action: 'open', args: ['refunds'] }] });
    } finally {
      document.removeEventListener(AGENT_ACTION_EVENT, listener);
    }
    expect(heard).toHaveLength(1);
    expect(heard[0]).toMatchObject({ ok: false, canceled: true });
  });

  // Ours: `canceled` follows the step's outcome, so one the app turns down and makes itself passes.
  it('a step the app cancels and then makes itself reports ok true and canceled false', async () => {
    const heard: AgentActionDetail[] = [];
    const listener = (event: Event) => heard.push((event as CustomEvent<AgentActionDetail>).detail);
    document.addEventListener(AGENT_ACTION_EVENT, listener);
    try {
      render(<RoutedPrice />);
      await createAgent().act({ steps: [{ ref: 'Price', action: 'increment' }] });
    } finally {
      document.removeEventListener(AGENT_ACTION_EVENT, listener);
    }
    expect(heard).toEqual([expect.objectContaining({ ok: true, canceled: false })]);
  });

  // Ours: the canceled change reached its goal, so it isn't why the step failed.
  it('a step that fails after the app made its canceled change itself reports canceled false', async () => {
    const heard: AgentActionDetail[] = [];
    const listener = (event: Event) => heard.push((event as CustomEvent<AgentActionDetail>).detail);
    document.addEventListener(AGENT_ACTION_EVENT, listener);
    try {
      render(<RoutedDraft />);
      const outcome = await createAgent().act({
        steps: [{ ref: 'Draft', action: 'setValue', args: ['Hi'] }],
      });
      expect(outcome.error?.message).toMatch(/failed: Offline/);
    } finally {
      document.removeEventListener(AGENT_ACTION_EVENT, listener);
    }
    expect(heard).toEqual([expect.objectContaining({ ok: false, canceled: false })]);
  });

  it('a step that changed nothing reports ok false and canceled false in wds:agent-action', async () => {
    const heard: AgentActionDetail[] = [];
    const listener = (event: Event) => heard.push((event as CustomEvent<AgentActionDetail>).detail);
    document.addEventListener(AGENT_ACTION_EVENT, listener);
    try {
      render(<Counter.Root aria-label='Price' defaultValue={10} max={10} />);
      await createAgent().act({ steps: [{ ref: 'Price', action: 'increment' }] });
    } finally {
      document.removeEventListener(AGENT_ACTION_EVENT, listener);
    }
    expect(heard).toEqual([expect.objectContaining({ ok: false, canceled: false })]);
  });

  // Ours: a value the bridge can't compare, like an object, is refused by its action's `false`.
  it('a set of an object its action refuses with false fails at once', async () => {
    const layout = definePrimitive({
      name: 'layout',
      controlled: ['value'],
      state: (options: {
        defaultValue?: { columns: number };
        onValueChange?: ValueChange<{ columns: number }>;
      }) => ({
        value: options.defaultValue ?? { columns: 2 },
      }),
      api: ctx => {
        const change = createChange(ctx);
        return {
          setValue: (value: { columns: number }) =>
            value.columns > 0 && change('value', value, { reason: 'imperative' }),
        };
      },
      agent: { actions: { setValue: (api, value: { columns: number }) => api.setValue(value) } },
      slots: { root: {} },
    });
    const Layout = createParts(layout, { root: 'div' });
    render(<Layout.Root aria-label='Layout' />);
    const agent = createAgent();
    const started = Date.now();
    const refused = await agent.act({
      steps: [{ ref: 'Layout', action: 'setValue', args: [{ columns: 0 }] }],
    });
    expect(refused.ok).toBe(false);
    expect(refused.error?.message).toMatch(/^setValue on Layout \(c\d+\) didn't take\.$/);
    expect(Date.now() - started).toBeLessThan(500);
    const taken = await agent.act({
      steps: [{ ref: 'Layout', action: 'setValue', args: [{ columns: 3 }] }],
    });
    expect(taken.ok, taken.error?.message).toBe(true);
  });

  // Ours: a component whose value is text keeps a `max` of its own, like a heatmap's top count.
  it('a set of text is no number for a component with a max', async () => {
    const days = definePrimitive({
      name: 'days',
      options: { value: 'string' },
      controlled: ['value'],
      state: (options: {
        defaultValue?: string;
        max?: number;
        onValueChange?: ValueChange<string>;
      }) => ({
        value: options.defaultValue ?? '',
        max: options.max ?? 10,
      }),
      api: ctx => {
        const change = createChange(ctx);
        return { setValue: (value: string) => change('value', value, { reason: 'imperative' }) };
      },
      agent: { actions: { setValue: (api, value: string) => api.setValue(value) } },
      slots: { root: {} },
    });
    const Days = createParts(days, { root: 'div' });
    render(<Days.Root aria-label='Activity' />);
    const outcome = await createAgent().act({
      steps: [{ ref: 'Activity', action: 'setValue', args: ['2026-01-06'] }],
    });
    expect(outcome.ok, outcome.error?.message).toBe(true);
  });
});

// From UI SDK `packages/core/test/agent-changed-nothing.test.ts` (4e833542).
describe('a set already at its goal', () => {
  it('a set to the value a field already holds passes and says so', async () => {
    render(
      <NumberInput.Root defaultValue={50}>
        <NumberInput.Input aria-label='Volume' />
      </NumberInput.Root>,
    );
    const outcome = await createAgent().act({
      steps: [{ ref: 'Volume', action: 'setValue', args: [50] }],
    });
    expect(outcome.ok, outcome.error?.message).toBe(true);
    expect(outcome.steps[0]?.result).toMatch(
      /^Volume \(c\d+\) is already 50, so nothing changed\.$/,
    );
  });

  // Ours: the cropper's React parts stand in for `bind`, and the image's load for `loaded`.
  it('a zoom to the level a cropper already shows passes and says so', async () => {
    render(
      <ImageCropperRoot aria-label='Avatar' data-testid='cropper'>
        <ImageCropperFrame>
          <ImageCropperViewport>
            <ImageCropperImage src='/photo.png' alt='' />
          </ImageCropperViewport>
        </ImageCropperFrame>
      </ImageCropperRoot>,
    );
    const image = screen.getByTestId('cropper--image');
    Object.defineProperties(image, {
      complete: { configurable: true, value: true },
      naturalWidth: { configurable: true, value: 400 },
      naturalHeight: { configurable: true, value: 300 },
    });
    fireEvent.load(image);
    await act(async () => undefined);
    const agent = createAgent();
    const zoomed = await agent.act({ steps: [{ ref: 'Avatar', action: 'setZoom', args: [1.5] }] });
    expect(zoomed.ok, zoomed.error?.message).toBe(true);
    const again = await agent.act({ steps: [{ ref: 'Avatar', action: 'setZoom', args: [1.5] }] });
    expect(again.ok, again.error?.message).toBe(true);
    expect(again.steps[0]?.result).toMatch(
      /^Avatar \(c\d+\) is already zoom 1\.5, so nothing changed\.$/,
    );
  });

  it("an app's own action that answers false and changes nothing fails", async () => {
    const bumper = definePrimitive({
      name: 'bumper',
      state: () => ({ count: 0 }),
      api: ctx => ({
        bump: (by: unknown) => {
          if (by !== 1) return false;
          ctx.store.set({ count: 1 });
          return true;
        },
      }),
      agent: { actions: { bump: (api, by: unknown) => api.bump(by) } },
      slots: { root: {} },
    });
    const Bumper = createParts(bumper, { root: 'div' });
    render(<Bumper.Root role='group' aria-label='Counter' />);
    const agent = createAgent();
    const stuck = await agent.act({ steps: [{ ref: 'Counter', action: 'bump', args: [99] }] });
    expect(stuck.error?.message).toMatch(/^bump on Counter \(c\d+\) changed nothing\.$/);
    const moved = await agent.act({ steps: [{ ref: 'Counter', action: 'bump', args: [1] }] });
    expect(moved.ok, moved.error?.message).toBe(true);
  });
});
