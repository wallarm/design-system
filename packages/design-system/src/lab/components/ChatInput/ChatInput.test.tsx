// The lab ChatInput (DS root and textarea re-exported, ChatInputSubmit on the lab Tooltip and Button)
// against the DS: the same markup and look, the same public API. The DS unit suite runs on the twin
// in ChatInput.ds.test (with the lab Dialog and Drawer), the analytics suite in
// ChatInput.analytics.test.

import { describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as DsIndex from '../../../components/ChatInput';
import { lookParity } from '../../testing/lookParity';
import { Composer } from './ChatInput.test.helpers';
import * as LabIndex from './index';

const noop = () => undefined;

const states = {
  idle: { value: '' },
  draft: { value: 'Why was 203.0.113.42 blocked?' },
  running: { value: '', isRunning: true, onStop: noop },
  disabled: { value: 'Draft kept', disabled: true },
  context: { value: '', context: <span>Attacks</span> },
  'no disclaimer': { value: '', disclaimer: null },
} as const;

// The lab Button's kernel owns the submit's data-slot (`button`), see ChatInputSubmit.tsx. As in
// lab/components/Button's parity: `data-disabled` / `aria-disabled` and the part recipes' `aria-disabled:` /
// `data-disabled:` tokens are lab-only (no DS class reads them), compared on neither side.
const base = {
  aliases: { 'chat-input-submit': 'button' },
  ignoreAttrs: { button: ['data-disabled', 'aria-disabled'] },
  labOnlyClasses: {
    button: (el: Element) =>
      [...el.classList].filter(token => /^(aria|data)-disabled:/.test(token)).join(' '),
  },
};

describe('look parity with components/ChatInput', () => {
  it.each(Object.keys(states) as (keyof typeof states)[])('%s', async name => {
    const props = { onValueChange: noop, onSubmit: noop, ...states[name] };
    expect(
      await lookParity(
        <LabIndex.ChatInput data-testid='ci' {...props}>
          <LabIndex.ChatInputTextarea />
          <LabIndex.ChatInputSubmit />
        </LabIndex.ChatInput>,
        <DsIndex.ChatInput data-testid='ci' {...props}>
          <DsIndex.ChatInputTextarea />
          <DsIndex.ChatInputSubmit />
        </DsIndex.ChatInput>,
        base,
      ),
    ).toBe('');
  });

  it('the Stop tooltip on hover', async () => {
    const props = { value: '', isRunning: true, onStop: noop, onValueChange: noop, onSubmit: noop };
    const prepare = async () => {
      await userEvent.hover(screen.getByTestId('ci--submit'));
      await screen.findByRole('tooltip');
    };
    expect(
      await lookParity(
        <LabIndex.ChatInput data-testid='ci' {...props}>
          <LabIndex.ChatInputTextarea />
          <LabIndex.ChatInputSubmit />
        </LabIndex.ChatInput>,
        <DsIndex.ChatInput data-testid='ci' {...props}>
          <DsIndex.ChatInputTextarea />
          <DsIndex.ChatInputSubmit />
        </DsIndex.ChatInput>,
        { ...base, prepare },
      ),
    ).toBe('');
  });
});

describe('Public API', () => {
  it('exports what the DS exports; the root and the textarea are the DS ones', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
    expect(LabIndex.ChatInput).toBe(DsIndex.ChatInput);
    expect(LabIndex.ChatInputTextarea).toBe(DsIndex.ChatInputTextarea);
    expect(LabIndex.ChatInputSubmit).not.toBe(DsIndex.ChatInputSubmit);
  });
});

describe('Stop tooltip on the lab Tooltip', () => {
  it('shows "Stop response Esc" on hover while running, and nothing while idle', async () => {
    const { rerender } = render(<Composer data-testid='ci' initialValue='hi' />);
    await userEvent.hover(screen.getByTestId('ci--submit'));
    expect(screen.queryByRole('tooltip')).toBeNull();

    rerender(<Composer data-testid='ci' initialValue='hi' isRunning />);
    await userEvent.unhover(screen.getByTestId('ci--submit'));
    await userEvent.hover(screen.getByTestId('ci--submit'));
    const tip = await screen.findByRole('tooltip');
    expect(tip).toHaveTextContent('Stop response Esc');
    expect(screen.getByTestId('ci--submit')).toHaveAccessibleDescription('Stop response Esc');
  });
});
