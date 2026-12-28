import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { expect, it } from '@rstest/core';

import { DEV_CODES } from './dev';

const SRC = join(__dirname, '..');

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sources(path);
    return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

it('every code in the sources is registered, and every registered code is used', () => {
  const used = new Set<string>();
  for (const file of sources(SRC)) {
    // The registry itself is not a use.
    const text = readFileSync(file, 'utf8').replace(/export const DEV_CODES[\s\S]*?\n\};/, '');
    for (const match of text.matchAll(/'(WDS-B\d{3})'/g)) {
      if (match[1]) used.add(match[1]);
    }
  }
  expect([...used].sort()).toEqual(Object.keys(DEV_CODES).sort());
});

it('every [behaviors] message carries a code', () => {
  const bare: string[] = [];
  for (const file of sources(SRC)) {
    const text = readFileSync(file, 'utf8');
    for (const match of text.matchAll(/(console\.warn|new Error)\(\s*[`'"]\[behaviors\]/g)) {
      bare.push(`${file}:${text.slice(0, match.index).split('\n').length}`);
    }
  }
  expect(bare).toEqual([]);
});
