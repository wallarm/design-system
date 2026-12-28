import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';

import { announce, prepareAnnouncements, setAnnouncer } from './announce';

beforeEach(() => {
  rs.useFakeTimers();
});
afterEach(() => {
  rs.useRealTimers();
  document.body.replaceChildren();
});

describe('announce', () => {
  it('writes the text into a polite status region 100 ms later, and the same text twice is read twice', () => {
    announce('Zoom 125%');
    const region = document.querySelector('[role=status]');
    expect(region?.getAttribute('aria-live')).toBe('polite');
    expect(region?.getAttribute('aria-atomic')).toBe('true');
    expect(region?.textContent).toBe('');
    rs.advanceTimersByTime(100);
    expect(region?.textContent).toBe('Zoom 125%');
    announce('Zoom 125%');
    // Cleared first, so a screen reader hears the repeat.
    expect(region?.textContent).toBe('');
    rs.advanceTimersByTime(100);
    expect(region?.textContent).toBe('Zoom 125%');
    expect(document.querySelectorAll('[role=status]')).toHaveLength(1);
  });

  it('a newer text replaces one still waiting; assertive goes to an alert region', () => {
    announce('first');
    announce('second');
    announce('now', { priority: 'assertive' });
    rs.advanceTimersByTime(100);
    expect(document.querySelector('[role=status]')?.textContent).toBe('second');
    expect(document.querySelector('[role=alert]')?.textContent).toBe('now');
  });

  it('prepares both regions ahead of time; setAnnouncer takes the text instead', () => {
    prepareAnnouncements(document);
    expect(document.querySelectorAll('[aria-live]')).toHaveLength(2);
    const said: string[] = [];
    setAnnouncer(text => said.push(text));
    announce('hi');
    setAnnouncer(undefined);
    rs.advanceTimersByTime(100);
    expect(said).toEqual(['hi']);
    expect(document.querySelector('[role=status]')?.textContent).toBe('');
  });
});
