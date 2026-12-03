// The bridge registry is realm-global (R253): a second copy of behaviors on one page, like a Module
// Federation version group, hears and finds the components the first copy made.
import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { fireEvent, render, screen } from '@testing-library/react';
import * as Checkbox from '../react/parts/checkbox/Checkbox';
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
});
