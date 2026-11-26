// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { describe, expect, it } from '@rstest/core';
import { toLocale } from './locale';

describe('toLocale', () => {
  it('reads POSIX tags and drops encoding and modifier', () => {
    expect(toLocale('en_US')).toBe('en-US');
    expect(toLocale('de_DE.UTF-8@euro')).toBe('de-DE');
    expect(toLocale('en-US@posix')).toBe('en-US');
  });

  it('returns undefined for nothing or garbage', () => {
    expect(toLocale(undefined)).toBeUndefined();
    expect(toLocale('not a tag!!')).toBeUndefined();
  });
});
