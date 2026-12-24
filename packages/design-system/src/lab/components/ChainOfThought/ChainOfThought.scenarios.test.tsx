// The scenarios of components/ChainOfThought/ChainOfThought.e2e.ts on the lab stories, under the
// same titles (R364).
import { describe, expect, it } from '@rstest/core';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderStory } from '../../testing/labStory';
import * as Stories from './ChainOfThought.stories';

describe('Interactions', () => {
  it('Should expand nested content when the row is clicked', async () => {
    renderStory(Stories.Nested);
    const row = screen.getByTestId('cot-collapsed');
    expect(row).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(row);
    expect(row).toHaveAttribute('aria-expanded', 'true');
    const content = document.getElementById(row.getAttribute('aria-controls') ?? '');
    expect(content).not.toHaveAttribute('hidden');
    expect(content).toHaveTextContent('Draft rule blocks SQL injection');
  });

  it('Should animate only steps that mount as running', async () => {
    renderStory(Stories.Streaming);
    const li = (i: number) => screen.getAllByTestId('cot--step')[i]?.parentElement;
    expect(screen.getAllByTestId('cot--step')).toHaveLength(3);
    expect(li(0)).toHaveAttribute('data-status', 'done');
    expect(li(0)).not.toHaveAttribute('data-entered');
    expect(li(2)).toHaveAttribute('data-status', 'running');
    await userEvent.click(screen.getByTestId('next-step'));
    expect(screen.getAllByTestId('cot--step')).toHaveLength(4);
    expect(li(1)).not.toHaveAttribute('data-entered');
    expect(li(2)).toHaveAttribute('data-status', 'done');
    expect(li(3)).toHaveAttribute('data-status', 'running');
    expect(li(3)).toHaveAttribute('data-entered', 'true');
  });
});

describe('Accessibility', () => {
  it('Should be toggled via keyboard Enter key', async () => {
    renderStory(Stories.Controlled);
    const row = screen.getByTestId('cot--step');
    row.focus();
    await userEvent.keyboard('{Enter}');
    expect(row).toHaveAttribute('aria-expanded', 'true');
    await userEvent.keyboard('{Enter}');
    expect(row).toHaveAttribute('aria-expanded', 'false');
  });

  it('Should be toggled via keyboard Space key', async () => {
    renderStory(Stories.Controlled);
    const row = screen.getByTestId('cot--step');
    row.focus();
    await userEvent.keyboard(' ');
    expect(row).toHaveAttribute('aria-expanded', 'true');
  });
});
