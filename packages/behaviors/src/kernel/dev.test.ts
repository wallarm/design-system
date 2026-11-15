import { describe, expect, it } from '@rstest/core';
import { DEV, isDev } from './dev';

describe('isDev', () => {
  it('is false when process is absent (unbundled ESM in a browser)', () => {
    expect(isDev({})).toBe(false);
  });

  it('is false when process has no env or no NODE_ENV', () => {
    expect(isDev({ process: {} })).toBe(false);
    expect(isDev({ process: { env: {} } })).toBe(false);
  });

  it('is false in production', () => {
    expect(isDev({ process: { env: { NODE_ENV: 'production' } } })).toBe(false);
  });

  it('is true when NODE_ENV is set and not production', () => {
    expect(isDev({ process: { env: { NODE_ENV: 'development' } } })).toBe(true);
    expect(isDev({ process: { env: { NODE_ENV: 'test' } } })).toBe(true);
  });

  it('DEV reads the real global (on under the test runner)', () => {
    expect(DEV).toBe(true);
  });
});
