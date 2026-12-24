// The CodeSnippet scenarios of components/CodeSnippet/CodeSnippet.e2e.ts on the lab stories, under
// the same titles. jsdom has no layout, so wrapping is read off the code's class (`whitespace-pre-wrap`)
// and the clipped lines are counted as rows of the code.
import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderStory } from '../../testing/labStory';
import * as Stories from './CodeSnippet.stories';

afterEach(() => {
  rs.unstubAllGlobals();
});

const rows = (snippet: string) =>
  screen.getByTestId(`${snippet}--code`).querySelectorAll('code > div').length;

describe('CodeSnippet', () => {
  it('Copy button - copies code and shows tooltip', async () => {
    const writeText = rs.fn(() => Promise.resolve());
    rs.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
    renderStory(Stories.WithTabsAndActions);

    const copy = screen.getByTestId('tabs-snippet--copy-button');
    expect(copy).toHaveAccessibleName('Copy code');
    await userEvent.click(copy);

    expect(await screen.findByText('Copied')).toBeVisible();
    expect(writeText).toHaveBeenCalledWith(
      'npx wasd-new@latest add code-snippet inline-code-snippet button',
    );
  });

  it('Wrap button - toggles line wrapping', async () => {
    renderStory(Stories.WithTabsAndActions);

    const wrap = screen.getByTestId('tabs-snippet--wrap-button');
    expect(wrap).toHaveAccessibleName('Toggle line wrapping');
    expect(screen.getByTestId('tabs-snippet--code')).not.toHaveClass('whitespace-pre-wrap');

    await userEvent.click(wrap);

    expect(screen.getByTestId('tabs-snippet--code')).toHaveClass('whitespace-pre-wrap');
  });

  it('Fullscreen button - enters and exits fullscreen', async () => {
    renderStory(Stories.WithTabsAndActions);

    const button = screen.getByTestId('tabs-snippet--fullscreen-button');
    expect(button).toHaveAccessibleName('Enter full screen');
    await userEvent.click(button);

    expect(button).toHaveAccessibleName('Exit full screen');
    expect(screen.getByTestId('tabs-snippet')).toHaveClass('fixed');

    await userEvent.keyboard('{Escape}');

    expect(button).toHaveAccessibleName('Enter full screen');
    expect(screen.getByTestId('tabs-snippet')).not.toHaveClass('fixed');
  });

  it('Show more/less - expands and collapses', async () => {
    renderStory(Stories.ShowMore);

    const button = screen.getByTestId('show-more-clipped--show-more-button');
    expect(button).toHaveTextContent('Show more (5 lines)');
    expect(rows('show-more-clipped')).toBe(7);

    await userEvent.click(button);
    expect(rows('show-more-clipped')).toBe(12);
    expect(button).toHaveTextContent('Show less');

    await userEvent.click(button);
    expect(rows('show-more-clipped')).toBe(7);

    // 9 lines at maxLines 7 hide only 2, under the threshold of 3: no button.
    const second = screen.getByTestId('show-more-threshold');
    expect(within(second).queryByRole('button', { name: /Show more/ })).toBeNull();
    expect(rows('show-more-threshold')).toBe(9);
  });

  it('Tab switching - changes displayed code', async () => {
    renderStory(Stories.WithTabsAndActions);
    const code = screen.getByTestId('tabs-snippet--code');
    expect(code).toHaveTextContent('npx wasd-new@latest');

    for (const [tab, text] of [
      ['pnpm', 'pnpm dlx wasd-new@latest'],
      ['yarn', 'yarn dlx wasd-new@latest'],
      ['bun', 'bunx wasd-new@latest'],
    ] as const) {
      await userEvent.click(screen.getByRole('tab', { name: tab }));
      expect(code).toHaveTextContent(text);
    }
  });
});
