// The scenarios of components/DropdownMenu/DropdownMenu.e2e.ts on the lab stories, under the same
// titles (R364).
import { describe, expect, it } from '@rstest/core';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderStory } from '../../testing/labStory';
import * as Stories from './DropdownMenu.stories';

const trigger = () => screen.getByTestId('dropdown-menu--trigger');
const content = () => screen.queryByTestId('dropdown-menu--content');
const checkbox = (name: string) => screen.getByRole('menuitemcheckbox', { name });
const radio = (name: string) => screen.getByRole('menuitemradio', { name });
const highlighted = () =>
  within(screen.getByTestId('dropdown-menu--content'))
    .getAllByRole('menuitem')
    .filter(item => item.hasAttribute('data-highlighted'));

const open = async (story: unknown) => {
  const user = userEvent.setup();
  renderStory(story);
  expect(content()).toBeNull();
  await user.click(trigger());
  expect(content()).toBeVisible();
  return user;
};
const closed = () => waitFor(() => expect(content()).toBeNull());

describe('Interactions', () => {
  it('Should open dropdown menu when trigger is clicked', async () => {
    await open(Stories.Basic);
  });

  it('Should close dropdown menu when clicking outside', async () => {
    const user = await open(Stories.Basic);
    await user.click(document.body);
    await closed();
  });

  it('Should highlight menu item when hovered', async () => {
    const user = await open(Stories.Basic);
    const profile = screen.getByRole('menuitem', { name: /Profile/ });
    await user.hover(profile);
    expect(profile).toHaveAttribute('data-highlighted', '');
  });

  it('Should open submenu when trigger item is hovered', async () => {
    const user = await open(Stories.Basic);
    await user.hover(screen.getByRole('menuitem', { name: 'Invite users' }));
    expect(await screen.findByRole('menuitem', { name: 'Email' })).toBeVisible();
    expect(screen.getAllByRole('menu')).toHaveLength(2);
  });

  it('Should not interact with disabled menu item when clicked', async () => {
    await open(Stories.Basic);
    expect(screen.getByRole('menuitem', { name: 'API' })).toHaveAttribute('data-disabled', '');
  });

  it('Should open context menu when right-clicking trigger area', async () => {
    const user = userEvent.setup();
    renderStory(Stories.Context);
    await user.pointer({ keys: '[MouseRight]', target: screen.getByText('Right click here') });
    expect(await screen.findByRole('menu')).toBeVisible();
  });

  it('Should toggle checkbox item on click and keep menu open', async () => {
    const user = await open(Stories.WithCheckboxItems);
    expect(checkbox('Italic')).toHaveAttribute('data-state', 'unchecked');

    await user.click(checkbox('Italic'));
    expect(checkbox('Italic')).toHaveAttribute('data-state', 'checked');
    expect(content()).toBeVisible();

    await user.click(checkbox('Italic'));
    expect(checkbox('Italic')).toHaveAttribute('data-state', 'unchecked');
    expect(content()).toBeVisible();
  });

  it('Should select radio item on click and update group value', async () => {
    const user = await open(Stories.WithRadioGroup);
    expect(radio('List')).toHaveAttribute('data-state', 'checked');
    expect(radio('Grid')).toHaveAttribute('data-state', 'unchecked');

    await user.click(radio('Grid'));
    expect(radio('Grid')).toHaveAttribute('data-state', 'checked');
    expect(radio('List')).toHaveAttribute('data-state', 'unchecked');
  });

  it('Should not toggle disabled checkbox item', async () => {
    const user = await open(Stories.WithCheckboxItems);
    expect(checkbox('Strikethrough')).toHaveAttribute('data-disabled', '');
    expect(checkbox('Strikethrough')).toHaveAttribute('data-state', 'unchecked');

    await user.click(checkbox('Strikethrough'));
    expect(checkbox('Strikethrough')).toHaveAttribute('data-state', 'unchecked');
  });

  it('Should not select disabled radio item', async () => {
    const user = await open(Stories.WithRadioGroup);
    expect(radio('Compact')).toHaveAttribute('data-disabled', '');

    await user.click(radio('Compact'));
    expect(radio('Compact')).toHaveAttribute('data-state', 'unchecked');
  });
});

describe('Accessibility', () => {
  it('Should close dropdown menu via Escape key', async () => {
    const user = await open(Stories.Basic);
    await user.keyboard('{Escape}');
    await closed();
  });

  it('Should navigate menu items via ArrowDown key', async () => {
    const user = await open(Stories.Basic);
    // The content takes focus a frame after it opens; ArrowDown is pressed in the menu.
    await waitFor(() => expect(document.activeElement).toBe(content()));
    await user.keyboard('{ArrowDown}');
    expect(highlighted()).toHaveLength(1);
  });

  it('Should keep focus in the menu when opened via keyboard and select with Enter', async () => {
    const user = userEvent.setup();
    renderStory(Stories.WithRadioGroup);
    await user.tab();
    expect(trigger()).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(content()).toBeVisible();
    await waitFor(() => expect(content()).toHaveFocus());
    expect(radio('List')).toHaveAttribute('data-highlighted', '');

    await user.keyboard('{ArrowDown}');
    expect(radio('Grid')).toHaveAttribute('data-highlighted', '');

    // Radio items keep the menu open on select (closeOnSelect defaults to false).
    await user.keyboard('{Enter}');
    expect(radio('Grid')).toHaveAttribute('data-state', 'checked');
    expect(content()).toHaveFocus();

    await user.keyboard('{Escape}');
    await closed();
    expect(trigger()).toHaveFocus();
  });

  it('Should navigate menu items via ArrowUp key', async () => {
    const user = await open(Stories.Basic);
    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowUp}');
    expect(highlighted()).toHaveLength(1);
  });

  it('Should expose menuitemcheckbox role with aria-checked', async () => {
    await open(Stories.WithCheckboxItems);
    expect(checkbox('Bold')).toHaveAttribute('aria-checked', 'true');
    expect(checkbox('Italic')).toHaveAttribute('aria-checked', 'false');
  });

  it('Should expose menuitemradio role with aria-checked', async () => {
    await open(Stories.WithRadioGroup);
    expect(radio('List')).toHaveAttribute('aria-checked', 'true');
    expect(radio('Grid')).toHaveAttribute('aria-checked', 'false');
  });
});
