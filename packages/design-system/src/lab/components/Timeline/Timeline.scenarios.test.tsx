// The scenarios of components/Timeline/Timeline.e2e.ts on the lab stories, under the same titles
// (R364).
import { describe, expect, it } from '@rstest/core';
import { screen } from '@testing-library/react';

import { renderStory } from '../../testing/labStory';
import * as Stories from './Timeline.stories';

describe('Accessibility', () => {
  it('Should expose the step count via list semantics', () => {
    renderStory(Stories.WithContent);
    expect(screen.getByRole('list')).toBeVisible();
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
  });
});
