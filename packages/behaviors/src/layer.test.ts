// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from '@rstest/core';

import { guardRule } from './behaviors/popups-and-layers/modal';

const compact = (css: string) =>
  css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}:;,])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim();

describe('layer.css', () => {
  it('layer.css declares the layer first and holds guardRule', () => {
    const css = compact(readFileSync(resolve(__dirname, 'layer.css'), 'utf8'));
    expect(css.startsWith('@layer wds-behaviors;')).toBe(true);
    expect(css).toContain(compact(guardRule));
  });
});
