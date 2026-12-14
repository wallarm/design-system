import { describe, expect, it } from '@rstest/core';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const here = path.dirname(fileURLToPath(import.meta.url));
const page = fs.readFileSync(path.resolve(here, '../../docs/brand/writing-style.mdx'), 'utf-8');
const catalog = JSON.parse(
  fs.readFileSync(
    path.resolve(here, '../../../../packages/design-system/src/guidelines/attributes.json'),
    'utf-8',
  ),
) as { statuses: { label: string; meaning: string; replaces: string[] }[] };

// The page is written by hand; the words are the catalog's.
describe('Writing style, status names', () => {
  it('lists the status vocabulary of the attribute catalog, word for word', () => {
    const section = page.split('## Status names')[1]?.split('\n## ')[0] ?? '';
    const rows = [...section.matchAll(/^\| (?!Write|---)(.+?) \| (.+?) \| (.+?) \|$/gm)].map(
      ([, label, meaning, replaces]) => ({ label, meaning, replaces }),
    );

    expect(rows).toEqual(
      catalog.statuses.map(({ label, meaning, replaces }) => ({
        label,
        meaning,
        replaces: replaces.join(', ') || '—',
      })),
    );
  });
});
