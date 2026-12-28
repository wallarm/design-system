// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
import { describe, expect, it } from '@rstest/core';

import { inputHints } from './inputHints';

describe('inputHints', () => {
  it('gives each kind its keyboard, autofill and corrections', () => {
    expect(inputHints('email')).toEqual({
      inputMode: 'email',
      autoComplete: 'email',
      autoCapitalize: 'none',
      autoCorrect: 'off',
      spellCheck: 'false',
    });
    expect(inputHints('one-time-code')).toMatchObject({
      inputMode: 'numeric',
      autoComplete: 'one-time-code',
    });
    expect(inputHints('message')).toMatchObject({
      enterKeyHint: 'send',
      autoCorrect: 'on',
    });
    expect(inputHints('search').enterKeyHint).toBe('search');
  });

  it("takes the Return key's label, without changing the kind's own", () => {
    expect(inputHints('email', { enter: 'next' }).enterKeyHint).toBe('next');
    expect(inputHints('email').enterKeyHint).toBeUndefined();
  });

  // Ours: Wallarm's kinds.
  it('types a Wallarm value exactly, and hides a token from agents', () => {
    const exact = {
      autoComplete: 'off',
      autoCapitalize: 'none',
      autoCorrect: 'off',
      spellCheck: 'false',
    };
    for (const kind of ['ip', 'cidr', 'regex', 'header'] as const) {
      expect(inputHints(kind)).toEqual(exact);
    }
    expect(inputHints('domain')).toEqual({ inputMode: 'url', ...exact });
    expect(inputHints('api-token')).toEqual({ ...exact, 'data-agent-secret': '' });
  });
});
