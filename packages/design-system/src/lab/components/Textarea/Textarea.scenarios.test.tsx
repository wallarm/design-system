// The scenarios of components/Textarea/Textarea.e2e.ts on the lab stories, under the same titles
// (R364).
import { describe, expect, it } from '@rstest/core';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderStory } from '../../testing/labStory';
import * as Stories from './Textarea.stories';

describe('Interactions', () => {
  it('Should accept text input when typed into', async () => {
    renderStory(Stories.Basic);
    const textarea = screen.getByTestId('textarea');
    await userEvent.type(textarea, 'Hello World{Enter}Multiple lines');
    expect(textarea).toHaveValue('Hello World\nMultiple lines');
  });

  it('Should not accept input when disabled', () => {
    renderStory(Stories.Disabled);
    expect(screen.getByRole('textbox')).toBeDisabled();
  });
});

describe('Accessibility', () => {
  it('Should be focusable via Tab key', async () => {
    renderStory(Stories.Basic);
    await userEvent.tab();
    expect(screen.getByTestId('textarea')).toHaveFocus();
  });

  it('Should have aria-invalid when in error state', () => {
    renderStory(Stories.WithError);
    expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
  });
});
