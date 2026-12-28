// The scenarios of components/AgentGlyph/AgentGlyph.e2e.ts on the lab stories, under the same
// titles. The optical-centre one measures layout, so it runs in `lab:a11y`.
import { describe, expect, it } from '@rstest/core';
import { screen } from '@testing-library/react';

import { renderStory } from '../../testing/labStory';
import * as Stories from './AgentGlyph.stories';

describe('Accessibility', () => {
  it('Should be hidden from assistive technology via aria-hidden', () => {
    renderStory(Stories.Basic, Stories.default.args);
    expect(screen.getByTestId('agent-glyph')).toHaveAttribute('aria-hidden', 'true');
  });
});
