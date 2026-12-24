// The scenarios of components/ChatInput/ChatInput.e2e.ts on the lab stories, under the same titles
// (R364). jsdom has no pixels: the visual ones check what the screenshot shows (the box, the draft,
// the Send / Stop button, the tooltip, the context bar, the settings trigger); `lab:a11y` checks the
// look.
import { describe, expect, it } from '@rstest/core';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { byTestId } from '../../testing/dom';
import { renderStory } from '../../testing/labStory';
import * as Stories from './ChatInput.stories';

const textarea = () => byTestId('chat-input--textarea', HTMLTextAreaElement);
const submit = () => byTestId('chat-input--submit', HTMLButtonElement);

describe('Visual', () => {
  it('Should render default state correctly', () => {
    renderStory(Stories.Default);
    expect(textarea()).toHaveValue('');
    expect(textarea()).toHaveAttribute('placeholder', 'Ask Wally...');
    expect(submit()).toBeDisabled();
    expect(screen.getByTestId('chat-input--disclaimer')).toHaveTextContent(
      'Wally can make mistakes; always verify.',
    );
  });

  it('Should render focused ring correctly', () => {
    renderStory(Stories.Default);
    textarea().focus();
    expect(textarea()).toHaveFocus();
    expect(screen.getByTestId('chat-input--box')).toHaveClass(
      'has-[textarea:focus]:ring-3',
      'has-[textarea:focus]:ring-focus-primary',
    );
  });

  it('Should render multi-row draft correctly', () => {
    renderStory(Stories.Typing);
    expect(textarea().value.split('\n')).toHaveLength(3);
    expect(submit()).toBeEnabled();
  });

  it('Should render streaming state correctly', () => {
    renderStory(Stories.Streaming);
    expect(submit()).toHaveAccessibleName('Stop response');
    expect(submit()).toBeEnabled();
  });

  it('Should render stop tooltip on hover correctly', async () => {
    renderStory(Stories.Streaming);
    await userEvent.hover(submit());
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Stop response Esc');
  });

  it('Should render with context correctly', () => {
    renderStory(Stories.WithContext);
    const bar = screen.getByTestId('chat-input--context');
    expect(bar).toHaveTextContent('Attacks');
    expect(bar).toHaveTextContent('Incidents');
    expect(bar.lastElementChild).toBe(screen.getByTestId('chat-input--box'));
  });

  it('Should render with settings correctly', () => {
    renderStory(Stories.WithSettings);
    const box = screen.getByTestId('chat-input--box');
    expect(box).toContainElement(screen.getByTestId('permissions--trigger'));
    expect(box.lastElementChild).toBe(submit());
  });
});

describe('Interactions', () => {
  it('Should submit message when Enter is pressed', async () => {
    renderStory(Stories.Default);
    await userEvent.type(textarea(), 'Hello Wally{Enter}');
    expect(textarea()).toHaveValue('');
    expect(textarea()).toHaveFocus();
  });

  it('Should insert newline when Shift+Enter is pressed', async () => {
    renderStory(Stories.Default);
    await userEvent.type(textarea(), 'line one{Shift>}{Enter}{/Shift}line two');
    expect(textarea()).toHaveValue('line one\nline two');
  });

  it('Should stop response when Esc is pressed', async () => {
    renderStory(Stories.Default);
    await userEvent.type(textarea(), 'Hello Wally{Enter}');
    expect(submit()).toHaveAccessibleName('Stop response');
    await userEvent.keyboard('{Escape}');
    expect(submit()).toHaveAccessibleName('Send');
  });
});

describe('Accessibility', () => {
  it('Should be announced as Send or Stop response via accessible name', async () => {
    renderStory(Stories.Default);
    expect(submit()).toHaveAccessibleName('Send');
    expect(submit()).toBeDisabled();

    await userEvent.type(textarea(), 'Hello');
    expect(submit()).toBeEnabled();
    await userEvent.click(submit());
    expect(submit()).toHaveAccessibleName('Stop response');

    await userEvent.click(submit());
    expect(submit()).toHaveAccessibleName('Send');
  });

  it('Should return focus to the textarea when Stop is pressed with an empty draft', async () => {
    renderStory(Stories.Default);
    await userEvent.type(textarea(), 'Hello{Enter}');
    submit().focus();
    await userEvent.keyboard('{Enter}');
    expect(submit()).toHaveAccessibleName('Send');
    expect(textarea()).toHaveFocus();
  });
});
