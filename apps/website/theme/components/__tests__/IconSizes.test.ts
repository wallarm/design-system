import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from '@rstest/core';

import { ICON_SIZES } from '../IconSizes';

interface Tokens {
  tokens: { name: string; tokens: { name: string; value: string }[] }[];
}

describe('ICON_SIZES', () => {
  it('matches the icon tokens of the design system', () => {
    const metadata: Tokens = JSON.parse(
      readFileSync(
        path.resolve(
          __dirname,
          '../../../../../packages/design-system/dist/metadata/components.json',
        ),
        'utf8',
      ),
    );
    const icon = metadata.tokens.find(category => category.name === 'icon')?.tokens ?? [];
    expect(ICON_SIZES.map(({ size, px }) => [`--icon-${size}`, `${px}px`])).toEqual(
      icon.map(({ name, value }) => [name, value]),
    );
  });
});
