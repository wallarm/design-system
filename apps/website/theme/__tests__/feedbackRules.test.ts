import { describe, expect, it } from '@rstest/core';

import {
  COMMENT_MAX,
  COOLDOWN_MS,
  cleanComment,
  DAILY_MAX,
  MIN_ELAPSED_MS,
  refusal,
} from '../feedbackRules';

describe('cleanComment', () => {
  it('trims, collapses whitespace and drops an empty comment', () => {
    expect(cleanComment('  the   table\n\njumps ')).toBe('the table jumps');
    expect(cleanComment('   \n ')).toBeUndefined();
    expect(cleanComment(undefined)).toBeUndefined();
  });

  it('caps the length', () => {
    expect(cleanComment('a'.repeat(COMMENT_MAX + 50))).toHaveLength(COMMENT_MAX);
  });
});

describe('refusal', () => {
  const now = 1_000_000_000;

  it('lets a normal first submission through', () => {
    expect(refusal(MIN_ELAPSED_MS + 1, [], now)).toBeNull();
  });

  it('refuses an answer faster than a person can give', () => {
    expect(refusal(MIN_ELAPSED_MS - 1, [], now)).toBe('too-fast');
  });

  it('refuses a second submission inside the cooldown', () => {
    expect(refusal(5000, [now - COOLDOWN_MS + 1], now)).toBe('cooldown');
    expect(refusal(5000, [now - COOLDOWN_MS - 1], now)).toBeNull();
  });

  it('refuses past the daily limit and forgets submissions older than a day', () => {
    const hourAgo = Array.from({ length: DAILY_MAX }, (_, i) => now - 3_600_000 - i);
    expect(refusal(5000, hourAgo, now)).toBe('daily-limit');
    const twoDaysAgo = hourAgo.map(t => t - 2 * 24 * 3_600_000);
    expect(refusal(5000, twoDaysAgo, now)).toBeNull();
  });
});
