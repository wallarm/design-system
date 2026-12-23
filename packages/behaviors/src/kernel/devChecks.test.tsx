import { type ComponentProps, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { registerShortcut } from '../behaviors/focus-and-keys/shortcuts';
import { accordion } from '../primitives/accordion/accordionPrimitive';
import { createParts } from '../react/createParts';
import { Portal } from '../react/Portal';
import * as Checkbox from '../react/parts/checkbox/Checkbox';
import * as Dialog from '../react/parts/dialog/Dialog';
import * as Menu from '../react/parts/menu/Menu';
import * as Popover from '../react/parts/popover/Popover';
import * as Select from '../react/parts/select/Select';
import { closest } from './closest';
import { definePrimitive } from './definePrimitive';
import { type DevChange, devWarn } from './dev';
import { isRecord, prop } from './narrow';

interface DevView {
  changes(filter?: { component?: string }): readonly DevChange[];
  warnings(): readonly string[];
  layers(): readonly { owner?: string; index: number }[];
  shortcuts(): readonly unknown[];
}
const isDevView = (value: unknown): value is DevView =>
  isRecord(value) &&
  ['changes', 'warnings', 'layers', 'shortcuts'].every(key => typeof value[key] === 'function');
const wds = (): DevView => {
  const view = globalThis.__WDS__;
  if (!isDevView(view)) throw new Error('No __WDS__ console view');
  return view;
};
type History = { changes: DevChange[]; warnings: string[] };
const isHistory = (value: unknown): value is History =>
  isRecord(value) && Array.isArray(value.changes) && Array.isArray(value.warnings);
const history = (): History => {
  const found = prop(globalThis, Symbol.for('wds.devtools.history@1'));
  if (!isHistory(found)) throw new Error('No development history');
  return found;
};

function Box(props: ComponentProps<typeof Checkbox.Root>) {
  return (
    <Checkbox.Root data-testid='box' {...props}>
      <Checkbox.Control />
      <Checkbox.Label>Accept</Checkbox.Label>
      <Checkbox.Input />
    </Checkbox.Root>
  );
}

const noItems = () => [];

function ignore() {
  return undefined;
}

function Owned() {
  const [checked, setChecked] = useState(false);
  const onCheckedChange = (next: boolean | 'indeterminate') => {
    setChecked(next === true);
  };
  return <Box checked={checked} onCheckedChange={onCheckedChange} />;
}

let warn: ReturnType<typeof rs.spyOn>;
beforeEach(() => {
  warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
  history().changes.length = 0;
  history().warnings.length = 0;
});
afterEach(() => {
  warn.mockRestore();
  rs.useRealTimers();
});

const warnings = () => warn.mock.calls.map(([message]) => String(message));

describe('controlled checks', () => {
  it('a controlled change the owner never applies warns after a second', () => {
    rs.useFakeTimers();
    render(<Box checked={false} onCheckedChange={ignore} />);
    fireEvent.click(screen.getByRole('checkbox'));
    act(() => {
      rs.advanceTimersByTime(999);
    });
    expect(warnings().filter(m => m.includes('WDS-B002'))).toEqual([]);
    act(() => {
      rs.advanceTimersByTime(1);
    });
    const stuck = warnings().filter(m => m.includes('WDS-B002'));
    expect(stuck).toHaveLength(1);
    expect(stuck[0]).toMatch(/\(WDS-B002\)$/);
    expect(stuck[0]).toContain('onCheckedChange');
    expect(wds().warnings()).toContain(stuck[0]);
  });

  it('passing a value back in time does not warn', () => {
    rs.useFakeTimers();
    render(<Owned />);
    fireEvent.click(screen.getByRole('checkbox'));
    act(() => {
      rs.advanceTimersByTime(2000);
    });
    expect(warnings().filter(m => m.includes('WDS-B002'))).toEqual([]);
  });

  it('unmounting before the second does not warn', () => {
    rs.useFakeTimers();
    const { unmount } = render(<Box checked={false} onCheckedChange={ignore} />);
    fireEvent.click(screen.getByRole('checkbox'));
    unmount();
    act(() => {
      rs.advanceTimersByTime(2000);
    });
    expect(warnings().filter(m => m.includes('WDS-B002'))).toEqual([]);
  });

  it('both checked and defaultChecked warn once', () => {
    const { rerender } = render(<Box checked defaultChecked={false} onCheckedChange={ignore} />);
    rerender(<Box checked={false} defaultChecked={false} onCheckedChange={ignore} />);
    const both = warnings().filter(m => m.includes('WDS-B003'));
    expect(both).toEqual([
      '[behaviors] checkbox: got `checked` and `defaultChecked`. Pass one. (WDS-B003)',
    ]);
  });
});

function preventOpen(_open: boolean, details: { event?: Event }) {
  details.event?.preventDefault();
}

function cancelOpen(_open: boolean, details: { event?: Event; cancel(): void }) {
  details.event?.preventDefault();
  details.cancel();
}

describe('prevented changes', () => {
  const prevented = () => warnings().filter(m => m.includes('WDS-B008'));

  it('canceling the change as well does not warn', () => {
    render(
      <Popover.Root onOpenChange={cancelOpen}>
        <Popover.Trigger>Open</Popover.Trigger>
      </Popover.Root>,
    );
    fireEvent.click(screen.getByRole('button'));
    expect(prevented()).toEqual([]);
  });

  it('preventDefault in a change callback warns once and names cancel()', () => {
    render(
      <Popover.Root onOpenChange={preventOpen}>
        <Popover.Trigger>Open</Popover.Trigger>
      </Popover.Root>,
    );
    const trigger = screen.getByRole('button');
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(trigger);
    expect(prevented()).toEqual([
      "[behaviors] popover: `details.event.preventDefault()` in `onOpenChange` stopped the browser's default, not the change. Call `details.cancel()` to stop the change. (WDS-B008)",
    ]);
  });
});

describe('focus', () => {
  // An item that forgot its tabindex.
  const rows = createParts(
    definePrimitive({
      name: 'rows',
      state: () => ({}),
      api: () => ({}),
      slots: { root: {}, item: { role: 'option', focus: 'roving' } },
    }),
    { root: 'div', item: 'div' },
  );
  const focus = () => warnings().filter(m => m.includes('WDS-B029'));
  const task = () => new Promise(resolve => setTimeout(resolve));

  it('a roving part without a tabindex warns', async () => {
    const list = (
      <rows.Root>
        <rows.Item>One</rows.Item>
      </rows.Root>
    );
    render(list, { reactStrictMode: true });
    await task();
    expect(focus()).toEqual([
      `[behaviors] rows: the "item" part's focus is "roving", but its <div> has no tabindex, so it can't take focus. (WDS-B029)`,
    ]);
  });

  it('a select trigger with tabStop: false and no tabindex does not', async () => {
    render(
      <Select.Root items={noItems}>
        <Select.Trigger asChild tabStop={false} aria-label='Status' data-testid='trigger'>
          <div>Pick</div>
        </Select.Trigger>
      </Select.Root>,
    );
    await task();
    expect(screen.getByTestId('trigger')).not.toHaveAttribute('tabindex');
    expect(focus()).toEqual([]);
  });

  it('a select trigger without a tabindex warns by default', async () => {
    render(
      <Select.Root items={noItems}>
        <Select.Trigger asChild aria-label='Status'>
          <div>Pick</div>
        </Select.Trigger>
      </Select.Root>,
    );
    await task();
    expect(focus()).toHaveLength(1);
  });

  it('an option of a disabled list does not', async () => {
    render(
      <rows.Root aria-disabled='true'>
        <rows.Item>One</rows.Item>
      </rows.Root>,
    );
    await task();
    expect(focus()).toEqual([]);
  });
});

describe('codes', () => {
  it('an unknown slot suggests the closest name', () => {
    const elements = {
      root: 'div',
      item: 'div',
      heading: 'div',
      trigerr: 'button',
      trigger: 'button',
      indicator: 'span',
      content: 'div',
    } as const;
    expect(() => createParts(accordion, elements)).toThrow(
      '[behaviors] accordion has no slot "trigerr". Did you mean "trigger"? (WDS-B020)',
    );
  });

  it('closest finds a candidate within two edits only', () => {
    expect(closest('trigerr', ['root', 'trigger', 'content'])).toBe('trigger');
    expect(closest('xyz', ['root', 'trigger'])).toBeUndefined();
  });

  it('devWarn prints the code after the message and records it', () => {
    devWarn('WDS-B030', '[behaviors] x');
    expect(warnings()).toEqual(['[behaviors] x (WDS-B030)']);
    expect(wds().warnings()).toEqual(['[behaviors] x (WDS-B030)']);
  });
});

describe('__WDS__', () => {
  it('__WDS__ keeps the last 500 changes', async () => {
    render(<Box />);
    const box = screen.getByRole('checkbox');
    for (let i = 0; i < 501; i++) fireEvent.click(box);
    const changes = wds().changes();
    expect(changes).toHaveLength(500);
    // The first change checked it; the ring dropped it, so the oldest is the second (unchecking).
    expect(changes[0]).toMatchObject({ component: 'checkbox', key: 'checked', value: false });
    expect(changes[499]).toMatchObject({ value: true, reason: 'press' });
    expect(wds().changes({ component: 'checkbox' })).toHaveLength(500);
    expect(wds().changes({ component: 'menu' })).toEqual([]);
  });

  it("__WDS__ lists a menu checkbox item's change", async () => {
    render(
      <Menu.Root defaultOpen>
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
    await act(async () => {
      fireEvent.click(screen.getByTestId('bold'));
    });
    const changes = wds().changes({ component: 'menu' });
    expect(changes).toHaveLength(1);
    expect(changes[0]).toMatchObject({
      component: 'menu',
      key: 'checked',
      value: { value: 'bold', checked: true },
      reason: 'item-press',
    });
  });

  it('__WDS__ lists open layers and shortcuts', () => {
    expect(wds().layers()).toEqual([]);
    const off = registerShortcut('mod+k', ignore, { description: 'Search' });
    expect(wds().shortcuts()).toEqual([
      expect.objectContaining({ keys: 'mod+k', description: 'Search' }),
    ]);
    render(
      <Dialog.Root defaultOpen>
        <Dialog.Content aria-label='Edit' />
      </Dialog.Root>,
    );
    expect(wds().layers()).toEqual([{ owner: 'dialog', index: 0 }]);
    off();
  });
});
