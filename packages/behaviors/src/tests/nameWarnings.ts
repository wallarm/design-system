import { rs } from '@rstest/core';

/**
 * For a test that expects name warnings (R241): silences `console.warn` so they never reach the
 * setup's drain. The returned function waits out the check (a microtask, then a task), restores
 * `console.warn` and returns the messages it got.
 */
export function captureNameWarnings(): () => Promise<unknown[]> {
  const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
  return async () => {
    await Promise.resolve();
    await new Promise(resolve => setTimeout(resolve));
    const messages = warn.mock.calls.map(([message]) => message);
    warn.mockRestore();
    return messages;
  };
}
