import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import { describe, expect, it } from '@rstest/core';

const here = path.dirname(fileURLToPath(import.meta.url));
const page = fs.readFileSync(path.resolve(here, '../../docs/brand/writing-style.mdx'), 'utf-8');
const catalog = JSON.parse(
  fs.readFileSync(
    path.resolve(here, '../../../../packages/design-system/src/guidelines/attributes.json'),
    'utf-8',
  ),
) as {
  statuses: { label: string; color: string; mark: string; meaning: string; replaces: string[] }[];
};

// The page is written by hand; the words are the catalog's.
describe('Writing style, status names', () => {
  it('shows the status vocabulary of the attribute catalog: word, color, mark and meaning', () => {
    const section = page.split('## Status names')[1]?.split('\n## ')[0] ?? '';
    const rows = [...section.matchAll(/^\| (?!Write|---)(.+?) \| (.+?) \| (.+?) \|$/gm)].map(
      ([, badge = '', meaning, replaces]) => ({
        label: badge.replace(/<[^>]+>/g, ''),
        color: /color='([\w-]+)'/.exec(badge)?.[1],
        mark: badge.includes('<TriangleAlert />')
          ? 'icon'
          : badge.includes("variant='dotted'")
            ? 'dot'
            : 'none',
        meaning,
        replaces,
      }),
    );

    expect(rows).toEqual(
      catalog.statuses.map(({ label, color, mark, meaning, replaces }) => ({
        label,
        color,
        mark,
        meaning,
        replaces: replaces.join(', ') || '—',
      })),
    );
  });
});
