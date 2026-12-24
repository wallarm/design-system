import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// The scenarios of components/Skeleton/Skeleton.e2e.ts on the lab stories, under the same titles
// (R364). jsdom computes no animations, so the motion is read off the markup (the `animate-skeleton`
// class) and the stylesheet that defines it: its animation, and `animation: none` under
// `prefers-reduced-motion: reduce`. The Visual (screenshot) tests are not scenarios.
import { describe, expect, it } from '@rstest/core';
import { screen } from '@testing-library/react';

import { renderStory } from '../../testing/labStory';
import * as Stories from './Skeleton.stories';

const css = readFileSync(join(__dirname, '../../../theme/components/skeleton.css'), 'utf8').replace(
  /\s+/g,
  ' ',
);

describe('Accessibility', () => {
  it('Should be animated via the default motion preference', () => {
    renderStory(Stories.Basic);
    expect(screen.getByTestId('skeleton')).toHaveClass('animate-skeleton');
    expect(css).toMatch(/\.animate-skeleton \{[^}]*animation: skeleton /);
  });

  it('Should be static via the reduced-motion preference', () => {
    renderStory(Stories.Basic);
    expect(screen.getByTestId('skeleton')).toHaveClass('animate-skeleton');
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{ \.animate-skeleton \{ animation: none; \} \}/,
    );
  });
});
