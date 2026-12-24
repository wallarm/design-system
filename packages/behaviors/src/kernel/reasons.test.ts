import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it, rs } from '@rstest/core';
import { globSync } from 'glob';

import { checkEvent, REASON_EVENTS } from './reasons';
import { PROGRAMMATIC_REASONS } from './source';

const src = join(__dirname, '..');

/** The kebab-case literals of every exported `…Reason` union in the source (tests excluded). */
function exportedReasons() {
  const reasons = new Map<string, string>();
  const files = globSync('**/*.{ts,tsx}', { cwd: src, ignore: ['**/*.test.*', '**/testing/**'] });
  for (const file of files) {
    const text = readFileSync(join(src, file), 'utf8');
    for (const match of text.matchAll(/export type (\w*Reason)\b[^=]*=([^;]*);/g)) {
      // Why a file was turned away, not why a change happened.
      if (match[1] === 'FileRejectionReason') continue;
      for (const [, literal] of (match[2] ?? '').matchAll(/'([a-z][a-z0-9-]*)'/g)) {
        if (literal) reasons.set(literal, `${file} ${match[1]}`);
      }
    }
  }
  return reasons;
}

describe('REASON_EVENTS', () => {
  it('every reason in an exported reason union has an event entry', () => {
    const missing = [...exportedReasons()]
      .filter(([reason]) => !(reason in REASON_EVENTS))
      .map(([reason, from]) => `${reason} (${from})`);
    expect(missing).toEqual([]);
  });

  it('programmatic reasons are in the map', () => {
    for (const reason of PROGRAMMATIC_REASONS) expect(REASON_EVENTS).toHaveProperty([reason]);
    expect(REASON_EVENTS.imperative).toEqual([]);
    // Ours carries the form's `reset` event (the lab Select pins it), unlike UI SDK's.
    expect(REASON_EVENTS.reset).toEqual(['Event']);
    expect(REASON_EVENTS.unmount).toEqual([]);
    expect(REASON_EVENTS['image-load']).toEqual(['Event']);
    expect(REASON_EVENTS['image-error']).toEqual(['Event']);
  });
});

describe('checkEvent', () => {
  it('checkEvent warns once for a mismatched event', () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    checkEvent('escape-key', new MouseEvent('click'), 'dialog');
    checkEvent('escape-key', new MouseEvent('click'), 'dialog');
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(
      "[behaviors] dialog reported `escape-key` with a MouseEvent (`click`), which the reason map doesn't list. (WDS-B004)",
    );
    warn.mockRestore();
  });

  it('stays quiet for a listed event, no event, or a reason outside the map', () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    checkEvent('escape-key', new KeyboardEvent('keydown'), 'dialog');
    checkEvent('escape-key', undefined, 'dialog');
    checkEvent('not-a-reason', new MouseEvent('click'), 'dialog');
    // A test DOM has no DragEvent: it sends a plain Event for a drop.
    checkEvent('drop', new Event('drop'), 'dropzone');
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});
