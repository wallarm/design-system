import type { FC } from 'react';
import { describe, expect, it } from '@rstest/core';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { typeText } from '@wallarm-org/behaviors/testing';
import { Playground as PlaygroundStory } from './AgentPlayground.stories';

const Playground = PlaygroundStory as unknown as FC;

const output = () => screen.getByTestId('agent-output').textContent ?? '';

const press = async (testId: string) => {
  await act(async () => {
    fireEvent.click(screen.getByTestId(testId));
  });
};

// The act and undo handlers resolve after frames, so wait for the output to change.
const settle = async (before: string) => {
  for (let i = 0; i < 100 && output() === before; i++) {
    await act(() => new Promise(resolve => setTimeout(resolve, 10)));
  }
};

const volume = () => within(screen.getByTestId('volume')).getByRole('slider');
const terms = () => within(screen.getByTestId('terms')).getByRole('checkbox');

describe('Agent playground', () => {
  it('snapshot lists the lab twins', async () => {
    render(<Playground />);
    await press('agent-snapshot');
    const components = (JSON.parse(output()) as { component: string }[]).map(
      entry => entry.component,
    );
    expect(components).toEqual(
      expect.arrayContaining(['checkbox', 'select', 'tabs', 'slider', 'native-field', 'dialog']),
    );
  });

  it('act runs the example steps and undo reverts them', async () => {
    render(<Playground />);
    expect(volume()).toHaveAttribute('aria-valuenow', '20');

    let before = output();
    await press('agent-act');
    await settle(before);
    expect(terms()).toBeChecked();
    expect(volume()).toHaveAttribute('aria-valuenow', '40');
    expect(output()).toContain('"ok": true');

    before = output();
    await press('agent-undo');
    await settle(before);
    expect(terms()).not.toBeChecked();
    expect(volume()).toHaveAttribute('aria-valuenow', '20');
  });

  it('the dialog starts closed', () => {
    render(<Playground />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('typing / in the chat box lists agent commands, and sel narrows them to the select', async () => {
    render(<Playground />);
    (screen.getByTestId('agent-chat--input') as HTMLTextAreaElement).focus();
    await act(() => typeText(document, '/'));
    await act(() => new Promise(resolve => setTimeout(resolve, 250)));
    expect(screen.getByRole('listbox')).toBeVisible();
    await act(() => typeText(document, 'sel'));
    // The menu loads commands 150 ms after the last key.
    await act(() => new Promise(resolve => setTimeout(resolve, 250)));
    const options = within(screen.getByRole('listbox'))
      .getAllByRole('option')
      .map(option => option.textContent);
    expect(options).toContain('Role — setValue');
    expect(options.every(text => !text?.includes('Accept the terms'))).toBe(true);
  });
});
