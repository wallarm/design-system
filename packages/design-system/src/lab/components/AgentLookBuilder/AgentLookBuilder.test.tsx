// The lab AgentLookBuilder is the DS kit re-exported. This pins the oracle (same exports), look
// parity for both DS stories (the AnyLook picker on the lab Select and Button), and the lab picker's
// behavior by test id.
import type { ReactElement } from 'react';

import { afterAll, beforeAll, describe, expect, it } from '@rstest/core';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import * as DsIndex from '../../../components/AgentLookBuilder';
import * as DsStories from '../../../components/AgentLookBuilder/AgentLookBuilder.stories';
import { setPropLibrary } from '../../../lib/agent-characters/propOf';
import { labStory, renderStory, storyComponent } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import { setAgentMotion } from '../AgentAvatar';
import * as Stories from './AgentLookBuilder.stories';
import * as LabIndex from './index';

const Ds = {
  Library: storyComponent(DsStories, 'Library'),
  AnyLook: storyComponent(DsStories, 'AnyLook'),
};

// The lab Select draws its hidden native select with the kernel's slot (lab/components/Select/API.md → Look).
// The lab Button adds a `button` slot the DS one lacks (lab/components/Button/Button.test.tsx), so Random is
// compared by its classes below instead.
const SELECT_PARITY = { ignoreSlots: ['select-hidden-select', 'button'] };

// The live 72 px character holds still only with motion off.
beforeAll(() => setAgentMotion(false));
afterAll(() => {
  setAgentMotion(true);
  setPropLibrary(null);
});

describe('Public API', () => {
  it('exports what the DS index exports, the same values', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
    const lab = new Map(Object.entries(LabIndex));
    for (const [key, value] of Object.entries(DsIndex)) expect(lab.get(key)).toBe(value);
  });
});

describe('Look parity with components/AgentLookBuilder stories', () => {
  it('Library', async () => {
    expect(await lookParity(labStory(Stories.Library), <Ds.Library />)).toBe('');
  });

  it('AnyLook: the lab Select and Button picker looks as the DS one', async () => {
    expect(await lookParity(labStory(Stories.AnyLook), <Ds.AnyLook />, SELECT_PARITY)).toBe('');
  });

  // The lab Button's `aria-disabled:` / `data-disabled:` recipe tokens are lab only, as in
  // lab/components/Button/Button.test.tsx.
  it('AnyLook: Random has the DS Button classes', () => {
    const classes = (tree: ReactElement) => {
      const { unmount } = render(tree);
      const random = [...screen.getByTestId('any-look--random').classList]
        .filter(token => !/^(aria|data)-disabled:/.test(token))
        .sort()
        .join(' ');
      unmount();
      return random;
    };
    expect(classes(labStory(Stories.AnyLook))).toBe(classes(<Ds.AnyLook />));
  });
});

describe('AnyLook (lab Select, Button)', () => {
  const paths = (id: string) => screen.getByTestId(id).querySelectorAll('path').length;

  it('shows the first look with no issue, and redraws the glyphs on a new shape', async () => {
    renderStory(Stories.AnyLook);
    expect(screen.getByTestId('any-look--issues')).toBeEmptyDOMElement();
    const shape = within(screen.getByTestId('any-look')).getByRole('combobox', { name: 'Shape' });
    const before = screen.getByTestId('any-look--glyph-24').innerHTML;

    await userEvent.click(shape);
    await userEvent.click(screen.getByRole('option', { name: 'Dome' }));
    expect(shape).toHaveTextContent('Dome');
    expect(screen.getByTestId('any-look--glyph-24').innerHTML).not.toBe(before);
    expect(paths('any-look--avatar')).toBeGreaterThan(0);
  });

  it('never offers coral, and flags a dome with antennae as a second Wally', async () => {
    renderStory(Stories.AnyLook);
    const picker = within(screen.getByTestId('any-look'));

    await userEvent.click(picker.getByRole('combobox', { name: 'Colour' }));
    expect(screen.queryByRole('option', { name: /coral/i })).toBeNull();
    await userEvent.keyboard('{Escape}');

    await userEvent.click(picker.getByRole('combobox', { name: 'Shape' }));
    await userEvent.click(screen.getByRole('option', { name: 'Dome' }));
    await userEvent.click(picker.getByRole('combobox', { name: 'Prop' }));
    await userEvent.click(screen.getByRole('option', { name: /^Antennae/ }));
    expect(screen.getByTestId('any-look--issues')).toHaveTextContent(
      'A dome with antennae reads as a second Wally.',
    );
  });

  it('Random draws a new look with no issue', async () => {
    renderStory(Stories.AnyLook);
    const looks = new Set<string>();
    for (let i = 0; i < 4; i++) {
      await userEvent.click(screen.getByTestId('any-look--random'));
      looks.add(screen.getByTestId('any-look--glyph-24').innerHTML);
      expect(screen.getByTestId('any-look--issues')).toBeEmptyDOMElement();
    }
    expect(looks.size).toBeGreaterThan(1);
  });
});
