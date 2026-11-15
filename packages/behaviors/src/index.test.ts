import { describe, expect, it } from '@rstest/core';

describe('behaviors', () => {
  it('loads', async () => {
    expect(await import('./index')).toBeDefined();
  });
});
