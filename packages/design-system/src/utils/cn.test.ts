import { describe, expect, it } from '@rstest/core';

import { cn } from './cn';

describe('cn', () => {
  it('preserves the font family and regular weight in either order', () => {
    expect(cn('font-sans', 'font-regular')).toBe('font-sans font-regular');
    expect(cn('font-regular', 'font-sans')).toBe('font-regular font-sans');
  });

  it('lets a consumer override a weight while retaining the family', () => {
    expect(cn('font-regular font-sans', 'font-bold')).toBe('font-sans font-bold');
    expect(cn('font-sans font-bold', 'font-regular')).toBe('font-sans font-regular');
  });
});
