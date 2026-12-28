// The scenarios of components/ChatPermissions/ChatPermissions.e2e.ts on the lab stories, under the
// same titles (R364). jsdom has no pixels: the visual ones check what the screenshot shows (the
// open 320px dialog, its label, the rows and the separator in place); where it sits above the
// trigger is a browser scenario (lab:a11y).
import { describe, expect, it } from '@rstest/core';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { ofType } from '../../testing/dom';
import { renderStory } from '../../testing/labStory';
import * as Stories from './ChatPermissions.stories';

const openPermissions = async () => {
  await userEvent.click(screen.getByTestId('permissions--trigger'));
  return screen.findByTestId('permissions--content');
};

const rowNames = (content: HTMLElement) =>
  within(content)
    .getAllByRole('switch')
    .map(input => [input.getAttribute('name'), ofType(input, HTMLInputElement).checked]);

describe('Visual', () => {
  it('Should render open popover with all tools on correctly', async () => {
    renderStory(Stories.AllOn);
    const content = await openPermissions();
    expect(content).toHaveAccessibleName('Always allowed in this conversation');
    expect(content).toHaveClass('w-320', 'p-8');
    expect(rowNames(content)).toEqual([
      ['propose_add_to_denylist', true],
      ['search_attacks', true],
      ['get_api_inventory', true],
      ['create_rule', true],
    ]);
    expect(within(content).queryByRole('separator')).toBeNull();
  });

  it('Should render open popover with some tools off correctly', async () => {
    renderStory(Stories.SomeOff);
    const content = await openPermissions();
    expect(rowNames(content)).toEqual([
      ['propose_add_to_denylist', true],
      ['search_attacks', true],
      ['get_api_inventory', false],
      ['create_rule', false],
    ]);
    // The separator sits between the on and off rows.
    const separator = screen.getByTestId('permission-search_attacks').nextElementSibling;
    expect(separator).toHaveAttribute('data-orientation', 'horizontal');
    expect(separator?.nextElementSibling).toBe(screen.getByTestId('permission-get_api_inventory'));
  });
});

describe('Interactions', () => {
  it('Should keep the popover open when a tool is toggled', async () => {
    renderStory(Stories.AllOn);
    await openPermissions();
    const row = screen.getByTestId('permission-search_attacks');
    const input = within(row).getByRole('switch');
    expect(input).toBeChecked();

    await userEvent.click(row);

    expect(screen.getByTestId('permission-search_attacks--input')).not.toBeChecked();
    expect(screen.getByTestId('permissions--content')).toBeVisible();
  });
});

describe('Accessibility', () => {
  it('Should be announced as Permission settings via keyboard focus tooltip', async () => {
    renderStory(Stories.AllOn);
    const trigger = screen.getByTestId('permissions--trigger');
    expect(trigger).toHaveAccessibleName('Permission settings');

    await userEvent.tab();
    expect(trigger).toHaveFocus();
    expect(await screen.findByTestId('permissions--tooltip')).toHaveTextContent(
      'Permission settings',
    );
  });
});
