// The scenarios of components/SegmentedTabs/SegmentedTabs.e2e.ts on the lab stories, under the same
// titles (R364).
import { describe, expect, it } from '@rstest/core';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderStory } from '../../testing/labStory';
import * as Stories from './SegmentedTabs.stories';

const tab = (name: string) => screen.getByRole('tab', { name });

describe('Interactions', () => {
  it('Should switch tab content when tab is clicked', async () => {
    const user = userEvent.setup();
    renderStory(Stories.Basic);
    expect(screen.getByText('React Content')).toBeVisible();

    await user.click(tab('Vue'));
    expect(screen.getByText('Vue Content')).toBeVisible();
    expect(screen.queryByText('React Content')).toBeNull();

    await user.click(tab('Solid'));
    expect(screen.getByText('Solid Content')).toBeVisible();
    expect(screen.queryByText('Vue Content')).toBeNull();
  });

  it('Should not switch to disabled tab when clicked', async () => {
    const user = userEvent.setup();
    renderStory(Stories.Disabled);
    expect(screen.getByText('React Content')).toBeVisible();

    await user.click(tab('Vue'));
    expect(screen.getByText('Vue Content')).toBeVisible();

    await user.click(tab('React'));
    expect(screen.getByText('Vue Content')).toBeVisible();
  });
});

describe('Accessibility', () => {
  it('Should navigate tabs via ArrowRight key', async () => {
    const user = userEvent.setup();
    renderStory(Stories.Basic);
    await user.click(tab('React'));
    await user.keyboard('{ArrowRight}');
    expect(tab('Vue')).toHaveFocus();
  });

  it('Should navigate tabs via ArrowLeft key', async () => {
    const user = userEvent.setup();
    renderStory(Stories.Basic);
    await user.click(tab('Vue'));
    await user.keyboard('{ArrowLeft}');
    expect(tab('React')).toHaveFocus();
  });
});
