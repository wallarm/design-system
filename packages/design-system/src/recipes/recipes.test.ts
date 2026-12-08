// The snapshot below is the public recipe API: renaming or removing a name is a breaking change
// and needs a `@wallarm-org/migrator` migration. Adding a name only updates the snapshot.

import { createElement } from 'react';
import { describe, expect, it } from '@rstest/core';
import { render } from '@testing-library/react';
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { accordionTriggerVariants } from '../components/Accordion/classes';
import { buttonVariants } from '../components/Button/classes';
import { ButtonBase } from '../components/ButtonBase';
import { buttonBaseVariants } from '../components/ButtonBase/classes';
import { inputGroupVariants } from '../components/InputGroup/classes';
import { tabsTriggerVariants } from '../components/Tabs/classes';
import { ToggleButton } from '../components/ToggleButton';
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

  // A part recipe changes nothing on DS markup: it keeps every class of the DS recipe and adds only
  // classes scoped to an attribute DS never writes (`aria-disabled` on a button, presence
  // `data-readonly`), so a native `:disabled` looks the same.
  it('a …PartRecipe keeps the DS classes and adds only attribute-scoped ones', () => {
    const variants = ['primary', 'outline', 'ghost', 'secondary'] as const;
    const colors = ['brand', 'neutral', 'neutral-alt', 'destructive'] as const;
    const pairs: [string, string][] = [
      ...(['small', 'medium', 'large', 'inline-edit'] as const).map(
        size =>
          [buttonBaseVariants({ size }), recipes.buttonBasePartRecipe({ size })] as [
            string,
            string,
          ],
      ),
      ...variants.flatMap(variant =>
        colors.map(
          color =>
            [buttonVariants({ variant, color }), recipes.buttonPartRecipe({ variant, color })] as [
              string,
              string,
            ],
        ),
      ),
      ...(['default', 'medium', 'small', 'inline-edit'] as const).map(
        size =>
          [inputGroupVariants({ size }), recipes.inputGroupPartRecipe({ size })] as [
            string,
            string,
          ],
      ),
      ...(['medium', 'small'] as const).map(
        size =>
          [tabsTriggerVariants({ size }), recipes.tabsTriggerPartRecipe({ size })] as [
            string,
            string,
          ],
      ),
      ...(['primary', 'secondary', 'section'] as const).map(
        variant =>
          [
            accordionTriggerVariants({ variant }),
            recipes.accordionTriggerPartRecipe({ variant }),
          ] as [string, string],
      ),
      ...(['outline', 'ghost'] as const).flatMap(variant =>
        (['brand', 'neutral'] as const).flatMap(color =>
          [true, false].map(
            active =>
              [
                recipes.toggleButtonRecipe({ variant, color, active }),
                recipes.toggleButtonPartRecipe({ variant, color, active }),
              ] as [string, string],
          ),
        ),
      ),
    ];
    for (const [ds, part] of pairs) {
      expect(part.startsWith(ds)).toBe(true);
      for (const added of part.slice(ds.length).split(' ').filter(Boolean)) {
        expect([
          added,
          /^(aria-disabled:|data-disabled:|has-\[\[data-slot=input\]\[data-readonly\])/.test(added),
        ]).toEqual([added, true]);
      }
    }
  });

  // DS keeps `toggleButtonVariants` private, so the recipe is a copy; the rendered DS component is
  // its oracle.
  it('toggleButtonRecipe matches ToggleButton for every variant, color and state', () => {
    for (const variant of ['outline', 'ghost'] as const)
      for (const color of ['brand', 'neutral'] as const)
        for (const active of [true, false]) {
          const ds = render(
            createElement(ToggleButton, { variant, color, active, 'data-testid': 'ds' }, 'Pin'),
          );
          const ours = render(
            createElement(
              ButtonBase,
              {
                size: 'large',
                className: recipes.toggleButtonRecipe({ variant, color, active }),
                'data-testid': 'ours',
              },
              'Pin',
            ),
          );
          expect([variant, color, active, ours.getByTestId('ours').className]).toEqual([
            variant,
            color,
            active,
            ds.getByTestId('ds').className,
          ]);
          ds.unmount();
          ours.unmount();
        }
  });

  it('splitButtonRecipe is the SplitButton classes', () => {
    expect(recipes.splitButtonRecipe()).toContain('[&>:first-child]:rounded-r-none');
  });
});
