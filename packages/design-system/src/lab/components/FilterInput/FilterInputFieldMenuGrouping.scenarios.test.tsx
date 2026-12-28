// The scenarios of components/FilterInput/__tests__/FilterInputFieldMenuGrouping.e2e.ts on the lab
// stories, under the same titles (R364). The Visual one is a screenshot (`dsScenarios` skips it).
// jsdom has no layout: "above / below" reads document order, which is the order the menu's single
// column stacks its rows in.
import { describe, expect, it } from '@rstest/core';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { defined } from '../../testing/dom';
import { renderStory } from '../../testing/labStory';
import * as FilterInputStories from './stories/FilterInput.stories';
import * as FieldMenuStories from './stories/FilterInputFieldMenu.stories';

const gotoFieldMenu = async () => {
  const user = userEvent.setup();
  renderStory(FieldMenuStories.WithGroups);
  await user.click(screen.getByTestId('field-menu-trigger'));
  expect(await screen.findByTestId('field-menu')).toBeVisible();
  return user;
};

const gotoFilterInput = async () => {
  const user = userEvent.setup();
  renderStory(FilterInputStories.WithFieldGroups, {
    ...FilterInputStories.default.args,
    ...FilterInputStories.WithFieldGroups.args,
  });
  const input = within(screen.getByTestId('filter-input')).getByRole('combobox');
  await user.click(input);
  return { user, input };
};

/** Whether `a` comes before `b` in the document. */
const before = (a: Node, b: Node) =>
  !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

describe('Interactions', () => {
  it('Should show all group headers in order', async () => {
    await gotoFieldMenu();
    const threat = screen.getByText('Threat classification');
    const request = screen.getByText('Request features');
    const source = screen.getByText('Source and identity');
    expect(threat).toBeVisible();
    expect(request).toBeVisible();
    expect(source).toBeVisible();

    // In `fieldGroups` array order, not reordered (e.g. alphabetized).
    expect(before(threat, request)).toBe(true);
    expect(before(request, source)).toBe(true);
  });

  it('Should select a field when grouped', async () => {
    const { user } = await gotoFilterInput();
    await user.click(await screen.findByRole('menuitem', { name: /^Host$/ }));
    // Operators render as "<label> <symbol>", e.g. the `=` operator is "is =".
    await user.click(await screen.findByRole('menuitem', { name: /^is =$/ }));
    // Host has no options: the operator commits into the freeform value combobox, not a menu.
    expect(await screen.findByRole('combobox', { name: 'Filter value' })).toBeVisible();
  });

  it('Should hide groups with no matching field when filtering', async () => {
    const { user, input } = await gotoFilterInput();
    await user.type(input, 'host');
    expect(screen.getByText('Request features')).toBeVisible();
    expect(screen.queryByText('Threat classification')).toBeNull();
    expect(screen.queryByText('Source and identity')).toBeNull();
  });

  it('Should render an ungrouped field below all groups', async () => {
    await gotoFieldMenu();
    // CWE is in no group: the trailing headerless section, below the last group header.
    const cwe = screen.getByRole('menuitem', { name: /^CWE$/ });
    const source = screen.getByText('Source and identity');
    expect(cwe).toBeVisible();
    expect(source).toBeVisible();
    expect(before(source, cwe)).toBe(true);
  });
});

describe('Accessibility', () => {
  it('Should be navigable across group boundaries via the keyboard', async () => {
    const { user } = await gotoFilterInput();
    expect(await screen.findByRole('menuitem', { name: /^Host$/ })).toBeVisible();

    // Attack type, Status (Threat classification) → Host, Path (Request features) → Country: the
    // first ArrowDown highlights item 1, so 3 presses land on Host, the first of the second group.
    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{Enter}');

    const buildingChip = defined(
      (await screen.findAllByTestId('filter-input--condition-chip'))[0],
      'the building chip',
    );
    expect(
      within(buildingChip).getByTestId('filter-input--condition-chip--attribute'),
    ).toHaveTextContent(/^Host$/);

    await user.click(await screen.findByRole('menuitem', { name: /^is =$/ }));
    expect(await screen.findByRole('combobox', { name: 'Filter value' })).toBeVisible();
  });
});
