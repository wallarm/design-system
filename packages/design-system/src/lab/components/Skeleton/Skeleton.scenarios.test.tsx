import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// The scenarios of components/Skeleton/Skeleton.e2e.ts on the lab stories, under the same titles
// (R364). jsdom computes no animations, so the motion is read off the markup (the `shimmer-block`
// class) and the utility that defines it: its `ds-shimmer` animation, and `animation: none` under
// `prefers-reduced-motion: reduce`. The Visual (screenshot) tests are not scenarios.
import { describe, expect, it } from '@rstest/core';
import { screen } from '@testing-library/react';

import { renderStory } from '../../testing/labStory';
import * as Stories from './Skeleton.stories';

const css = readFileSync(join(__dirname, '../../../theme/utilities/shimmer.css'), 'utf8').replace(
  /\s+/g,
  ' ',
);

describe('Accessibility', () => {
  it('Should be animated via the default motion preference', () => {
    renderStory(Stories.Basic);
    expect(screen.getByTestId('skeleton')).toHaveClass('shimmer-block');
    expect(css).toMatch(/@utility shimmer-block \{[^@]*animation: ds-shimmer /);
  });

  it('Should be static via the reduced-motion preference', () => {
    renderStory(Stories.Basic);
    expect(screen.getByTestId('skeleton')).toHaveClass('shimmer-block');
    expect(css).toMatch(
      /@utility shimmer-block \{.*?@media \(prefers-reduced-motion: reduce\), \(forced-colors: active\) \{ animation: none;/,
    );
  });
});
