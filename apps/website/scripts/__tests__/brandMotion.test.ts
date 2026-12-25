import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from '@rstest/core';
import type { DesignSystemMetadata } from '@wallarm-org/mcp-core';

const site = path.resolve(__dirname, '../..');
const page = readFileSync(path.join(site, 'docs/brand/motion.mdx'), 'utf8');
const demo = readFileSync(path.join(site, 'theme/components/BrandMotion.tsx'), 'utf8');
const metadata: DesignSystemMetadata = JSON.parse(
  readFileSync(
    path.join(site, '../../packages/design-system/dist/metadata/components.json'),
    'utf8',
  ),
);
const durations = metadata.tokens
  .find(category => category.name === 'motion')
  ?.tokens.filter(token => token.name.startsWith('--transition-duration-'));

function milliseconds(role: string) {
  const token = durations?.find(item => item.name === `--transition-duration-${role}`);
  if (!token) throw new Error(`Missing duration token: ${role}`);
  return Number.parseFloat(token.value);
}

function displayedDurations(text: string) {
  return Array.from(text.matchAll(/(\d+)\s+ms\b/g), match => Number(match[1]));
}

describe('Brand Motion', () => {
  it('uses token values for every displayed duration', () => {
    const values = durations?.map(token => Number.parseFloat(token.value));
    for (const source of [page, demo]) {
      const displayed = displayedDurations(source);
      expect(displayed.length).toBeGreaterThan(0);
      for (const value of displayed) expect(values).toContain(value);
    }
  });

  it.each([
    ['Popover', 'Tooltip, popover, menu', 'popup', 'popup-exit'],
    ['Dialog', 'Dialog', 'overlay', 'overlay-exit'],
    ['Drawer', 'Drawer', 'sheet', 'sheet-exit'],
    ['Action bar', 'Action bar', 'overlay', 'popup-exit'],
  ])('keeps %s copy tied to its own enter and exit roles', (label, row, enter, exit) => {
    const note = demo.split(`label: '${label}'`)[1]?.split('note: ')[1]?.split('\n')[0];
    const tableRow = page.split('\n').find(line => line.startsWith(`| ${row} |`));
    expect(note).toBeDefined();
    expect(tableRow).toBeDefined();
    for (const text of [note ?? '', tableRow ?? '']) {
      expect(displayedDurations(text)).toEqual([milliseconds(enter), milliseconds(exit)]);
    }
  });

  it.each([
    ['Accordion, collapse', 'panel'],
    ['Hover', 'hover'],
    ['Press', 'press'],
  ])('keeps the %s recipe tied to its duration role', (row, role) => {
    const text = page.split('\n').find(line => line.startsWith(`| ${row} |`));
    expect(displayedDurations(text ?? '')).toEqual([milliseconds(role)]);
  });

  it('keeps only Settle as a brand curve and delegates the scale to Foundations', () => {
    expect(`${page}\n${demo}`.match(/cubic-bezier\([^)]+\)/g)).toEqual([
      'cubic-bezier(0.22, 1, 0.36, 1)',
    ]);
    expect(page).toContain('[Motion foundation](/foundations/motion)');
    expect(page.match(/<BrandMotion\s*\/>/g)).toHaveLength(1);
    expect(demo).not.toMatch(/style=|transition-all|duration-\d|value as Surface/);
  });
});
