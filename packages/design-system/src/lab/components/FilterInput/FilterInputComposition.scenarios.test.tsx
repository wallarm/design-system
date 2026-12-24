// The scenarios of components/FilterInput/__tests__/FilterInputComposition.e2e.ts on the lab
// stories, under the same titles (R364). DS skips that whole describe (its TODO); here every
// scenario runs.
// Changed from DS, which the skipped spec never caught up with:
// - A chip segment is clicked with `press`: the button stays down a frame, as under a person's (or
//   Playwright's) mouse. An open menu dismisses the frame after pointerdown, as in Ark, so a press
//   and release in one task would land the click before the dismissal (DS in jsdom does the same).
// - 'Should have combobox role' and 'Should indicate expanded state when menu open' read the
//   combobox inside `filter-input` — in DS too it is the search input, not the `filter-input` root.
// - The two-condition scenarios count 2 condition chips + 1 connector chip where the spec counts 3
//   `condition-chip`s: the AND/OR chip is `filter-input--connector-chip` in DS too.
// - 'Should toggle AND to OR when connector chip clicked' picks OR in the menu the connector opens:
//   in DS too a click opens an AND / OR menu rather than toggling.
// - 'Should open field menu when clicking empty space after chips' clicks the inner wrapper (jsdom
//   has no layout to aim a mouse at).
import { describe, expect, it } from '@rstest/core';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';

import { defined, ofType } from '../../testing/dom';
import { renderStory } from '../../testing/labStory';
import * as Stories from './stories/FilterInputComposition.stories';

const field = () => screen.getByTestId('filter-input');
const input = () => within(field()).getByRole('combobox');
const fieldMenu = () => screen.queryByTestId('filter-input--field-menu');
const chips = () => screen.queryAllByTestId('filter-input--condition-chip');
const chipWith = (text: string) => {
  const chip = chips().find(el => el.textContent?.includes(text));
  if (!chip) throw new Error(`no chip with "${text}"`);
  return chip;
};
const connectors = (text: string) =>
  screen.queryAllByTestId('filter-input--connector-chip').filter(el => el.textContent === text);

/** The first menu item, or the first one with `text`, once it is there. */
const menuItem = (text?: string) =>
  waitFor(() => {
    const item = screen
      .getAllByRole('menuitem')
      .find(el => text === undefined || el.textContent?.includes(text));
    if (!item) throw new Error(`no menu item "${text}"`);
    return item;
  });

/** Clicks a menu item and waits for its menu to hand over (the item leaves). */
const pick = async (user: UserEvent, text?: string) => {
  const item = await menuItem(text);
  await user.click(item);
  await waitFor(() => expect(item).not.toBeInTheDocument());
};

/** A click whose button stays down a frame, as a person's does. */
const press = async (user: UserEvent, target: HTMLElement) => {
  await user.pointer({ keys: '[MouseLeft>]', target });
  await act(() => new Promise(resolve => requestAnimationFrame(resolve)));
  await user.pointer({ keys: '[/MouseLeft]', target });
};

const setup = () => {
  const user = userEvent.setup();
  renderStory(Stories.Simple);
  return user;
};

const createChip = async (user: UserEvent) => {
  await user.click(input());
  await pick(user);
  await pick(user);
  await pick(user);
};

const createChipWithSelection = async (user: UserEvent, fieldText: string, valueText: string) => {
  await user.click(input());
  await pick(user, fieldText);
  await pick(user);
  await pick(user, valueText);
};

describe('Interactions', () => {
  it('Should open field menu automatically on focus', async () => {
    const user = setup();
    await user.click(input());
    expect(fieldMenu()).toBeVisible();
    expect(await menuItem()).toBeVisible();
  });

  it('Should complete full autocomplete flow: field → operator → value → chip', async () => {
    const user = setup();
    await user.click(input());
    expect(fieldMenu()).toBeVisible();
    await pick(user, 'Status');
    await pick(user);
    await pick(user, 'Active');

    const chip = chips()[0];
    expect(chip).toBeVisible();
    expect(chip).toHaveTextContent('Status');
    expect(chip).toHaveTextContent('Active');
  });

  it('Should delete chip when delete button clicked', async () => {
    const user = setup();
    await createChip(user);
    const chip = defined(chips()[0], 'a chip');
    expect(chip).toBeVisible();

    await user.hover(chip);
    const deleteButton = within(chip).getByTestId('filter-input--condition-chip--remove-button');
    expect(deleteButton).toBeVisible();
    await user.click(deleteButton);

    expect(chip).not.toBeInTheDocument();
  });

  it('Should clear all chips when clear button clicked', async () => {
    const user = setup();
    await createChip(user);
    expect(chips()[0]).toBeVisible();

    await user.hover(field());
    const clearButton = screen.getByRole('button', { name: 'Clear all filters' });
    expect(clearButton).toBeVisible();
    await user.click(clearButton);

    expect(chips()).toHaveLength(0);
  });

  it('Should open operator menu when chip operator clicked', async () => {
    const user = setup();
    await createChip(user);
    const chip = defined(chips()[0], 'a chip');
    await press(user, within(chip).getByTestId('filter-input--condition-chip--operator'));

    expect(chip).toBeVisible();
    await menuItem();
    expect(screen.getByRole('menu')).toBeVisible();
  });

  it('Should open value menu when chip value clicked', async () => {
    const user = setup();
    await createChip(user);
    const chip = defined(chips()[0], 'a chip');
    await press(user, within(chip).getByTestId('filter-input--condition-chip--value'));

    expect(chip).toBeVisible();
    await menuItem();
    expect(screen.getByRole('menu')).toBeVisible();
  });

  it('Should open field menu when chip attribute clicked', async () => {
    const user = setup();
    await createChip(user);
    const chip = defined(chips()[0], 'a chip');
    await press(user, within(chip).getByTestId('filter-input--condition-chip--attribute'));

    expect(chip).toBeVisible();
    await waitFor(() => expect(fieldMenu()).toBeVisible());
  });

  it('Should close menu when Escape pressed', async () => {
    const user = setup();
    await user.click(input());
    expect(fieldMenu()).toBeVisible();

    await user.keyboard('{Escape}');
    await waitFor(() => expect(fieldMenu()).toBeNull());
  });

  it('Should navigate menu with keyboard arrows', async () => {
    const user = setup();
    await user.click(input());
    expect(fieldMenu()).toBeVisible();

    await user.keyboard('{ArrowDown}{ArrowDown}{Enter}');
    // The second field (Priority) is picked: its operators are up.
    await waitFor(() => expect(screen.getByTestId('filter-input--operator-menu')).toBeVisible());
    expect(chips()[0]).toHaveTextContent('Priority');
  });

  it('Should refocus input after chip creation', async () => {
    const user = setup();
    await createChip(user);
    await waitFor(() => expect(input()).toHaveFocus());
  });

  it('Should create two conditions with AND chip between them', async () => {
    const user = setup();
    await createChipWithSelection(user, 'Status', 'Active');
    expect(chipWith('Status')).toBeVisible();

    await createChipWithSelection(user, 'Priority', 'Low');
    await waitFor(() => expect(chips()).toHaveLength(2));
    expect(connectors('AND')[0]).toBeVisible();
  });

  it('Should toggle AND to OR when connector chip clicked', async () => {
    const user = setup();
    await createChipWithSelection(user, 'Status', 'Active');
    await createChipWithSelection(user, 'Priority', 'Low');
    const andChip = defined(connectors('AND')[0], 'the AND chip');
    expect(andChip).toBeVisible();

    await user.click(andChip);
    await user.click(await menuItem('OR'));
    await waitFor(() => expect(connectors('OR')[0]).toBeVisible());
    expect(connectors('AND')).toHaveLength(0);
  });

  it('Should remove connector when condition is removed', async () => {
    const user = setup();
    await createChipWithSelection(user, 'Status', 'Active');
    await createChipWithSelection(user, 'Priority', 'Low');
    await waitFor(() => expect(chips()).toHaveLength(2));
    expect(connectors('AND')).toHaveLength(1);

    const statusChip = chipWith('Status');
    await user.hover(statusChip);
    await user.click(within(statusChip).getByTestId('filter-input--condition-chip--remove-button'));

    await waitFor(() => expect(chips()).toHaveLength(1));
    expect(connectors('AND')).toHaveLength(0);
  });

  it('Should open field menu when clicking empty space after chips', async () => {
    const user = setup();
    await createChip(user);
    expect(chips()[0]).toBeVisible();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());

    // The empty space after the chips is the cursor-text wrapper that holds them and the input.
    const wrapper = ofType(input().parentElement, HTMLElement, 'the input wrapper');
    await user.click(wrapper);
    await waitFor(() => expect(fieldMenu()).toBeVisible());
  });

  it('Should output Group expression with multiple conditions', async () => {
    const user = setup();
    await createChipWithSelection(user, 'Status', 'Active');
    await createChipWithSelection(user, 'Priority', 'Low');

    const debug = await screen.findByTestId('expression-debug');
    expect(debug).toBeVisible();
    const expression: unknown = JSON.parse(debug.textContent ?? '');
    expect(expression).toMatchObject({
      type: 'group',
      operator: 'and',
      children: [{ field: 'status' }, { field: 'priority' }],
    });
  });
});

describe('Accessibility', () => {
  it('Should have combobox role', () => {
    setup();
    expect(within(field()).getByRole('combobox')).toBeInTheDocument();
  });

  it('Should indicate expanded state when menu open', async () => {
    const user = setup();
    expect(input()).toHaveAttribute('aria-expanded', 'false');
    await user.click(input());
    await waitFor(() => expect(input()).toHaveAttribute('aria-expanded', 'true'));
  });

  it('Should be keyboard navigable through entire flow', async () => {
    const user = setup();
    await user.tab();
    expect(input()).toHaveFocus();
    await waitFor(() => expect(fieldMenu()).toBeVisible());

    await user.keyboard('{ArrowDown}{Enter}');
    await menuItem();
    await user.keyboard('{Enter}');
    await menuItem();
    await user.keyboard('{Enter}');

    await waitFor(() => expect(chips()[0]).toBeVisible());
  });

  it('Should announce menu items to screen readers', async () => {
    const user = setup();
    await user.click(input());
    const menu = defined(fieldMenu(), 'the field menu');
    expect(menu).toHaveAttribute('role', 'menu');
    expect(within(menu).getAllByRole('menuitem')[0]).toHaveAttribute('role', 'menuitem');
  });
});
