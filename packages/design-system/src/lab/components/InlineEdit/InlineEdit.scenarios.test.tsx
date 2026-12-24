// The scenarios of components/InlineEdit/InlineEdit.e2e.ts on the lab stories, under the same
// titles (R364). An outside click is a click on the page body (e2e: `page.mouse.click(5, 5)`).
import { describe, expect, it } from '@rstest/core';
import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { defined } from '../../testing/dom';
import { renderStory } from '../../testing/labStory';
import * as Stories from './InlineEdit.stories';

const type = async (testId: string, text: string) => {
  const input = screen.getByTestId(testId);
  await userEvent.clear(input);
  await userEvent.type(input, text);
  return input;
};
const wait = (ms: number) => act(() => new Promise(resolve => setTimeout(resolve, ms)));
const day = (testId: string, text: string) =>
  defined(
    screen.getAllByTestId(testId).find(el => el.textContent === text),
    `${testId} ${text}`,
  );
// The popup listens for an outside press a tick after it opens and closes a tick after it (the
// e2e's clicks take that long anyway).
const clickOutside = async () => {
  await wait(50);
  await userEvent.click(document.body);
  await wait(50);
};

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

  it('Should commit a select pick when the dropdown closes', async () => {
    renderStory(Stories.SelectEditor);
    await userEvent.click(screen.getByTestId('select--preview'));
    await userEvent.click(screen.getByRole('option', { name: 'Admin' }));
    expect(screen.getByTestId('select--preview')).toHaveTextContent('Admin');
  });

  it('Should commit a date pick when the calendar closes', async () => {
    renderStory(Stories.DateEditor);
    await userEvent.click(screen.getByTestId('date--preview'));
    await userEvent.click(day('date--day', '20'));
    await clickOutside();
    expect(screen.getByTestId('date--preview')).toHaveTextContent('20 Jun, 2026');
  });

  it('Should commit a time edit when the date-time popover closes', async () => {
    renderStory(Stories.DateTimeEditor);
    const preview = screen.getByTestId('datetime--preview');
    expect(preview).toHaveTextContent('2:30 PM');
    await userEvent.click(preview);
    const popover = screen.getByTestId('datetime--content');
    await userEvent.click(within(popover).getByRole('spinbutton', { name: 'hour' }));
    await userEvent.keyboard('5');
    await clickOutside();
    expect(screen.getByTestId('datetime--preview')).toHaveTextContent('5:30 PM');
  });

  it('Should keep the time when a day is picked from the date-time grid', async () => {
    renderStory(Stories.DateTimeEditor);
    await userEvent.click(screen.getByTestId('datetime--preview'));
    await userEvent.click(day('datetime--day', '20'));
    await clickOutside();
    expect(screen.getByTestId('datetime--preview')).toHaveTextContent('20 Jun, 2026 2:30 PM');
  });

  it('Should commit a time edit on blur', async () => {
    renderStory(Stories.TimeEditor);
    await userEvent.click(screen.getByTestId('time--preview'));
    await userEvent.click(defined(screen.getAllByRole('spinbutton', { name: 'hour' })[0], 'hour'));
    await userEvent.keyboard('9');
    await clickOutside();
    expect(screen.getByTestId('time--preview')).toHaveTextContent('9:30');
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

  it('Should park a declined select in edit mode and ask again on reclose', async () => {
    renderStory(Stories.ConfirmCommit);
    await userEvent.click(screen.getByTestId('confirm-role--preview'));
    await userEvent.click(screen.getByRole('option', { name: 'Admin' }));
    await userEvent.click(await screen.findByTestId('confirm-decline'));
    expect(screen.queryByTestId('confirm-role--preview')).toBe(null);
    expect(screen.getByTestId('confirm-role--input')).toBeVisible();
    await userEvent.click(screen.getByTestId('confirm-role--input'));
    await userEvent.click(screen.getByRole('option', { name: 'Admin' }));
    await userEvent.click(await screen.findByTestId('confirm-accept'));
    expect(await screen.findByTestId('confirm-role--preview')).toHaveTextContent('Admin');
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
