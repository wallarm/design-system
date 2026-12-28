import { describe, expect, it } from '@rstest/core';

import { partId } from './ids';

describe('partId', () => {
  it('joins instance, slot and key', () => {
    expect(partId('r1', 'list')).toBe('r1-list');
    expect(partId('r1', 'trigger', 'a')).toBe('r1-trigger-a');
  });

  it('encodes the key into a valid idref token (no whitespace, no %)', () => {
    const id = partId('r1', 'trigger', 'a b%ç');
    expect(id).toBe('r1-trigger-a_20b_25_C3_A7');
    expect(id).not.toMatch(/[\s%]/);
  });

  it('maps different keys to different ids (a literal _ is escaped too)', () => {
    expect(partId('r1', 'trigger', 'a b')).not.toBe(partId('r1', 'trigger', 'a_20b'));
    expect(partId('r1', 'trigger', 'é')).not.toBe(partId('r1', 'trigger', '_C3_A9'));
    expect(partId('r1', 'trigger', 'a_b')).toBe('r1-trigger-a_5Fb');
  });
});
