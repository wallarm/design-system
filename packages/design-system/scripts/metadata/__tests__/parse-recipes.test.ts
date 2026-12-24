import path from 'path';
import { fileURLToPath } from 'url';

import { describe, expect, it } from '@rstest/core';

import { parseRecipes } from '../parse-recipes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const INDEX = path.resolve(__dirname, '../../../src/recipes/index.ts');

describe('parseRecipes', () => {
  const recipes = parseRecipes(INDEX);
  const byName = (name: string) => recipes.find(r => r.name === name);

  it('reads a recipe with its variants, defaults and source', () => {
    const item = byName('menuItemRecipe');
    expect(item?.kind).toBe('recipe');
    expect(item?.variants.variant).toEqual(['default', 'brand', 'destructive']);
    expect(item?.source).toBe('src/components/DropdownMenu/classes.ts');
    expect(item?.import).toBe('@wallarm-org/design-system/recipes');
    expect(item?.role).not.toBe('');
  });

  it('reads a classes string and a util', () => {
    expect(byName('surfaceClasses')).toMatchObject({ kind: 'classes', variants: {}, defaults: {} });
    expect(byName('focusRingClasses')?.source).toBe('src/recipes/index.ts');
    expect(byName('cn')?.kind).toBe('util');
    expect(byName('listPanelClasses')?.source).toBe('src/components/Table/classes.ts');
  });

  it('lists every runtime export, not the VariantProps type', () => {
    expect(recipes.every(r => r.role.length > 0)).toBe(true);
    expect(byName('VariantProps')).toBeUndefined();
    expect(recipes.length).toBe(125);
  });

  it('reads the variants of a composed part recipe and of a local cva', () => {
    expect(byName('buttonPartRecipe')).toMatchObject({
      kind: 'recipe',
      source: 'src/components/Button/classes.ts',
    });
    expect(byName('buttonPartRecipe')?.variants.color).toEqual([
      'brand',
      'neutral',
      'neutral-alt',
      'destructive',
    ]);
    expect(byName('toggleButtonRecipe')?.variants.active).toEqual(['true', 'false']);
    expect(byName('toggleButtonRecipe')?.source).toBe('src/recipes/index.ts');
    expect(byName('toggleButtonPartRecipe')?.variants.active).toEqual(['true', 'false']);
  });
});
