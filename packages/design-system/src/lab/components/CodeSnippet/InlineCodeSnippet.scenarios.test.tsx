// The InlineCodeSnippet scenario of components/CodeSnippet/CodeSnippet.e2e.ts on the lab stories,
// under the same title. The block CodeSnippet's are in CodeSnippet.scenarios.test.tsx.
import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { cleanup, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderStory } from '../../testing/labStory';
import * as Stories from './InlineCodeSnippet.stories';

afterEach(() => {
  rs.unstubAllGlobals();
});

describe('InlineCodeSnippet', () => {
  it('Click copies when copyable, no copy when non-copyable', async () => {
    const writeText = rs.fn(() => Promise.resolve());
    rs.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });

    renderStory(Stories.Default);
    await userEvent.click(screen.getByTestId('inline-code-copyable'));
    expect(await screen.findByText('Copied')).toBeVisible();
    expect(writeText).toHaveBeenCalledWith('npm install @wads/ui');
    cleanup();

    renderStory(Stories.NonCopyable);
    await userEvent.click(screen.getByTestId('inline-code-non-copyable'));
    expect(screen.queryByText('Copied')).toBe(null);
    expect(writeText).toHaveBeenCalledOnce();
  });
});
