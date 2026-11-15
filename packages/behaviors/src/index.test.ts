import { describe, expect, it } from '@rstest/core';

describe('behaviors', () => {
  it('loads', async () => {
    expect(await import('./index')).toBeDefined();
  });

  it('keeps the React adapter out of the root entry', async () => {
    const root: Record<string, unknown> = await import('./index');
    const react: Record<string, unknown> = await import('./react/index');
    for (const name of ['createParts', 'usePrimitive', 'useSlotState', 'Slot', 'mergeProps']) {
      expect(root[name]).toBeUndefined();
      expect(react[name]).toBeDefined();
    }
  });
});
