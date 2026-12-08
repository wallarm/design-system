// The scenarios of components/InlineEdit/InlineEdit.e2e.ts on the lab stories, under the same
// titles (R364). The select, date and time editors aren't in the lab yet (coverageExemptions).
import { describe, expect, it } from '@rstest/core';
import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderStory } from '../testing/labStory';
import * as Stories from './InlineEdit.stories';

const type = async (testId: string, text: string) => {
  const input = screen.getByTestId(testId);
  await userEvent.clear(input);
  await userEvent.type(input, text);
  return input;
};
const wait = (ms: number) => act(() => new Promise(resolve => setTimeout(resolve, ms)));

describe('Interactions', () => {
  it('Should enter edit mode and commit on Enter', async () => {
    renderStory(Stories.TextEditor);
    await userEvent.click(screen.getByTestId('text--preview'));
    expect(screen.getByTestId('text--input')).toHaveFocus();
    await type('text--input', 'Payments API');
    await userEvent.keyboard('{Enter}');
    expect(screen.getByTestId('text--preview')).toHaveTextContent('Payments API');
  });

  it('Should revert on Escape', async () => {
    renderStory(Stories.TextEditor);
    await userEvent.click(screen.getByTestId('text--preview'));
    await type('text--input', 'Discarded');
    await userEvent.keyboard('{Escape}');
    expect(screen.getByTestId('text--preview')).toHaveTextContent('Checkout API');
  });

  it('Should commit on blur', async () => {
    renderStory(Stories.TextEditor);
    await userEvent.click(screen.getByTestId('text--preview'));
    await type('text--input', 'Blurred API');
    await userEvent.tab();
    expect(screen.getByTestId('text--preview')).toHaveTextContent('Blurred API');
  });

  it('Should show loading then saved during async commit', async () => {
    renderStory(Stories.Async);
    await userEvent.click(screen.getByTestId('attr--preview'));
    await type('attr--input', 'Async API');
    await userEvent.keyboard('{Enter}');
    await wait(1300);
    expect(screen.getByTestId('attr--preview')).toHaveTextContent('Async API');
  });

  it('Should surface error and stay in edit on rejected commit', async () => {
    renderStory(Stories.Async);
    await userEvent.click(screen.getByTestId('attr--preview'));
    await userEvent.clear(screen.getByTestId('attr--input'));
    await userEvent.keyboard('{Enter}');
    await wait(1300);
    expect(screen.getByTestId('attr--error')).toHaveTextContent('Name is required.');
    expect(screen.getByTestId('attr--input')).toBeVisible();
  });

  it('Should not enter edit mode when readOnly', async () => {
    renderStory(Stories.NonEditable);
    await userEvent.click(screen.getByTestId('readonly--preview'));
    expect(screen.queryByTestId('readonly--input')).toBe(null);
  });

  it('Should not enter edit mode when disabled', async () => {
    renderStory(Stories.NonEditable);
    await userEvent.click(screen.getByTestId('disabled--preview'));
    expect(screen.queryByTestId('disabled--input')).toBe(null);
  });

  it('Should keep editing with the draft when the confirmation is declined', async () => {
    renderStory(Stories.ConfirmCommit);
    await userEvent.click(screen.getByTestId('confirm-email--preview'));
    const input = await type('confirm-email--input', 'new@wallarm.com');
    await userEvent.keyboard('{Enter}');
    await userEvent.click(await screen.findByTestId('confirm-decline'));
    expect(input).toBeVisible();
    expect(input).toHaveValue('new@wallarm.com');
  });

  it('Should commit when the confirmation is accepted', async () => {
    renderStory(Stories.ConfirmCommit);
    await userEvent.click(screen.getByTestId('confirm-email--preview'));
    await type('confirm-email--input', 'new@wallarm.com');
    await userEvent.keyboard('{Enter}');
    await userEvent.click(await screen.findByTestId('confirm-accept'));
    expect(await screen.findByTestId('confirm-email--preview')).toHaveTextContent(
      'new@wallarm.com',
    );
  });

  it('Should not prompt when the submitted value is unchanged', async () => {
    renderStory(Stories.ConfirmCommit);
    await userEvent.click(screen.getByTestId('confirm-email--preview'));
    await userEvent.keyboard('{Enter}');
    expect(await screen.findByTestId('confirm-email--preview')).toBeVisible();
    expect(screen.queryByTestId('confirm-accept')).toBe(null);
  });
});

describe('Accessibility', () => {
  it('Should enter edit via keyboard activation', async () => {
    renderStory(Stories.TextEditor);
    screen.getByTestId('text--preview').focus();
    await userEvent.keyboard('{Enter}');
    expect(screen.getByTestId('text--input')).toHaveFocus();
  });

  it('Should cancel edit via Escape', async () => {
    renderStory(Stories.TextEditor);
    await userEvent.click(screen.getByTestId('text--preview'));
    await userEvent.keyboard('{Escape}');
    expect(screen.getByTestId('text--preview')).toBeVisible();
  });

  it('Should reach the preview in tab order and expose the editor name', async () => {
    renderStory(Stories.TextEditor);
    await userEvent.tab();
    expect(screen.getByTestId('text--preview')).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus();
  });

  it('Should restore focus to the editor when the confirmation dialog closes on decline', async () => {
    renderStory(Stories.ConfirmCommit);
    await userEvent.click(screen.getByTestId('confirm-email--preview'));
    const input = await type('confirm-email--input', 'new@wallarm.com');
    await userEvent.keyboard('{Enter}');
    const decline = await screen.findByTestId('confirm-decline');
    await wait(50);
    expect(input).not.toHaveFocus();
    await userEvent.click(decline);
    await wait(50);
    expect(input).toHaveFocus();
  });
});
