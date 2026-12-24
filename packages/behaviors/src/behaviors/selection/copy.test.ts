import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';

import { setAnnouncer } from '../platform/announce';
import { copyText, createCopy } from './copy';

describe('createCopy', () => {
  const said: string[] = [];
  beforeEach(() => {
    rs.useFakeTimers();
    said.length = 0;
    setAnnouncer(text => said.push(text));
  });
  afterEach(() => {
    rs.useRealTimers();
    setAnnouncer(undefined);
  });

  it('writes the text, turns copied on for resetDelay, calls onCopied and announces', async () => {
    const write = rs.fn(() => true);
    const onCopied = rs.fn();
    const changes: boolean[] = [];
    const clipboard = createCopy({
      write,
      onCopied,
      resetDelay: 1000,
      onCopiedChange: next => changes.push(next),
    });
    expect(clipboard.copied()).toBe(false);
    await expect(clipboard.copy('token')).resolves.toBe(true);
    expect(write).toHaveBeenCalledWith('token');
    expect(onCopied).toHaveBeenCalledWith('token');
    expect(said).toEqual(['Copied']);
    expect(clipboard.copied()).toBe(true);
    rs.advanceTimersByTime(999);
    expect(clipboard.copied()).toBe(true);
    rs.advanceTimersByTime(1);
    expect(clipboard.copied()).toBe(false);
    expect(changes).toEqual([true, false]);
  });

  it('reads a function at the press, and a copy meanwhile restarts the timer', () => {
    let text = 'a';
    const write = rs.fn(() => true);
    const clipboard = createCopy({ write, resetDelay: 1000 });
    text = 'b';
    clipboard.copy(() => text);
    expect(write).toHaveBeenCalledWith('b');
    rs.advanceTimersByTime(800);
    clipboard.copy('c');
    rs.advanceTimersByTime(800);
    expect(clipboard.copied()).toBe(true);
    rs.advanceTimersByTime(200);
    expect(clipboard.copied()).toBe(false);
  });

  it('announcement: false stays silent; reset ends the moment early', () => {
    const clipboard = createCopy({ write: () => true, announcement: false });
    clipboard.copy('x');
    expect(said).toEqual([]);
    clipboard.reset();
    expect(clipboard.copied()).toBe(false);
  });

  it('resolves false when the write fails, and announces nothing', async () => {
    const clipboard = createCopy({ write: () => Promise.reject(new Error('denied')) });
    await expect(clipboard.copy('x')).resolves.toBe(false);
    await expect(createCopy({ write: () => false }).copy('y')).resolves.toBe(false);
    expect(said).toEqual([]);
  });
});

describe('copyText', () => {
  it('uses the Clipboard API, and falls back to execCommand when it refuses', async () => {
    const writeText = rs.fn((): Promise<void> => Promise.reject(new Error('denied')));
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    const exec = rs.fn(() => true);
    Object.defineProperty(document, 'execCommand', { configurable: true, value: exec });
    await expect(copyText('x')).resolves.toBe(true);
    expect(writeText).toHaveBeenCalledWith('x');
    expect(exec).toHaveBeenCalledWith('copy');
    expect(document.querySelector('textarea')).toBe(null);
    writeText.mockImplementation(() => Promise.resolve());
    exec.mockClear();
    await expect(copyText('y')).resolves.toBe(true);
    expect(exec).not.toHaveBeenCalled();
  });
});
