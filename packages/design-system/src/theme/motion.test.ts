import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

import { describe, expect, it } from '@rstest/core';
import { parse } from 'postcss';
import { compile } from 'tailwindcss';

import { MOTION_DURATION_MS } from './motion';

const motion = readFileSync(path.join(__dirname, 'motion.css'), 'utf8');
const require = createRequire(path.join(__dirname, 'motion.test.ts'));
const tailwindTheme = readFileSync(require.resolve('tailwindcss/theme.css'), 'utf8');

const durationTokens = {
  '--transition-duration-press': '100ms',
  '--transition-duration-hover': '150ms',
  '--transition-duration-fade': '150ms',
  '--transition-duration-fade-exit': '90ms',
  '--transition-duration-popup': '150ms',
  '--transition-duration-popup-exit': '120ms',
  '--transition-duration-overlay': '200ms',
  '--transition-duration-overlay-exit': '150ms',
  '--transition-duration-panel': '260ms',
  '--transition-duration-indicator': '200ms',
  '--transition-duration-sheet': '300ms',
  '--transition-duration-sheet-exit': '150ms',
  '--transition-duration-toast': '300ms',
  '--transition-duration-toast-exit': '150ms',
  '--transition-duration-reveal': '400ms',
  '--transition-duration-reveal-exit': '250ms',
  '--transition-duration-fast': '120ms',
  '--transition-duration-base': '180ms',
  '--transition-duration-slow': '280ms',
};
const easingTokens = {
  '--ease-panel': 'cubic-bezier(0.2, 0.4, 0.2, 1)',
  '--ease-out': 'cubic-bezier(0, 0, 0.2, 1)',
  '--ease-out-strong': 'cubic-bezier(0.23, 1, 0.32, 1)',
  '--ease-in-out-strong': 'cubic-bezier(0.77, 0, 0.175, 1)',
};
const defaultTokens = {
  '--default-transition-duration': '150ms',
  '--default-transition-timing-function': 'cubic-bezier(0, 0, 0.2, 1)',
};

const tokens = (css: string, prefix = '--') => {
  const values = new Map<string, string>();
  parse(css).walkDecls(declaration => {
    if (declaration.prop.startsWith(prefix)) {
      values.set(declaration.prop, declaration.value);
    }
  });
  return Object.fromEntries(values);
};

const declarations = (css: string, selector: string) => {
  const values = new Map<string, string>();
  parse(css).walkRules(selector, rule => {
    rule.walkDecls(declaration => {
      values.set(declaration.prop, declaration.value);
    });
  });
  return Object.fromEntries(values);
};

// Compile the real theme import with the installed Tailwind, without scanning source
// files: build([]) proves tokens survive even when no utility references them.
const buildTheme = async (candidates: string[]) => {
  const compiler = await compile(`${tailwindTheme}\n@import './index.css';\n@tailwind utilities;`, {
    base: __dirname,
    loadStylesheet: async (id, base) => {
      const file = path.resolve(base, id);
      return { path: file, base: path.dirname(file), content: readFileSync(file, 'utf8') };
    },
  });
  return compiler.build(candidates);
};

describe('motion tokens', () => {
  it('pins every duration, easing and default value', () => {
    expect(tokens(motion)).toEqual({ ...durationTokens, ...easingTokens, ...defaultTokens });
  });

  it('keeps the JS timer durations equal to the CSS durations', () => {
    const jsDurations = Object.fromEntries(
      Object.entries(MOTION_DURATION_MS).map(([role, milliseconds]) => [
        `--transition-duration-${role.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)}`,
        `${milliseconds}ms`,
      ]),
    );
    expect(jsDurations).toEqual(tokens(motion, '--transition-duration-'));
  });

  it('emits every motion token through the theme import without any utility candidates', async () => {
    const css = await buildTheme([]);
    expect(declarations(css, ':root, :host')).toMatchObject({
      ...durationTokens,
      ...easingTokens,
      ...defaultTokens,
    });
    expect(css).not.toContain('.duration-reveal');
  });

  it('resolves named duration and easing utilities with the installed Tailwind namespaces', async () => {
    const css = await buildTheme([
      'duration-popup',
      'duration-popup-exit',
      'ease-panel',
      'ease-out-strong',
    ]);
    expect(declarations(css, '.duration-popup')).toMatchObject({
      'transition-duration': 'var(--transition-duration-popup)',
    });
    expect(declarations(css, '.duration-popup-exit')).toMatchObject({
      'transition-duration': 'var(--transition-duration-popup-exit)',
    });
    expect(declarations(css, '.ease-panel')).toMatchObject({
      'transition-timing-function': 'var(--ease-panel)',
    });
    expect(declarations(css, '.ease-out-strong')).toMatchObject({
      'transition-timing-function': 'var(--ease-out-strong)',
    });
  });

  it('uses ease-out defaults in bare transitions and the hover overlay @apply', async () => {
    const css = await buildTheme([
      'transition',
      'transition-all',
      'transition-colors',
      'transition-opacity',
      'transition-transform',
      'overlay',
    ]);
    for (const selector of [
      '.transition',
      '.transition-all',
      '.transition-colors',
      '.transition-opacity',
      '.transition-transform',
      '.overlay',
    ]) {
      expect(declarations(css, selector)).toMatchObject({
        'transition-duration': 'var(--tw-duration, var(--default-transition-duration))',
        'transition-timing-function': 'var(--tw-ease, var(--default-transition-timing-function))',
      });
    }
    expect(tokens(css)).toMatchObject(defaultTokens);
  });
});
