import { readdirSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from '@rstest/core';

import {
  BRAND_SCHEMATICS,
  PATTERN_SCHEMATICS,
  SCHEMATICS,
  TEMPLATE_SCHEMATICS,
} from '../overviewSchematics';
import { SPECIMENS } from '../overviewSpecimens';

const PAGES_DIR = join(__dirname, '../../../docs/components');

/** The route of every component page: `button.mdx` is `/components/button`. */
const componentRoutes = readdirSync(PAGES_DIR)
  .filter(file => file.endsWith('.mdx') && file !== 'index.mdx')
  .map(file => `/components/${file.replace(/\.mdx$/, '')}`);

const drawn = { ...SPECIMENS, ...SCHEMATICS };

describe('overview card schematics', () => {
  it('finds the component pages', () => {
    expect(componentRoutes.length).toBeGreaterThan(100);
  });

  // A new component page needs its card schematic in the same change: draw it in
  // `overviewSchematics.tsx` by the rules in `.claude/rules/website-pages.md` → Overview cards.
  it('draws a schematic for every component page', () => {
    const missing = componentRoutes.filter(route => !(route in drawn));
    expect(missing).toEqual([]);
  });

  it('draws no schematic for a page that does not exist', () => {
    const stale = Object.keys(SCHEMATICS).filter(route => !componentRoutes.includes(route));
    expect(stale).toEqual([]);
  });
});

const TEMPLATES_DIR = join(__dirname, '../../../docs/templates');

/** The route of every template page: `page-states.mdx` is `/templates/page-states`. */
const templateRoutes = readdirSync(TEMPLATES_DIR)
  .filter(file => file.endsWith('.mdx') && file !== 'index.mdx')
  .map(file => `/templates/${file.replace(/\.mdx$/, '')}`);

describe('template card schematics', () => {
  // A new template needs its card schematic in the same change, like a component page.
  it('draws a schematic for every template page, and none for a missing one', () => {
    expect(Object.keys(TEMPLATE_SCHEMATICS).sort()).toEqual([...templateRoutes].sort());
  });
});

const PATTERNS_DIR = join(__dirname, '../../../docs/patterns');

/** The route of every pattern page: `filtering.mdx` is `/patterns/filtering`. */
const patternRoutes = readdirSync(PATTERNS_DIR)
  .filter(file => file.endsWith('.mdx') && file !== 'index.mdx')
  .map(file => `/patterns/${file.replace(/\.mdx$/, '')}`);

describe('pattern card schematics', () => {
  // A new pattern needs its card schematic in the same change, like a component page.
  it('draws a schematic for every pattern page, and none for a missing one', () => {
    expect(Object.keys(PATTERN_SCHEMATICS).sort()).toEqual([...patternRoutes].sort());
  });
});

const BRAND_DIR = join(__dirname, '../../../docs/brand');

/** The route of every brand page; the group's own overview is `/brand`. */
const brandRoutes = readdirSync(BRAND_DIR)
  .filter(file => file.endsWith('.mdx'))
  .map(file => (file === 'index.mdx' ? '/brand' : `/brand/${file.replace(/\.mdx$/, '')}`));

describe('brand card schematics', () => {
  it('draws a schematic for every brand page, and none for a missing one', () => {
    expect(Object.keys(BRAND_SCHEMATICS).sort()).toEqual([...brandRoutes].sort());
  });
});
