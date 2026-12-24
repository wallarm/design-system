import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

import { describe, expect, it } from '@rstest/core';
import { parse } from 'postcss';
import { compile } from 'tailwindcss';

import { avatarVariants } from '../Avatar/classes';
import { chatSuggestionVariants } from '../Chat/classes';
import { paginationItemVariants } from '../Pagination/classes';
import { tableHeaderButtonClass } from '../Table/classes';
import { buttonBaseVariants } from './classes';

describe('Independent button surfaces', () => {
  it.each([
    ['Pagination', paginationItemVariants(), 'active:not-disabled:scale-[.97]'],
    ['Chat suggestion', chatSuggestionVariants(), 'active:not-disabled:scale-[.97]'],
    ['Table header', tableHeaderButtonClass, 'active:not-disabled:scale-90'],
    [
      'Avatar',
      avatarVariants(),
      '[&:is(button,a[href],[role=button])]:active:not-disabled:not-aria-disabled:scale-[.97]',
    ],
  ])('%s uses the press duration and removes scale under reduced motion', (_, classes, press) => {
    const tokens = classes.split(/\s+/);
    expect(tokens).toContain(
      'transition-[color,background-color,border-color,box-shadow,opacity,scale]',
    );
    expect(tokens).toContain('duration-press');
    expect(tokens).toContain('ease-out');
    expect(tokens).toContain(press);
    expect(tokens).toContain(`motion-reduce:${press.replace(/scale-.*$/, 'scale-none')}`);
  });

  it('does not give non-interactive Avatar roots an unconditional press scale', () => {
    expect(avatarVariants().split(/\s+/)).not.toContain('active:not-disabled:scale-[.97]');
  });
});

describe('Compiled press CSS', () => {
  it('emits guarded scale rules and times the existing overlay without creating a new one', async () => {
    const require = createRequire(path.join(__dirname, 'pressSurfaces.test.ts'));
    const theme = readFileSync(require.resolve('tailwindcss/theme.css'), 'utf8');
    const motion = readFileSync(path.join(__dirname, '../../theme/motion.css'), 'utf8');
    const overlay = readFileSync(
      path.join(__dirname, '../../theme/utilities/hover-overlay.css'),
      'utf8',
    );
    const compiler = await compile(`${theme}\n${motion}\n${overlay}\n@tailwind utilities;`);
    const candidates = [
      ...buttonBaseVariants({ fullWidth: false, pressable: true }).split(/\s+/),
      ...avatarVariants().split(/\s+/),
      'overlay',
    ];
    const css = compiler.build(candidates);
    expect(css).toContain('scale: .97');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('[data-slot=split-button] .');
    expect(css).toContain(
      ':is(button, a[href], [role=button]):active:not(:disabled):not([aria-disabled="true"])',
    );

    const root = parse(css);
    const overlayDeclarations = new Map<string, string>();
    root.walkRules(rule => {
      if (rule.selector === '.overlay' || rule.selector === '.overlay:before') {
        rule.walkDecls(decl => {
          overlayDeclarations.set(decl.prop, decl.value);
        });
      }
    });
    expect(overlayDeclarations.get('overflow')).toBe('hidden');
    expect(overlayDeclarations.get('pointer-events')).toBe('none');

    const beforeDurationDeclarations = new Map<string, string>();
    root.walkRules(rule => {
      if (
        rule.selector.startsWith('.') &&
        rule.selector.includes('before') &&
        rule.selector.includes('duration-press')
      ) {
        rule.walkDecls(decl => {
          beforeDurationDeclarations.set(decl.prop, decl.value);
        });
      }
    });
    expect(beforeDurationDeclarations.get('transition-duration')).toBe(
      'var(--transition-duration-press)',
    );
    // A generated empty ::before would become an extra flex item on ghost buttons.
    expect(beforeDurationDeclarations.has('content')).toBe(false);
  });
});
