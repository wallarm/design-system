// Lab-only checks; the DS tests run on the twin as `*.ds.test.tsx`.
import type { FC } from 'react';
import { afterEach, describe, expect, it } from '@rstest/core';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as DsStories from '../../../components/CodeSnippet/CodeSnippet.stories';
import { labStory } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import { scrollAreaParity } from '../../testing/scrollAreaParity';
import { CodeSnippetActions, CodeSnippetCode } from '.';
import * as LabStories from './CodeSnippet.stories';
import { CodeSnippetContent } from './CodeSnippetContent';
import { CodeSnippetFullscreenButton } from './CodeSnippetFullscreenButton';
import { CodeSnippetRoot } from './CodeSnippetRoot';
import { CodeSnippetWrapButton } from './CodeSnippetWrapButton';

const { default: _meta, ...stories } = LabStories;

// DS CodeSnippetContent clips the viewport from the content (`[&_[data-part=viewport]…]`), which
// lookParity can't move onto the viewport; the lab writes it on the viewport itself.
const CLIP = '[&:not([data-overflow-x]):not([data-overflow-y])]:!overflow-clip';
const area = scrollAreaParity();
const PARITY = {
  // The lab Button and ToggleButton carry a data-slot; the DS ones are named by the Ark part around them.
  aliases: { 'tooltip-trigger': 'button', toggle: 'button', 'dialog-trigger': 'button' },
  classAliases: {
    ...area.classAliases,
    '[&_[data-part=viewport]:not([data-overflow-x]):not([data-overflow-y])]:!overflow-clip': '',
  },
  labOnlyClasses: {
    ...area.labOnlyClasses,
    'scroll-area-viewport': `${area.labOnlyClasses['scroll-area-viewport']} ${CLIP}`,
    // DS CodeSnippetTabs' `[&_[data-part=indicator]]:bottom-0`, which lookParity moves onto the indicator.
    'tabs-list': (el: Element) =>
      el.getAttribute('role') === 'tablist' ? '[&_[data-slot=tabs-indicator]]:bottom-0' : '',
    // The part recipes' `aria-disabled:` / `data-disabled:` tokens (as Button.test.tsx).
    button: (el: Element) =>
      [...el.classList].filter(token => /^(aria|data)-disabled:/.test(token)).join(' '),
  },
  ignoreAttrs: {
    // Zag writes the corner `visible` before its first measure, which jsdom never reaches (ScrollArea).
    'scroll-area-corner': ['data-state'],
    // The lab buttons' state attributes no DS class reads (Button/API.md, ToggleButton/API.md).
    button: ['data-disabled', 'aria-disabled', 'aria-pressed'],
  },
};

describe('Look parity with components/CodeSnippet CodeSnippet', () => {
  it.each(Object.keys(stories))('%s looks the same', async name => {
    const Ds = (DsStories as unknown as Record<string, FC>)[name] as FC;
    const lab = (stories as Record<string, unknown>)[name];
    expect(await lookParity(labStory(lab), <Ds />, PARITY)).toBe('');
  });
});

// Zag's trap returned focus to what had it on entry; the kernel trap leaves that to the frame.
describe('Fullscreen return focus', () => {
  afterEach(cleanup);
  const nextFrame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
  const enter = async () => {
    const user = userEvent.setup();
    render(
      <CodeSnippetRoot code='const a = 1;' data-testid='s'>
        <CodeSnippetActions>
          <CodeSnippetFullscreenButton />
          <CodeSnippetWrapButton />
        </CodeSnippetActions>
        <CodeSnippetContent>
          <CodeSnippetCode />
        </CodeSnippetContent>
      </CodeSnippetRoot>,
    );
    await user.click(screen.getByTestId('s--fullscreen-button'));
    await nextFrame();
    return user;
  };

  it('a backdrop click returns focus to the fullscreen button', async () => {
    const user = await enter();
    await user.click(screen.getByTestId('s--backdrop'));
    await waitFor(() => expect(screen.getByTestId('s--fullscreen-button')).toHaveFocus());
  });

  it('Escape from another button returns focus to the fullscreen button', async () => {
    const user = await enter();
    await user.tab();
    expect(screen.getByTestId('s--wrap-button')).toHaveFocus();
    // The first Escape closes the tooltip the keyboard focus opened (a nested layer), the second exits.
    await user.keyboard('{Escape}');
    expect(screen.getByTestId('s')).toHaveClass('fixed');
    await user.keyboard('{Escape}');
    expect(screen.getByTestId('s')).not.toHaveClass('fixed');
    await waitFor(() => expect(screen.getByTestId('s--fullscreen-button')).toHaveFocus());
  });
});
