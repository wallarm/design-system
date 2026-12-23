import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from '@rstest/core';

import { LINE_ROLES, renderCodePage, SYNTAX_ROLES } from '../codePage';

const { tokens } = JSON.parse(
  readFileSync(
    path.resolve(__dirname, '../../../../packages/design-system/dist/metadata/components.json'),
    'utf8',
  ),
);
const semantic: { name: string; value: string }[] =
  tokens.find((category: { name: string }) => category.name === 'semantic')?.tokens ?? [];

describe('the Code page', () => {
  it('lists every syntax color that has a value of its own', () => {
    // A token that points at another syntax token follows it and needs no row.
    const own = semantic
      .filter(({ name }) => name.startsWith('--color-syntax-') && !name.includes('-highlight-'))
      .filter(({ value }) => !value.includes('--color-syntax-'))
      .map(({ name }) => name);
    expect(SYNTAX_ROLES.map(([token]) => token).sort()).toEqual(own.sort());
  });

  it('lists every line color', () => {
    const colors = semantic
      .map(({ name }) => /^--color-syntax-highlight-(.+)-indicator$/.exec(name)?.[1])
      .filter(color => color !== undefined)
      .map(color => (color === 'error' ? 'danger' : color));
    expect(LINE_ROLES.map(([color]) => color).sort()).toEqual(colors.sort());
  });

  it('resolves every chip to a color', () => {
    expect(renderCodePage(tokens)).not.toMatch(/"(light|dark)":"var\(/);
  });
});
