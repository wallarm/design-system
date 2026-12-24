import { describe, expect, it } from '@rstest/core';

import { DEV, isDev } from './dev';

describe('isDev', () => {
  it('is false when process is absent (unbundled ESM in a browser)', () => {
    expect(
      isDev(() => {
        throw new ReferenceError('process is not defined');
      }),
    ).toBe(false);
  });

  it('is false when NODE_ENV is unset', () => {
    expect(isDev(() => undefined)).toBe(false);
  });

  it('is false in production', () => {
    expect(isDev(() => 'production')).toBe(false);
  });

  it('is true when NODE_ENV is set and not production', () => {
    expect(isDev(() => 'development')).toBe(true);
    expect(isDev(() => 'test')).toBe(true);
  });

  it('DEV reads the real process.env (on under the test runner)', () => {
    expect(DEV).toBe(true);
  });
});
