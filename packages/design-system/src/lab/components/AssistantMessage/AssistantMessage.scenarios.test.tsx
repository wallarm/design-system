// The scenarios of components/AssistantMessage/AssistantMessage.e2e.ts on the lab stories, under
// the same titles (R364). jsdom has no pixels: the visual ones check what the screenshot shows (the
// parts, their state and the classes that draw it); `lab:a11y` checks the look. The hover and focus
// reveal of the actions is read off the classes that drive it (the DS MessageActions classes).
import { describe, expect, it, onTestFinished, rs } from '@rstest/core';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { defined } from '../../testing/dom';
import { renderStory, runFor, withFakeTimers } from '../../testing/labStory';
import * as Stories from './AssistantMessage.stories';

const highlighted = async (testId: string) => {
  await waitFor(
    () => expect(screen.getByTestId(testId).querySelector('.text-syntax-string')).not.toBeNull(),
    { timeout: 5_000 },
  );
};

describe('Visual', () => {
  it('Should render the answer prose correctly', () => {
    renderStory(Stories.AnswerProse);
    const content = screen.getByTestId('prose--content');
    expect(within(content).getByRole('heading')).toHaveTextContent(
      'Blocked attacks, last 24 hours',
    );
    expect(within(content).getAllByRole('listitem')).toHaveLength(3);
  });

  it('Should render the reasoning collapsed and expanded correctly', () => {
    renderStory(Stories.WithReasoning);
    expect(screen.getAllByTestId('collapsed--chain-of-thought--step')[0]).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    expect(screen.getAllByTestId('expanded--chain-of-thought--step')[0]).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });

  it('Should render the actions visible correctly', () => {
    renderStory(Stories.WithActionsVisible);
    const actions = screen.getByTestId('with-actions--actions');
    expect(actions).toHaveClass('opacity-100');
    expect(actions).not.toHaveClass('opacity-0');
  });

  it('Should render the approval card at full width correctly', () => {
    renderStory(Stories.WithApproval);
    const card = screen.getByTestId('with-approval--approval-card');
    expect(card).toBeVisible();
    expect(screen.getByTestId('with-approval')).toHaveClass(
      '[&>[data-slot=approval-card]]:self-stretch',
    );
    expect(card).toHaveAttribute('data-slot', 'approval-card');
  });

  it('Should render the streaming state correctly', () => {
    renderStory(Stories.Streaming);
    expect(screen.getByTestId('streaming')).toHaveAttribute('aria-busy', 'true');
  });

  it('Should render the loader correctly', () => {
    renderStory(Stories.Loading);
    expect(screen.getByTestId('loading--loader')).toHaveTextContent('Working...');
  });

  it('Should render the error with Retry correctly', () => {
    renderStory(Stories.ErrorState);
    expect(screen.getByTestId('error--error--retry')).toBeVisible();
  });

  it('Should render the markdown elements correctly', async () => {
    renderStory(Stories.Markdown);
    await highlighted('markdown--code-block');
    expect(screen.getByTestId('markdown--table')).toBeVisible();
  });

  it('Should render markdown in the chain of thought correctly', () => {
    renderStory(Stories.MarkdownInChainOfThought);
    const code = screen.getAllByTestId('cot-markdown--chain-of-thought--step--inline-code')[0];
    expect(code).toBeVisible();
    expect(code).toHaveClass('text-text-secondary');
  });

  it('Should render unsafe markdown as inert text correctly', () => {
    renderStory(Stories.MarkdownUnsafeContent);
    const message = screen.getByTestId('unsafe-markdown');
    expect(message).toHaveTextContent('<script>alert(1)</script>');
    expect(message.querySelectorAll('img, script, iframe')).toHaveLength(0);
  });

  it('Should render custom markdown elements correctly', () => {
    renderStory(Stories.MarkdownCustomElements);
    const message = screen.getByTestId('custom-markdown');
    expect(screen.getByTestId('custom-markdown--link')).toHaveAttribute(
      'data-analytics-id',
      'wally.answer.link',
    );
    expect(message.querySelectorAll('img')).toHaveLength(1);
    expect(message).toHaveTextContent('tracker');
  });
});

describe('Streaming stories', () => {
  withFakeTimers();

  // The story grows the text 6 characters per 40ms timer, one timer per render.
  const finish = async () => {
    const message = screen.getByTestId('markdown-streaming');
    for (let i = 0; i < 500 && message.getAttribute('aria-busy') === 'true'; i++) await runFor(40);
  };

  it('Should render streamed markdown once the stream ends correctly', async () => {
    renderStory(Stories.MarkdownStreaming);
    const message = screen.getByTestId('markdown-streaming');
    expect(message).toHaveAttribute('aria-busy', 'true');
    await finish();
    expect(message).toHaveAttribute('aria-busy', 'false');
    expect(screen.getByTestId('markdown-streaming--code-block--copy-button')).toBeVisible();
  });

  it('Should replay the stream when Replay is clicked', async () => {
    const user = userEvent.setup({ delay: null });
    renderStory(Stories.MarkdownStreaming);
    const message = screen.getByTestId('markdown-streaming');
    await finish();
    expect(message).toHaveAttribute('aria-busy', 'false');
    await user.click(screen.getByTestId('markdown-streaming--replay'));
    expect(message).toHaveAttribute('aria-busy', 'true');
    await finish();
    expect(message).toHaveAttribute('aria-busy', 'false');
  });
});

describe('Interactions', () => {
  it('Should reveal the actions when the message is hovered', async () => {
    renderStory(Stories.WithActionsOnHover);
    const actions = screen.getByTestId('hover-actions--actions');
    expect(actions).toHaveClass('opacity-0', 'group-hover/message:opacity-100');
    await userEvent.hover(screen.getByTestId('hover-actions--content'));
    expect(screen.getByTestId('hover-actions')).toHaveClass('group/message');
  });

  it('Should expand the reasoning when its step is clicked', async () => {
    renderStory(Stories.WithReasoning);
    const step = defined(screen.getAllByTestId('collapsed--chain-of-thought--step')[0]);
    await userEvent.click(step);
    expect(step).toHaveAttribute('aria-expanded', 'true');
  });

  it('Should copy the code block when the copy button is clicked', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: () => Promise.resolve() },
    });
    renderStory(Stories.Markdown);
    await highlighted('markdown--code-block');
    await userEvent.click(screen.getByTestId('markdown--code-block--copy-button'));
    expect(await screen.findByText('Copied')).toBeVisible();
  });
});

describe('Accessibility', () => {
  it('Should be named Wally via its article role', () => {
    renderStory(Stories.AnswerProse);
    expect(screen.getByRole('article', { name: 'Wally' })).toBe(screen.getByTestId('prose'));
  });

  it('Should reveal the actions via keyboard focus', async () => {
    // jsdom lays nothing out: the toolbar's roving tabindex skips zero-size buttons.
    const width = rs.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(20);
    const height = rs.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(20);
    onTestFinished(() => {
      width.mockRestore();
      height.mockRestore();
    });
    renderStory(Stories.WithActionsOnHover);
    const actions = screen.getByTestId('hover-actions--actions');
    expect(actions).toHaveClass('opacity-0', 'focus-within:opacity-100');
    await userEvent.tab();
    expect(within(actions).getByRole('button', { name: 'Copy' })).toHaveFocus();
  });

  it('Should announce the loader as a status', () => {
    renderStory(Stories.Loading);
    expect(screen.getByRole('status')).toHaveTextContent('Working...');
  });

  it('Should announce the error as an alert with a named Retry button', () => {
    renderStory(Stories.ErrorState);
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('The connection was lost');
    expect(within(alert).getByRole('button', { name: 'Retry' })).toBeVisible();
  });

  it('Should be reachable via Tab key for links and the copy button', async () => {
    renderStory(Stories.Markdown);
    await highlighted('markdown--code-block');
    const docs = defined(screen.getAllByTestId('markdown--link')[0]);
    const copy = screen.getByTestId('markdown--code-block--copy-button');
    for (let i = 0; i < 20 && document.activeElement !== copy; i++) await userEvent.tab();
    expect(copy).toHaveFocus();
    act(() => docs.focus());
    expect(docs).toHaveFocus();
    expect(docs).toHaveClass('focus-visible:ring-3');
  });

  it('Should be exposed as column headers via the columnheader role', async () => {
    renderStory(Stories.Markdown);
    await highlighted('markdown--code-block');
    const table = within(screen.getByTestId('markdown--table')).getByRole('table');
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map(th => th.textContent),
    ).toEqual(['IP', 'Type', 'Hits']);
  });
});
