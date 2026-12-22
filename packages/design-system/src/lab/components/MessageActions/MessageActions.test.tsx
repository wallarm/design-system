import type { FC } from 'react';
import { describe, expect, it } from '@rstest/core';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as DsStories from '../../../components/MessageActions/MessageActions.stories';
import { labStory } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import { scrollAreaParity } from '../../testing/scrollAreaParity';
import * as LabStories from './MessageActions.stories';

const NAMES = ['User', 'Wally', 'Visible', 'PressedFeedback', 'Analytics'] as const;

// The lab Button's kernel owns the action's data-slot (`button`), see MessageAction.tsx. As in
// lab/components/Button's parity: `data-disabled` / `aria-disabled` and the part recipes' `aria-disabled:` /
// `data-disabled:` tokens are lab-only (no DS class reads them), compared on neither side.
const base = {
  aliases: { 'message-action': 'button' },
  ignoreAttrs: { button: ['data-disabled', 'aria-disabled'] },
  labOnlyClasses: {
    button: (el: Element) =>
      [...el.classList].filter(token => /^(aria|data)-disabled:/.test(token)).join(' '),
  },
};

describe('Look parity with components/MessageActions', () => {
  it.each(NAMES)('%s looks the same', async name => {
    const Ds = (DsStories as unknown as Record<string, FC>)[name] as FC;
    expect(await lookParity(labStory(LabStories[name]), <Ds />, base)).toBe('');
  });

  it('the hovered action with its tooltip looks the same', async () => {
    const Ds = DsStories.Wally as unknown as FC;
    const prepare = async () => {
      await userEvent.hover(screen.getByTestId('wally-actions--up'));
      await screen.findByRole('tooltip');
    };
    expect(await lookParity(labStory(LabStories.Wally), <Ds />, { ...base, prepare })).toBe('');
  });

  it('the open more menu looks the same', async () => {
    const Ds = DsStories.Wally as unknown as FC;
    // The menu's scroll area as in lab/components/DropdownMenu's parity.
    const scrollArea = scrollAreaParity({ position: 'static' });
    const menu = {
      ...base,
      classAliases: scrollArea.classAliases,
      labOnlyClasses: { ...base.labOnlyClasses, ...scrollArea.labOnlyClasses },
      ignoreAttrs: { ...base.ignoreAttrs, 'scroll-area-corner': ['data-state'] },
    };
    const prepare = async () => {
      await userEvent.click(screen.getByTestId('wally-actions--more'));
      await screen.findByRole('menu');
    };
    expect(await lookParity(labStory(LabStories.Wally), <Ds />, { ...menu, prepare })).toBe('');
  });
});
