import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

import { describe, expect, it } from '@rstest/core';
import { parse, type Rule } from 'postcss';
import { compile } from 'tailwindcss';

import { cn } from '../utils/cn';

const require = createRequire(path.join(__dirname, 'shimmer.test.ts'));
const tailwindTheme = readFileSync(require.resolve('tailwindcss/theme.css'), 'utf8');
const source = readFileSync(path.join(__dirname, 'utilities/shimmer.css'), 'utf8');
const build = async () => {
  const compiler = await compile(`${tailwindTheme}\n@import './index.css';\n@tailwind utilities;`, {
    base: __dirname,
    loadStylesheet: async (id, base) => {
      const file = path.resolve(base, id);
      return { path: file, base: path.dirname(file), content: readFileSync(file, 'utf8') };
    },
  });
  return compiler.build(['shimmer-text', 'shimmer-block', 'shimmer-paused', 'animate-none']);
};

describe('shimmer utilities', () => {
  it('shares one keyframe and a two-second period outside the theme namespace', async () => {
    const root = parse(await build());
    const keyframes: string[] = [];
    root.walkAtRules('keyframes', rule => {
      if (rule.params.includes('shimmer')) keyframes.push(rule.params);
    });
    expect(keyframes).toEqual(['ds-shimmer']);
    const period: string[] = [];
    root.walkDecls('--shimmer-duration', decl => {
      period.push(decl.value);
    });
    expect(period).toEqual(['2000ms']);
    expect(source).not.toContain('@theme');
    for (const selector of ['.shimmer-text', '.shimmer-block', '.shimmer-paused']) {
      const rules: Rule[] = [];
      root.walkRules(selector, rule => {
        if (rule.parent?.type !== 'atrule' || rule.parent.name !== 'media') rules.push(rule);
      });
      expect(rules).toHaveLength(1);
    }
  });

  it('emits both off switches after the loading recipes', async () => {
    const selectors: string[] = [];
    parse(await build()).walkRules(rule => {
      selectors.push(rule.selector);
    });
    for (const recipe of ['.shimmer-text', '.shimmer-block']) {
      expect(selectors.indexOf('.animate-none')).toBeGreaterThan(selectors.indexOf(recipe));
      expect(selectors.indexOf('.shimmer-paused')).toBeGreaterThan(selectors.indexOf(recipe));
    }
    expect(cn('shimmer-text', 'shimmer-paused')).toBe('shimmer-text shimmer-paused');
    expect(cn('shimmer-block', 'animate-none')).toBe('shimmer-block animate-none');
  });

  it('preserves the Skeleton palette and exposes colour-only overrides', async () => {
    const css = await build();
    expect(css.includes('--ds-shimmer-palette: var(--color-slate-600)')).toBe(true);
    expect(css.includes('--ds-shimmer-palette: var(--color-neutral-600)')).toBe(true);
    expect(
      css.includes(
        'var(--shimmer-base, color-mix(in oklab, var(--ds-shimmer-palette) 6%, transparent))',
      ),
    ).toBe(true);
    expect(
      css.includes(
        'var(--shimmer-color, color-mix(in oklab, var(--ds-shimmer-palette) 16%, transparent))',
      ),
    ).toBe(true);
    expect(css.includes('var(--shimmer-fill, transparent)')).toBe(true);
  });

  it('keeps real text, selection, RTL and static accessibility fallbacks', async () => {
    const root = parse(await build());
    for (const selector of ['.shimmer-text', '.shimmer-block']) {
      const rules: Rule[] = [];
      root.walkRules(selector, rule => {
        if (rule.parent?.type !== 'atrule' || rule.parent.name !== 'media') rules.push(rule);
      });
      const rule = rules[0];
      if (!rule) throw new Error(`Missing ${selector}`);
      // Tailwind lifts text's outer @supports and flattens its nested rules.
      const container = selector === '.shimmer-text' ? rule.parent : rule;
      if (!container) throw new Error(`Missing ${selector} container`);
      const media: string[] = [];
      container.walkAtRules('media', block => {
        expect(block.params).toContain('prefers-reduced-motion: reduce');
        expect(block.params).toContain('forced-colors: active');
        expect(block.toString()).toContain('animation: none');
        media.push(block.toString());
      });
      expect(media).toHaveLength(1);
      expect(container.toString()).toContain('animation-direction: reverse');
      if (selector === '.shimmer-text') {
        expect(rule.parent?.type).toBe('atrule');
        if (rule.parent?.type === 'atrule') expect(rule.parent.name).toBe('supports');
        expect(container.toString()).toContain('::selection');
        expect(media[0]).toContain('-webkit-text-fill-color: currentColor');
        expect(media[0]).toContain('background-image: none');
      } else {
        expect(media[0]).toContain('background-image: linear-gradient(');
        expect(media[0]).not.toContain('--shimmer-color');
      }
    }
  });
});
