import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

import { describe, expect, it } from '@rstest/core';
import postcss, { parse } from 'postcss';
import { compile } from 'tailwindcss';

import { cn } from '../utils/cn';

const source = readFileSync(path.join(__dirname, 'utilities/scroll-fade.css'), 'utf8');
// Load the native Oxide scanner outside Rstest's module bundling.
const require = createRequire(path.join(__dirname, 'scroll-fade.test.ts'));
const tailwindPostcss: typeof import('@tailwindcss/postcss').default = require('@tailwindcss/postcss');
const candidates = [
  'scroll-fade',
  'scroll-fade-x',
  'scroll-fade-xy',
  'scroll-fade-always',
  'scroll-fade-12',
  'scroll-fade-t-0',
  'scroll-fade-b-8',
  'scroll-fade-s-12',
  'scroll-fade-e-16',
  'scroll-fade-inset-t-32',
  'scroll-fade-inset-b-8',
  'scroll-fade-inset-s-12',
  'scroll-fade-inset-e-16',
  'scroll-fade-clear-28',
];
const build = async () =>
  (await compile(`@theme { --spacing: 1px; }\n${source}\n@tailwind utilities;`)).build(candidates);

describe('scroll-fade compiled CSS', () => {
  it('emits all axes, four timeline keyframes and independent registered properties', async () => {
    const css = await build();
    const root = parse(css);
    for (const name of ['scroll-fade', 'scroll-fade-x', 'scroll-fade-xy']) {
      const rules: string[] = [];
      root.walkRules(`.${name}`, rule => {
        rules.push(rule.selector);
      });
      expect(rules).toHaveLength(1);
    }
    const properties: string[] = [];
    root.walkAtRules('property', rule => {
      properties.push(rule.params);
      expect(rule.toString()).toContain('inherits: false');
      if (rule.params.startsWith('--ds-')) {
        expect(rule.toString()).toContain('initial-value: 0px');
        expect(rule.toString()).toContain('<length>');
      }
    });
    expect(properties).toHaveLength(14);
    for (const edge of ['t', 'b', 's', 'e']) {
      expect(css).toContain(`@keyframes ds-scroll-fade-${edge}`);
    }
    expect(css).toContain('mask-composite: intersect');
    expect(css).toContain('&:dir(rtl)');
  });

  it('keeps timeline longhands after the production minifier', async () => {
    const css = await build();
    const result = await postcss([tailwindPostcss({ optimize: { minify: true } })]).process(
      `@import 'tailwindcss' source(none);\n@source inline('${candidates.join(' ')}');\n${source}`,
      { from: path.join(__dirname, 'scroll-fade.compiled.css') },
    );
    expect(result.css).not.toContain('\n  ');
    for (const output of [css, result.css]) {
      const root = parse(output);
      const timelines: string[] = [];
      root.walkDecls('animation-timeline', declaration => {
        timelines.push(declaration.value);
      });
      expect(timelines).toHaveLength(3);
      expect(timelines.join()).toContain('scroll(self');
      root.walkDecls('animation', () => {
        throw new Error('Animation shorthand resets the timeline');
      });
    }
  });

  it('emits the zag, attribute and static drivers', async () => {
    const css = await build();
    expect(css).toContain('@supports not (animation-timeline: scroll())');
    expect(css).toContain('[data-overflow]');
    expect(css).toContain(':not([data-at-start])');
    expect(css).toContain(':not([data-at-end])');
    expect(css).toContain('var(--transition-duration-fade)');
    for (const edge of ['x-start', 'x-end', 'y-start', 'y-end']) {
      expect(css).toContain(`var(--scroll-area-overflow-${edge}, 0px)`);
    }
    const staticRule = parse(css).nodes.find(
      node => node.type === 'rule' && node.selector === '.scroll-fade-always',
    );
    expect(staticRule?.toString()).toContain('animation-name: none');
    expect(staticRule?.toString()).toContain('transition-property: --ds-scroll-fade-t');
    expect(staticRule?.toString()).not.toContain('transition-duration');
  });

  it('makes modifiers variable-only and reserves scroll padding', async () => {
    const css = await build();
    const root = parse(css);
    for (const name of candidates.slice(4)) {
      let count = 0;
      root.walkRules(`.${name}`, rule => {
        rule.walkDecls(declaration => {
          count++;
          expect(declaration.prop.startsWith('--scroll-fade-')).toBe(true);
          expect(declaration.value).toMatch(/calc\(var\(--spacing\) \* \d+\)/);
        });
      });
      expect(count).toBe(1);
    }
    expect(css).toContain(
      'scroll-padding-block-start: calc(var(--scroll-fade-inset-t) + var(--ds-scroll-fade-max-t))',
    );
    expect(css).toContain(
      'scroll-padding-inline-end: calc(var(--scroll-fade-inset-e) + var(--ds-scroll-fade-max-e))',
    );
  });

  it('removes masks for increased contrast and keeps scroll feedback under reduced motion', () => {
    expect(source).toContain('@media (prefers-contrast: more)');
    expect(source).toContain('mask-image: none');
    expect(source).not.toMatch(/prefers-reduced-motion|\dms|cubic-bezier/);
    expect(cn('scroll-fade', 'scroll-fade-12', 'scroll-smooth', 'overflow-y-auto')).toBe(
      'scroll-fade scroll-fade-12 scroll-smooth overflow-y-auto',
    );
  });

  it('clamps stale native lengths without clipping a closing static fade', async () => {
    const css = await build();
    expect(css).toContain('--ds-scroll-fade-mask-b: var(--ds-scroll-fade-b)');
    expect(css).toContain(
      '--ds-scroll-fade-mask-b: min(var(--ds-scroll-fade-b), var(--ds-scroll-fade-max-b))',
    );
    expect(css).toContain(
      'min(var(--scroll-fade-clear), max(0px, var(--ds-scroll-fade-mask-b) - var(--ds-scroll-fade-size-b)))',
    );
    expect(css).toContain('var(--scroll-fade-clear) * sign(var(--ds-scroll-fade-size-b))');
  });
});
