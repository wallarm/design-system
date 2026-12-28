import { useState } from 'react';

import { describe, expect, it, rstest } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';
import { createAgent } from '@wallarm-org/behaviors/agent';
import {
  checkComponent,
  checkPattern,
  click,
  fixture,
  formatReport,
  keys,
  settle,
} from '@wallarm-org/behaviors/testing';

import { defined } from '../../testing/dom';
import {
  type BadgeColor,
  SwatchPicker,
  SwatchPickerContent,
  SwatchPickerLabel,
  type SwatchPickerProps,
  SwatchPickerRow,
  SwatchPickerSwatch,
  SwatchPickerTrigger,
} from './index';
import { swatchPicker } from './swatchPickerPrimitive';

const ROWS: BadgeColor[][] = [
  ['red', 'amber', 'green', 'blue'],
  ['violet', 'pink'],
];

const Picker = ({
  trigger,
  ...props
}: Partial<SwatchPickerProps> & { trigger?: Record<string, string> }) => (
  <SwatchPicker {...props}>
    <SwatchPickerLabel>Label color</SwatchPickerLabel>
    <SwatchPickerTrigger {...trigger} />
    <SwatchPickerContent>
      {ROWS.map(row => (
        <SwatchPickerRow key={row[0]} value={row[0] ?? ''}>
          {row.map(color => (
            <SwatchPickerSwatch key={color} value={color} />
          ))}
        </SwatchPickerRow>
      ))}
    </SwatchPickerContent>
  </SwatchPicker>
);

const root = (element: { container: Element }) =>
  defined(element.container.firstElementChild, 'root');
const trigger = () => screen.getByRole('button', { name: /Label color/ });
const focused = () => document.activeElement?.getAttribute('aria-label');
const press = async (...pressed: string[]) => act(() => keys(document, pressed));
const open = async () => {
  await act(() => click(trigger()));
  await act(() => settle());
};

describe('SwatchPicker', () => {
  it.each([false, true])('passes checkComponent (open: %s)', async defaultOpen => {
    const report = await checkComponent(
      // Root props stay on the group; analytics go on the trigger, the control people press.
      ({ 'data-testid': testId, ...extra }) =>
        root(
          render(
            <Picker
              defaultValue='green'
              defaultOpen={defaultOpen}
              data-testid={testId}
              trigger={extra}
            />,
          ),
        ),
      {
        name: 'SwatchPicker',
        act,
        parts: {
          SwatchPickerLabel: (extra, part) =>
            root(
              render(
                <SwatchPicker {...extra}>
                  <SwatchPickerLabel {...part}>Label color</SwatchPickerLabel>
                  <SwatchPickerTrigger />
                </SwatchPicker>,
              ),
            ),
          SwatchPickerTrigger: (extra, part) =>
            root(
              render(
                <SwatchPicker {...extra}>
                  <SwatchPickerLabel>Label color</SwatchPickerLabel>
                  <SwatchPickerTrigger {...part} />
                </SwatchPicker>,
              ),
            ),
          SwatchPickerContent: (extra, part) =>
            root(
              render(
                <SwatchPicker defaultOpen {...extra}>
                  <SwatchPickerLabel>Label color</SwatchPickerLabel>
                  <SwatchPickerTrigger />
                  <SwatchPickerContent {...part}>
                    <SwatchPickerRow value='warm'>
                      <SwatchPickerSwatch value='red' />
                    </SwatchPickerRow>
                  </SwatchPickerContent>
                </SwatchPicker>,
              ),
            ),
          SwatchPickerRow: (extra, part) =>
            root(
              render(
                <SwatchPicker defaultOpen {...extra}>
                  <SwatchPickerLabel>Label color</SwatchPickerLabel>
                  <SwatchPickerTrigger />
                  <SwatchPickerContent>
                    <SwatchPickerRow value='warm' {...part}>
                      <SwatchPickerSwatch value='red' />
                    </SwatchPickerRow>
                  </SwatchPickerContent>
                </SwatchPicker>,
              ),
            ),
          SwatchPickerSwatch: (extra, part) =>
            root(
              render(
                <SwatchPicker defaultOpen {...extra}>
                  <SwatchPickerLabel>Label color</SwatchPickerLabel>
                  <SwatchPickerTrigger />
                  <SwatchPickerContent>
                    <SwatchPickerRow value='warm'>
                      <SwatchPickerSwatch value='red' {...part} />
                    </SwatchPickerRow>
                  </SwatchPickerContent>
                </SwatchPicker>,
              ),
            ),
        },
        primitive: fixture(
          swatchPicker,
          { defaultValue: 'red' },
          '<root><label>Label color</label><grid><row value="warm"><swatch value="red"></swatch><swatch value="blue"></swatch></row></grid></root>',
          ['ArrowRight', 'ArrowLeft'],
        ),
      },
    );
    expect(formatReport(report)).not.toMatch(/^(FAIL|SKIP parts)/m);
  });

  it('the open grid passes the grid pattern', async () => {
    render(<Picker defaultValue='green' defaultOpen />);
    await act(() => settle());
    await act(() => checkPattern(screen.getByRole('grid'), 'grid', { act }));
  });

  it('keeps root props on the root and trigger props on the trigger', () => {
    const view = render(
      <Picker data-testid='picker' title='Root' trigger={{ title: 'Trigger' }} />,
    );
    expect(root(view).getAttribute('title')).toBe('Root');
    expect(trigger().getAttribute('title')).toBe('Trigger');
    expect(trigger().getAttribute('data-testid')).toBe('picker--trigger');
  });

  it('names the trigger by the picker and the chosen color', () => {
    render(<Picker defaultValue='violet' />);
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(screen.getByRole('button', { name: 'Label color Violet' })).toBe(trigger());
  });

  it('opens on the chosen swatch, the only tab stop', async () => {
    render(<Picker defaultValue='green' />);
    await open();
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(focused()).toBe('Green');
    const stops = screen.getAllByRole('gridcell').filter(cell => cell.tabIndex === 0);
    expect(stops.map(cell => cell.getAttribute('aria-label'))).toEqual(['Green']);
    expect(screen.getByRole('gridcell', { name: 'Green' }).getAttribute('aria-selected')).toBe(
      'true',
    );
    expect(screen.getByRole('gridcell', { name: 'Red' }).getAttribute('aria-selected')).toBe(
      'false',
    );
  });

  it('moves in two dimensions and stops at the edges', async () => {
    render(<Picker defaultValue='amber' />);
    await open();
    await press('ArrowRight');
    expect(focused()).toBe('Green');
    await press('ArrowLeft', 'ArrowLeft');
    expect(focused()).toBe('Red');
    await press('ArrowLeft');
    expect(focused()).toBe('Red');
    await press('ArrowDown');
    expect(focused()).toBe('Violet');
    await press('ArrowDown');
    expect(focused()).toBe('Violet');
    await press('ArrowUp', 'End');
    expect(focused()).toBe('Blue');
    // Down from a column the short last row lacks lands on its last swatch.
    await press('ArrowDown');
    expect(focused()).toBe('Pink');
    await press('Home');
    expect(focused()).toBe('Violet');
    await press('Control+End');
    expect(focused()).toBe('Pink');
    await press('Control+Home');
    expect(focused()).toBe('Red');
    // Arrows only move focus: the value stays until a pick.
    expect(screen.getByRole('gridcell', { name: 'Amber' }).getAttribute('aria-selected')).toBe(
      'true',
    );
  });

  it.each(['Enter', 'Space'])(
    '%s picks the focused swatch, closes and returns focus',
    async key => {
      const onValueChange = rstest.fn();
      render(<Picker defaultValue='red' onValueChange={onValueChange} />);
      await open();
      await press('ArrowDown', key);
      expect(onValueChange).toHaveBeenCalledTimes(1);
      expect(onValueChange.mock.calls[0]?.[0]).toBe('violet');
      expect(onValueChange.mock.calls[0]?.[1]).toMatchObject({
        reason: 'item-press',
        source: 'keyboard',
      });
      await act(() => settle());
      expect(screen.queryByRole('grid')).toBeNull();
      expect(document.activeElement).toBe(trigger());
      expect(trigger().textContent).toBe('Violet');
    },
  );

  it('a click picks a swatch', async () => {
    const onValueChange = rstest.fn();
    render(<Picker onValueChange={onValueChange} />);
    expect(trigger().textContent).toBe('None');
    await open();
    await act(() => click(screen.getByRole('gridcell', { name: 'Pink' })));
    await act(() => settle());
    expect(onValueChange.mock.calls[0]?.[0]).toBe('pink');
    expect(onValueChange.mock.calls[0]?.[1]).toMatchObject({
      reason: 'item-press',
      source: 'mouse',
    });
    expect(screen.queryByRole('grid')).toBeNull();
    expect(trigger().textContent).toBe('Pink');
  });

  it('Escape closes without picking', async () => {
    const onValueChange = rstest.fn();
    const onOpenChange = rstest.fn();
    render(<Picker defaultValue='red' onValueChange={onValueChange} onOpenChange={onOpenChange} />);
    await open();
    await press('ArrowRight', 'Escape');
    await act(() => settle());
    expect(screen.queryByRole('grid')).toBeNull();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(onOpenChange.mock.calls.at(-1)?.[1]).toMatchObject({ reason: 'escape-key' });
    expect(document.activeElement).toBe(trigger());
  });

  it('follows a controlled value and a canceled change', async () => {
    function Controlled() {
      const [value, setValue] = useState<BadgeColor>('red');
      return <Picker value={value} onValueChange={next => next !== 'pink' && setValue(next)} />;
    }
    render(<Controlled />);
    await open();
    await act(() => click(screen.getByRole('gridcell', { name: 'Blue' })));
    await act(() => settle());
    expect(trigger().textContent).toBe('Blue');
    await open();
    await act(() => click(screen.getByRole('gridcell', { name: 'Pink' })));
    await act(() => settle());
    expect(trigger().textContent).toBe('Blue');
  });

  it('an agent can find it, read it and pick a color', async () => {
    const agent = createAgent();
    const onValueChange = rstest.fn();
    render(<Picker defaultValue='red' onValueChange={onValueChange} />);
    await act(() => settle());
    const entries = agent
      .snapshot()
      .filter(
        entry => !entry.offPage && entry.component !== 'more' && entry.component !== 'closed',
      );
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref}`).toBeTruthy();
    }
    expect(entries.map(entry => entry.label)).toEqual(['Label color']);

    const result = await agent.act({
      steps: [{ ref: 'Label color', action: 'setValue', args: ['teal'] }],
    });
    expect(result.ok, result.error?.message).toBe(true);
    expect(trigger().textContent).toBe('Teal');
    expect(onValueChange.mock.calls[0]?.[1]).toMatchObject({ source: 'agent' });

    // The bridge waits about three seconds for a refused value before it reports "didn't take".
    const bad = await agent.act({
      steps: [{ ref: 'Label color', action: 'setValue', args: ['#ff0000'] }],
    });
    expect(bad.ok).toBe(false);
    expect(trigger().textContent).toBe('Teal');
  }, 10000);
});
