// The scenarios of components/Alert/Alert.e2e.ts on the lab stories, under the same titles. The
// screenshot ones are lookParity in Alert.test.
import { describe, expect, it } from '@rstest/core';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderStory } from '../../testing/labStory';
import * as Stories from './Alert.stories';

describe('Close Button', () => {
  it('Close button - clicked', async () => {
    renderStory(Stories.WithCloseButton);
    expect(screen.getAllByRole('alert')).toHaveLength(2);
    await userEvent.click(screen.getByTestId('alert-info--close'));
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    expect(screen.queryByTestId('alert-info')).toBeNull();
    expect(screen.getByTestId('alert-warning')).toBeVisible();
  });

  it('Close button - keyboard accessible', async () => {
    renderStory(Stories.WithCloseButton);
    const close = screen.getByTestId('alert-info--close');
    expect(close).toHaveAccessibleName('close');
    close.focus();
    expect(close).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    expect(screen.queryByTestId('alert-info')).toBeNull();
  });
});

describe('With Controls', () => {
  it('With controls - clickable buttons', async () => {
    renderStory(Stories.WithControls);
    const alert = screen.getByTestId('alert-two-actions');
    expect(screen.queryByTestId('alert-two-actions--close')).toBeNull();
    const learnMore = within(alert).getByTestId('learn-more');
    expect(learnMore).toHaveAccessibleName('Learn more');
    expect(learnMore).toBeEnabled();
    await userEvent.click(learnMore);
  });

  it('With controls - both controls and close button', () => {
    renderStory(Stories.WithControls);
    const alert = screen.getByTestId('alert-actions-close');
    expect(within(alert).getByTestId('learn-more-close')).toBeVisible();
    expect(screen.getByTestId('alert-actions-close--close')).toBeVisible();
    expect(screen.getByTestId('alert-actions-close--close')).toHaveAccessibleName('close');
  });
});

describe('With Bottom Actions', () => {
  it('With bottom actions - clickable buttons', async () => {
    renderStory(Stories.WithBottomActions);
    const action = within(screen.getByTestId('alert-bottom--content')).getByTestId(
      'primary-action',
    );
    expect(action).toHaveAccessibleName('Primary Action');
    expect(action).toBeEnabled();
    await userEvent.click(action);
  });
});
