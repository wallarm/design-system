import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from '@rstest/core';

// A `Date` at local midnight shifts a day across zones and DST, so kernel date
// arithmetic works on day numbers and formats through UTC-pinned `Intl` only.
// Folders that do not exist yet scan as empty; `zone.ts` converts to real
// instants on purpose and is exempt.
const SRC = path.resolve(import.meta.dirname, '..');
const FOLDERS = ['date', 'primitives/dateInput', 'primitives/calendar'];
const EXEMPT = new Set(['zone.ts']);
const BANNED = [
  /new\s+Date\s*\(\s*[^()\s,][^(),]*,/, // two or more arguments
  /\bsetHours\s*\(/,
  /\bsetFullYear\s*\(/,
];

function sources(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return sources(full);
    return /\.tsx?$/.test(entry.name) &&
      !/\.test\.tsx?$/.test(entry.name) &&
      !EXEMPT.has(entry.name)
      ? [full]
      : [];
  });
}

describe('no local midnight in kernel date code', () => {
  it('no multi-argument Date, setHours or setFullYear outside zone.ts', () => {
    const files = FOLDERS.flatMap(folder => sources(path.join(SRC, folder)));
    expect(files.length).toBeGreaterThan(0);
    const hits = files.flatMap(file =>
      readFileSync(file, 'utf8')
        .split('\n')
        .flatMap((line, i) =>
          BANNED.some(re => re.test(line))
            ? [`${path.relative(SRC, file)}:${i + 1}  ${line.trim()}`]
            : [],
        ),
    );
    expect(hits).toEqual([]);
  });

  it('the pattern catches what it bans', () => {
    const banned = (line: string) => BANNED.some(re => re.test(line));
    expect(banned('const d = new Date(2026, 0, 1);')).toBe(true);
    expect(banned('new Date(year, month - 1, day)')).toBe(true);
    expect(banned('d.setHours(0, 0, 0, 0)')).toBe(true);
    expect(banned('d.setFullYear(2026)')).toBe(true);
    expect(banned('const t = new Date(0);')).toBe(false);
    expect(banned('new Date().getFullYear()')).toBe(false);
    expect(banned('time.setUTCFullYear(y, m, d)')).toBe(false);
  });
});
