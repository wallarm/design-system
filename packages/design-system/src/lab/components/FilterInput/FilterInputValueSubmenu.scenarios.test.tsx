// The scenarios of components/FilterInput/__tests__/FilterInputValueSubmenu.e2e.ts on the lab
// stories, under the same titles (R364). The Visual ones are screenshots (`dsScenarios` skips them).
// The outside click that commits the values is a `press`: the button stays down a frame, as under a
// person's (or Playwright's) mouse; an open menu dismisses the frame after pointerdown, as in Ark.
import { describe, expect, it } from '@rstest/core';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';

import { defined } from '../../testing/dom';
import { renderStory } from '../../testing/labStory';
import * as Stories from './stories/FilterInput.stories';

const item = (name: RegExp) => screen.findByRole('menuitem', { name });

/** A click whose button stays down a frame, as a person's does. */
const press = async (user: UserEvent, target: HTMLElement) => {
  await user.pointer({ keys: '[MouseLeft>]', target });
  await act(() => new Promise(resolve => requestAnimationFrame(resolve)));
  await user.pointer({ keys: '[/MouseLeft]', target });
};

/** Field → operator (`is any of` = IN, multi-select) → value menu. */
const openValueMenu = async () => {
  const user = userEvent.setup();
  renderStory(Stories.NestedValueSubmenu);
  await user.click(within(screen.getByTestId('filter-input')).getByRole('combobox'));
  await user.click(await item(/^Attack type$/));
  await user.click(await item(/^is any of IN$/));
  return user;
};

const openSqlSubmenu = async (user: UserEvent) => {
  const parent = await item(/^SQL injection$/);
  expect(parent).toBeVisible();
  await user.hover(parent);
  expect(await item(/^All SQL injection$/)).toBeVisible();
};

const chipValue = () =>
  within(defined(screen.getAllByTestId('filter-input--condition-chip')[0], 'a chip')).getByTestId(
    'filter-input--condition-chip--value',
  );

describe('Interactions', () => {
  it('opens a parent category submenu on hover', async () => {
    const user = await openValueMenu();
    await openSqlSubmenu(user);
    expect(await item(/^Union-based SQLi$/)).toBeVisible();
  });

  it('"All SQL injection" checks every child and the chip collapses to the parent label', async () => {
    const user = await openValueMenu();
    await openSqlSubmenu(user);
    await user.click(await item(/^All SQL injection$/));
    // Blur to commit the multi-select.
    await press(user, document.body);

    await waitFor(() => expect(chipValue()).toHaveTextContent(/^SQL injection$/));
  });

  it('selecting a single leaf shows that leaf label, not the category', async () => {
    const user = await openValueMenu();
    await openSqlSubmenu(user);
    await user.click(await item(/^Union-based SQLi$/));
    await press(user, document.body);

    await waitFor(() => expect(chipValue()).toHaveTextContent(/^Union-based SQLi$/));
  });

  it('a partially-selected category enumerates its leaves (no count)', async () => {
    const user = await openValueMenu();
    await openSqlSubmenu(user);
    await user.click(await item(/^Code execution via SQLi$/));
    await user.click(await item(/^Union-based SQLi$/));
    await press(user, document.body);

    // The selected sub-type labels, comma-separated, in config order: no "(2)" count.
    await waitFor(() =>
      expect(chipValue()).toHaveTextContent(/^Code execution via SQLi, Union-based SQLi$/),
    );
  });
});

describe('Accessibility', () => {
  it('closes the open submenu with ArrowLeft', async () => {
    const user = await openValueMenu();
    const input = within(screen.getByTestId('filter-input')).getByRole('combobox');
    await openSqlSubmenu(user);

    await user.type(input, '{ArrowLeft}', { skipClick: true });
    await waitFor(() =>
      expect(screen.queryByRole('menuitem', { name: /^All SQL injection$/ })).toBeNull(),
    );
  });
});
