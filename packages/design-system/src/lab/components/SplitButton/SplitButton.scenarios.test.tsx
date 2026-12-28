// The scenarios of components/SplitButton/SplitButton.e2e.ts on the lab stories, under the same
// titles, on the lab half. The screenshot ones (Visual, focus ring) are left out by the scenario
// reader.
import { describe, expect, it, rs } from '@rstest/core';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { defined, ofType } from '../../testing/dom';
import { renderStory } from '../../testing/labStory';
import * as Stories from './SplitButton.stories';

const labGroup = (testId: string) => within(screen.getByTestId('lab')).getByTestId(testId);

describe('Interactions', () => {
  it('Should allow clicking each button independently', async () => {
    const onClick = rs.fn();
    renderStory(Stories.Default);
    const group = labGroup('split-button');
    group.addEventListener('click', event =>
      onClick(ofType(event.target, Element).closest('button')),
    );
    const buttons = within(group).getAllByRole('button');
    expect(buttons).toHaveLength(2);
    for (const button of buttons) await userEvent.click(button);
    expect(onClick.mock.calls.map(([button]) => button)).toEqual(buttons);
  });
});

describe('Accessibility', () => {
  it('Should have group role', () => {
    renderStory(Stories.Default);
    expect(labGroup('split-button')).toHaveAttribute('role', 'group');
  });

  it('Should support keyboard navigation between buttons', async () => {
    renderStory(Stories.Default);
    const buttons = within(labGroup('split-button')).getAllByRole('button');
    defined(buttons[0]).focus();
    expect(buttons[0]).toHaveFocus();
    await userEvent.tab();
    expect(buttons[1]).toHaveFocus();
  });
});

describe('With Dropdown Menu', () => {
  it('the chevron opens the lab menu and the leading half does not', async () => {
    renderStory(Stories.WithDropdownMenu);
    const [save, chevron] = within(labGroup('split-button-dropdown')).getAllByRole('button');
    await userEvent.click(defined(save, 'save'));
    expect(screen.queryByRole('menuitem', { name: 'Save as draft' })).toBeNull();
    await userEvent.click(defined(chevron, 'chevron'));
    expect(await screen.findByRole('menuitem', { name: 'Save as draft' })).toBeVisible();
    expect(chevron).toHaveAttribute('aria-expanded', 'true');
  });
});
