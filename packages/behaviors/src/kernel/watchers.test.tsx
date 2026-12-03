// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// What the watchers hear: every instance while its framework keeps it (`agent-later.test.ts`),
// its parts, and every change and commit that goes through (`observe.test.ts`).
import { Activity, StrictMode } from 'react';
import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { checkbox } from '../primitives/checkbox/checkboxPrimitive';
import { menu } from '../primitives/menu/menuPrimitive';
import { Portal } from '../react/Portal';
import * as Accordion from '../react/parts/accordion/Accordion';
import * as Checkbox from '../react/parts/checkbox/Checkbox';
import * as Menu from '../react/parts/menu/Menu';
import * as Slider from '../react/parts/slider/Slider';
import * as Toolbar from '../react/parts/toolbar/Toolbar';
import type { Instance } from './definePrimitive';
import type { ChangeDetails, PrimitiveContext } from './types';
import { type Part, type WatchedDefinition, watchEarlier, watchers } from './watchers';

type AnyInstance = Instance<unknown, unknown, unknown>;

const saved = { ...watchers };
const restores: (() => void)[] = [];
afterEach(() => {
  watchers.add = saved.add;
  watchers.change = saved.change;
  watchers.commit = saved.commit;
  for (const restore of restores.splice(0)) restore();
});

/** The context of the next instance `primitive` creates, as its `api` receives it. */
function captureContext(primitive: { config: object }) {
  const config = primitive.config as { api(ctx: PrimitiveContext<unknown, unknown>): unknown };
  const api = config.api;
  const captured: { ctx?: PrimitiveContext<unknown, unknown> } = {};
  config.api = ctx => {
    captured.ctx = ctx;
    return api(ctx);
  };
  restores.push(() => {
    config.api = api;
  });
  return captured;
}

/** Spies on `add`, keeping each instance with its parts and its definition. */
function watch() {
  const seen: {
    instance: AnyInstance;
    parts: ReadonlyMap<string, Part>;
    definition: WatchedDefinition;
  }[] = [];
  const cleanup = rs.fn();
  const add = rs.fn(
    (instance: AnyInstance, parts: ReadonlyMap<string, Part>, definition: WatchedDefinition) => {
      seen.push({ instance, parts, definition });
      return cleanup;
    },
  );
  watchers.add = add;
  const find = (name: string) => seen.find(entry => entry.instance.name === name);
  return { add, cleanup, seen, find };
}

const live = (spy: {
  add: { mock: { calls: unknown[] } };
  cleanup: { mock: { calls: unknown[] } };
}) => spy.add.mock.calls.length - spy.cleanup.mock.calls.length;

function Box({
  onCheckedChange,
}: {
  onCheckedChange?: (checked: unknown, details: ChangeDetails) => void;
}) {
  return (
    <Checkbox.Root data-testid='box' onCheckedChange={onCheckedChange}>
      <Checkbox.Control />
      <Checkbox.Label>Accept</Checkbox.Label>
      <Checkbox.Input data-testid='box-input' />
    </Checkbox.Root>
  );
}

describe('watchers', () => {
  it('an instance is watched while connected', () => {
    const spy = watch();
    const { unmount } = render(<Box />);
    expect(spy.add).toHaveBeenCalledTimes(1);
    expect(spy.seen[0]?.instance.name).toBe('checkbox');
    expect(spy.seen[0]?.definition.controlled).toEqual(['checked']);
    unmount();
    expect(spy.cleanup).toHaveBeenCalledTimes(1);
  });

  it('StrictMode and Activity keep one live registration', () => {
    const spy = watch();
    const tree = (mode: 'hidden' | 'visible') => (
      <StrictMode>
        <Activity mode={mode}>
          <Box />
        </Activity>
      </StrictMode>
    );
    const { rerender, unmount } = render(tree('visible'));
    expect(live(spy)).toBe(1);
    rerender(tree('hidden'));
    expect(live(spy)).toBe(0);
    rerender(tree('visible'));
    expect(live(spy)).toBe(1);
    unmount();
    expect(live(spy)).toBe(0);
  });

  it('an instance made before anything watched is watched once a watcher installs', () => {
    watchers.add = undefined;
    const { unmount } = render(<Box />);
    const spy = watch();
    expect(spy.add).not.toHaveBeenCalled();
    watchEarlier();
    expect(spy.add).toHaveBeenCalledTimes(1);
    expect(spy.seen[0]?.instance.name).toBe('checkbox');
    // Started once: a second call finds nothing left.
    watchEarlier();
    expect(spy.add).toHaveBeenCalledTimes(1);
    unmount();
    expect(spy.cleanup).toHaveBeenCalledTimes(1);
  });

  it('two copies of the kernel share one watchers record', async () => {
    rs.resetModules();
    const copy: typeof import('./watchers') = await import('./watchers');
    expect(copy.watchers).toBe(watchers);
  });
});

function Sections({ keys, label = '' }: { keys: string[]; label?: string }) {
  return (
    <Accordion.Root data-testid='accordion' multiple>
      {keys.map(key => (
        <Accordion.Item key={key} value={key}>
          <Accordion.Heading>
            <Accordion.Trigger value={key} data-label={label} data-testid={`trigger-${key}`}>
              Section {key}
            </Accordion.Trigger>
          </Accordion.Heading>
          <Accordion.Content value={key}>Panel {key}</Accordion.Content>
        </Accordion.Item>
      ))}
    </Accordion.Root>
  );
}

// One item whose value is `value`, keyed by React the same, so a changed value moves its parts.
function Moving({ value }: { value: string }) {
  return (
    <Accordion.Root data-testid='accordion'>
      <Accordion.Item key='only' value={value}>
        <Accordion.Heading>
          <Accordion.Trigger value={value}>Section</Accordion.Trigger>
        </Accordion.Heading>
      </Accordion.Item>
    </Accordion.Root>
  );
}

function Bar({ first = true, second = true }: { first?: boolean; second?: boolean }) {
  return (
    <Toolbar.Root data-testid='toolbar' aria-label='Format'>
      <Toolbar.Item>Bold</Toolbar.Item>
      {first && <Toolbar.Separator data-testid='separator-1' />}
      <Toolbar.Item>Italic</Toolbar.Item>
      {second && <Toolbar.Separator data-testid='separator-2' />}
      <Toolbar.Item>Link</Toolbar.Item>
    </Toolbar.Root>
  );
}

describe('parts', () => {
  it('parts record each bound element with its slot, key and latest props', () => {
    const spy = watch();
    const { rerender } = render(<Sections keys={['a', 'b']} label='one' />);
    const parts = spy.find('accordion')?.instance.parts;
    const a = parts?.get('trigger:a');
    const b = parts?.get('trigger:b');
    expect(a).toMatchObject({ slot: 'trigger', key: 'a' });
    expect(a?.el).toBe(screen.getByTestId('trigger-a'));
    expect(b?.el).toBe(screen.getByTestId('trigger-b'));
    expect(a?.props['data-label']).toBe('one');
    const el = a?.el;
    rerender(<Sections keys={['a', 'b']} label='two' />);
    // The same entry, its props the latest, and its element (so its ref callback) the same.
    expect(parts?.get('trigger:a')).toBe(a);
    expect(a?.props['data-label']).toBe('two');
    expect(a?.el).toBe(el);
    rerender(<Sections keys={['a']} label='two' />);
    expect(parts?.has('trigger:b')).toBe(false);
    expect(parts?.has('trigger:a')).toBe(true);
  });

  it('a part follows its key, and an unkeyed sibling’s detach leaves the other’s entry', () => {
    const spy = watch();
    const { rerender } = render(<Moving value='a' />);
    const parts = spy.find('accordion')?.instance.parts;
    expect(parts?.get('trigger:a')?.el.textContent).toBe('Section');
    rerender(<Moving value='c' />);
    expect(parts?.has('trigger:a')).toBe(false);
    expect(parts?.get('trigger:c')?.key).toBe('c');

    const bar = render(<Bar />);
    const toolbar = spy.find('toolbar')?.instance.parts;
    // Two unkeyed separators share one entry: the first one bound keeps it (upstream `bind`).
    const first = screen.getByTestId('separator-1');
    expect(toolbar?.get('separator:')?.el).toBe(first);
    // The other one's detach leaves it: detach deletes only its own entry.
    bar.rerender(<Bar second={false} />);
    expect(toolbar?.get('separator:')?.el).toBe(first);
    bar.rerender(<Bar second={false} first={false} />);
    expect(toolbar?.has('separator:')).toBe(false);
  });
});

describe('changes and commits', () => {
  it('a change that goes through is reported with the value before it', () => {
    const spy = watch();
    const change = rs.fn();
    watchers.change = change;
    let cancel = false;
    const onCheckedChange = (_checked: unknown, details: ChangeDetails) => {
      if (cancel) details.cancel();
    };
    const captured = captureContext(checkbox);
    render(<Box onCheckedChange={onCheckedChange} />);
    const instance = spy.find('checkbox')?.instance;
    const heard = rs.fn();
    // The instance's own listeners, through its context, hear accepted changes only.
    const off = captured.ctx?.onChange(heard);
    fireEvent.click(screen.getByTestId('box-input'));
    expect(change).toHaveBeenCalledTimes(1);
    expect(change).toHaveBeenCalledWith(
      instance?.id,
      'checked',
      true,
      expect.objectContaining({ reason: expect.any(String), source: expect.any(String) }),
      false,
    );
    expect(heard).toHaveBeenCalledWith('checked', true, change.mock.calls[0]?.[3]);
    cancel = true;
    fireEvent.click(screen.getByTestId('box-input'));
    expect(change).toHaveBeenCalledTimes(1);
    expect(heard).toHaveBeenCalledTimes(1);
    off?.();
  });

  it('a commit is reported', () => {
    const spy = watch();
    const commit = rs.fn();
    watchers.commit = commit;
    const onValueCommit = rs.fn();
    render(
      <Slider.Root data-testid='slider' defaultValue={[50]} onValueCommit={onValueCommit}>
        <Slider.Control>
          <Slider.Track>
            <Slider.Range />
          </Slider.Track>
          <Slider.Thumb index={0} aria-label='Volume' data-testid='thumb' />
        </Slider.Control>
      </Slider.Root>,
    );
    const instance = spy.find('slider');
    expect(instance?.definition.commits).toEqual(['value']);
    fireEvent.keyDown(screen.getByTestId('thumb'), { key: 'ArrowRight' });
    expect(onValueCommit).toHaveBeenCalledTimes(1);
    expect(commit).toHaveBeenCalledTimes(1);
    expect(commit).toHaveBeenCalledWith(
      instance?.instance.id,
      'value',
      [51],
      expect.objectContaining({
        reason: 'step-key',
        source: onValueCommit.mock.calls[0]?.[1].source,
      }),
    );
  });

  it('a menu checkbox item reports its change', async () => {
    const spy = watch();
    const change = rs.fn();
    watchers.change = change;
    const captured = captureContext(menu);
    render(
      <Menu.Root data-testid='menu' defaultOpen>
        <Menu.Trigger>Format</Menu.Trigger>
        <Portal>
          <Menu.Positioner>
            <Menu.Content>
              <Menu.CheckboxItem value='bold' data-testid='bold'>
                Bold
              </Menu.CheckboxItem>
            </Menu.Content>
          </Menu.Positioner>
        </Portal>
      </Menu.Root>,
    );
    const instance = spy.find('menu')?.instance;
    const heard = rs.fn();
    captured.ctx?.onChange(heard);
    await act(async () => {
      fireEvent.click(screen.getByTestId('bold'));
    });
    const checked = change.mock.calls.filter(call => call[1] === 'checked');
    expect(checked).toEqual([
      [
        instance?.id,
        'checked',
        { value: 'bold', checked: true },
        expect.objectContaining({ reason: 'item-press' }),
        { value: 'bold', checked: false },
      ],
    ]);
    expect(heard).toHaveBeenCalledWith(
      'checked',
      { value: 'bold', checked: true },
      expect.objectContaining({ reason: 'item-press' }),
    );
  });
});
