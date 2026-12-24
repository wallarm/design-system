// The bridge registry is realm-global (R253): a second copy of behaviors on one page, like a Module
// Federation version group, hears and finds the components the first copy made.
import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { fireEvent, render, screen } from '@testing-library/react';

import * as Checkbox from '../react/parts/checkbox/Checkbox';
import * as Slider from '../react/parts/slider/Slider';
import { type ObservedChange, observe } from './observe';

const cleanups: (() => void)[] = [];
afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
});

describe('registry', () => {
  it('an agent from a second copy lists components the first copy created', async () => {
    render(
      <Checkbox.Root data-testid='digest'>
        <Checkbox.Control />
        <Checkbox.Label>Send a weekly digest</Checkbox.Label>
        <Checkbox.Input data-testid='digest-input' />
      </Checkbox.Root>,
    );
    // Copy A installs its watchers.
    cleanups.push(observe(() => undefined));
    rs.resetModules();
    const copy: typeof import('./index') = await import('./index');
    expect(copy.observe).not.toBe(observe);
    const heard: ObservedChange[] = [];
    cleanups.push(copy.observe(change => heard.push(change)));
    fireEvent.click(screen.getByTestId('digest-input'));
    expect(heard).toEqual([
      expect.objectContaining({ component: 'checkbox', label: 'Send a weekly digest' }),
    ]);
    expect(copy.elementOf(heard[0]?.ref ?? '')).toBe(screen.getByTestId('digest'));
  });

  it("an agent from a second copy's snapshot lists the checkbox the first copy rendered", async () => {
    render(
      <Checkbox.Root data-testid='digest'>
        <Checkbox.Control />
        <Checkbox.Label>Send a weekly digest</Checkbox.Label>
        <Checkbox.Input />
      </Checkbox.Root>,
    );
    // Copy A installs its watchers.
    cleanups.push(observe(() => undefined));
    rs.resetModules();
    const copy: typeof import('./index') = await import('./index');
    expect(copy.createAgent().snapshot()).toEqual([
      expect.objectContaining({
        component: 'checkbox',
        label: 'Send a weekly digest',
        testId: 'digest',
        actions: ['setChecked'],
      }),
    ]);
  });

  // Review Focus 2: two copies of behaviors on one page (Module Federation version groups).
  it("a second copy's agent commits a first copy's slider once", async () => {
    const onValueCommit = rs.fn();
    render(
      <Slider.Root defaultValue={[10]} onValueCommit={onValueCommit}>
        <Slider.Control>
          <Slider.Thumb index={0} aria-label='Volume' />
        </Slider.Control>
      </Slider.Root>,
    );
    // Copy A installs its watchers.
    cleanups.push(observe(() => undefined));
    rs.resetModules();
    const copy: typeof import('./index') = await import('./index');
    const outcome = await copy
      .createAgent()
      .act({ steps: [{ ref: 'Volume', action: 'setValue', args: [40] }] });
    expect(outcome.ok).toBe(true);
    expect(onValueCommit).toHaveBeenCalledTimes(1);
    expect(onValueCommit.mock.calls[0]?.[0]).toEqual([40]);
    expect(onValueCommit.mock.calls[0]?.[1]).toMatchObject({ source: 'agent' });
  });
});
