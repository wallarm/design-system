// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// The live regions empty seven seconds after a message, each region on its own timers.
import { afterEach, beforeEach, expect, rs, test } from '@rstest/core';

import { announce } from './announce';

const region = (priority: 'polite' | 'assertive', doc = document) =>
  doc.querySelector(`[data-announcer="${priority}"]`);

beforeEach(() => {
  rs.useFakeTimers();
});

afterEach(() => {
  rs.useRealTimers();
  document.body.replaceChildren();
});

test('the live region empties once its message had time to be read', () => {
  announce('Saved');
  rs.advanceTimersByTime(100);
  expect(region('polite')?.textContent).toBe('Saved');
  rs.advanceTimersByTime(6900);
  expect(region('polite')?.textContent).toBe('Saved');
  rs.advanceTimersByTime(100);
  expect(region('polite')?.textContent).toBe('');
});

test('a newer message stays its own seven seconds', () => {
  announce('Saved', { priority: 'assertive' });
  rs.advanceTimersByTime(5000);
  announce('Sent', { priority: 'assertive' });
  rs.advanceTimersByTime(100);
  expect(region('assertive')?.textContent).toBe('Sent');
  rs.advanceTimersByTime(6000);
  expect(region('assertive')?.textContent).toBe('Sent');
  rs.advanceTimersByTime(1000);
  expect(region('assertive')?.textContent).toBe('');
});

test("a message in another document leaves this one's to wait and empty", () => {
  const other = document.implementation.createHTMLDocument();
  announce('Saved');
  announce('Sent', { doc: other });
  rs.advanceTimersByTime(100);
  expect(region('polite')?.textContent).toBe('Saved');
  expect(region('polite', other)?.textContent).toBe('Sent');
  rs.advanceTimersByTime(3000);
  announce('Sent again', { doc: other });
  rs.advanceTimersByTime(4000);
  expect(region('polite')?.textContent).toBe('');
  expect(region('polite', other)?.textContent).toBe('Sent again');
});
