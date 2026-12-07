// The snapshot below is the public recipe API: renaming or removing a name is a breaking change
// and needs a `@wallarm-org/migrator` migration. Adding a name only updates the snapshot.

import { describe, expect, it } from '@rstest/core';
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { arkReach } from '../testUtils/arkReach';
import * as recipes from './index';

const COMPONENTS = resolve(__dirname, '../components');

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return files(path);
    return /\.tsx?$/.test(entry.name) && !/\.(test|stories)\./.test(entry.name) ? [path] : [];
  });

const entries = Object.entries(recipes) as [string, unknown][];

describe('@wallarm-org/design-system/recipes', () => {
  it('no Ark or Zag is reachable from ./recipes', () => {
    expect(arkReach([resolve(__dirname, 'index.ts')])).toEqual([]);
  });

  it('the export names are the public recipe API', () => {
    expect(Object.keys(recipes).sort()).toMatchSnapshot();
  });

  it('every …Recipe export is a function and every …Classes export is a string', () => {
    for (const [name, value] of entries) {
      if (name.endsWith('Recipe')) expect([name, typeof value]).toEqual([name, 'function']);
      if (name.endsWith('Classes')) expect([name, typeof value]).toEqual([name, 'string']);
    }
  });

  it('recipes return literal classes', () => {
    for (const [name, value] of entries) {
      if (name.endsWith('Recipe')) {
        const out = (value as () => string)();
        expect([name, typeof out]).toEqual([name, 'string']);
        expect(out).not.toContain('${');
        // May be '' (textareaPaddingRecipe, buttonRecipe): their base is empty, variants are opt-in.
      }
      if (name.endsWith('Classes')) {
        expect([name, (value as string).length > 0]).toEqual([name, true]);
        expect(value).not.toContain('${');
      }
    }
  });

  it('a dialog positioner sits above its backdrop, as DialogPositioner', () => {
    const positioner = recipes.cn(
      recipes.drawerPositionerRecipe({ isResizing: false }),
      recipes.dialogPositionerClasses,
    );
    expect(positioner).toContain('z-[calc(var(--drawer-positioner-z-index)');
    expect(recipes.backdropClasses).toContain('z-[calc(var(--drawer-overlay-z-index)');
  });

  it('cn lets a later radius or icon size replace a recipe’s', () => {
    expect(recipes.cn('rounded-8 [&_svg]:icon-sm', 'rounded-4 [&_svg]:icon-lg')).toBe(
      'rounded-4 [&_svg]:icon-lg',
    );
    expect(recipes.cn('rounded-12', 'rounded-full')).toBe('rounded-full');
    expect(recipes.cn('rounded-8', 'rounded-t-4')).toBe('rounded-8 rounded-t-4');
  });

  it('focusRingClasses appears in a scanned component file', () => {
    const hit = files(COMPONENTS).some(file =>
      readFileSync(file, 'utf8').includes(recipes.focusRingClasses),
    );
    expect(hit).toBe(true);
  });
});
