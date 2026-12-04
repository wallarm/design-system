import { type ComponentProps, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { accordion } from '../primitives/accordion/accordionPrimitive';
import { createParts } from '../react/createParts';
import { Portal } from '../react/Portal';
import * as Checkbox from '../react/parts/checkbox/Checkbox';
import * as Menu from '../react/parts/menu/Menu';
import { closest } from './closest';
import { type DevChange, devWarn } from './dev';

interface DevView {
  changes(filter?: { component?: string }): readonly DevChange[];
  warnings(): readonly string[];
}
const wds = () => (globalThis as unknown as { __WDS__: DevView }).__WDS__;
const history = () =>
  (globalThis as unknown as Record<symbol, { changes: DevChange[]; warnings: string[] }>)[
    Symbol.for('wds.devtools.history@1')
  ] as { changes: DevChange[]; warnings: string[] };

function Box(props: ComponentProps<typeof Checkbox.Root>) {
  return (
    <Checkbox.Root data-testid='box' {...props}>
      <Checkbox.Control />
      <Checkbox.Label>Accept</Checkbox.Label>
      <Checkbox.Input />
    </Checkbox.Root>
  );
}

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

describe('codes', () => {
  it('an unknown slot suggests the closest name', () => {
    expect(() => createParts(accordion, { trigerr: 'button' } as never)).toThrow(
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
});
