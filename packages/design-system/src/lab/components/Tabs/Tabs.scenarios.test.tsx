// The scenarios of components/Tabs/Tabs.e2e.ts on the lab stories, under the same titles (R364).
import { describe, expect, it } from '@rstest/core';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderStory } from '../../testing/labStory';
import * as Stories from './Tabs.stories';

const tab = (name: string) => screen.getByRole('tab', { name });

describe('Interactions', () => {
  it('Should switch tab content when tab is clicked', async () => {
    const user = userEvent.setup();
    renderStory(Stories.Basic);
    expect(screen.getByText('Content for Tab 1')).toBeVisible();

    await user.click(tab('Tab 2'));
    expect(screen.getByText('Content for Tab 2')).toBeVisible();
    expect(screen.queryByText('Content for Tab 1')).toBeNull();

    await user.click(tab('Tab 3'));
    expect(screen.getByText('Content for Tab 3')).toBeVisible();
    expect(screen.queryByText('Content for Tab 2')).toBeNull();
  });

  it('Should not switch to disabled tab when clicked', async () => {
    renderStory(Stories.Disabled);
    expect(screen.getByText('Content for Tab 1')).toBeVisible();
    await userEvent.click(tab('Tab 2 (Disabled)'));
    expect(screen.getByText('Content for Tab 1')).toBeVisible();
  });
});

describe('Accessibility', () => {
  it('Should navigate tabs via ArrowRight key', async () => {
    const user = userEvent.setup();
    renderStory(Stories.Basic);
    await user.click(tab('Tab 1'));
    await user.keyboard('{ArrowRight}');
    expect(tab('Tab 2')).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(tab('Tab 3')).toHaveFocus();
  });

  it('Should navigate tabs via ArrowLeft key', async () => {
    const user = userEvent.setup();
    renderStory(Stories.Basic);
    await user.click(tab('Tab 3'));
    await user.keyboard('{ArrowLeft}');
    expect(tab('Tab 2')).toHaveFocus();
    await user.keyboard('{ArrowLeft}');
    expect(tab('Tab 1')).toHaveFocus();
  });
});
