import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

import { describe, expect, it } from '@rstest/core';
import { parse, type Rule } from 'postcss';
import { compile } from 'tailwindcss';

import { bulkBarSurfaceClasses } from '../components/BulkBar/classes';
import { drawerContentVariants, drawerPositionerVariants } from '../components/Drawer/classes';
import { feedbackPulseVariants } from '../components/FeedbackPulse/classes';
import { selectionBulkBarVariants } from '../components/Selection/classes';
import { cn } from '../utils/cn';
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
    const theme = parse(motion).nodes.find(node => node.type === 'atrule' && node.name === 'theme');
    expect(tokens(theme?.toString() ?? '')).toEqual({
      ...durationTokens,
      ...easingTokens,
      ...defaultTokens,
    });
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

const ownDeclarations = (rule: Rule) =>
  Object.fromEntries(
    rule.nodes.flatMap(node => (node.type === 'decl' ? [[node.prop, node.value]] : [])),
  );

describe('presence motion recipes', () => {
  it.each([
    ['table', bulkBarSurfaceClasses],
    ['selection', selectionBulkBarVariants()],
    ['feedback', feedbackPulseVariants()],
  ])('configures the %s bar with a short sheet fade and matching exit hold', async (_, classes) => {
    const css = await buildTheme(classes.split(' '));
    expect(tokens(css)).toMatchObject({
      '--motion-sheet-y': '8px',
      '--motion-sheet-opacity': '0',
      '--motion-sheet-enter': 'var(--transition-duration-overlay)',
      '--motion-sheet-exit': 'var(--transition-duration-popup-exit)',
    });
    expect(classes).not.toMatch(
      /animate-in|animate-out|fade-in|fade-out|slide-in|slide-out|animate-none/,
    );
    expect(css).toContain('opacity: var(--motion-sheet-opacity, 1)');
    // A transition-* utility would also override the recipe's duration/easing defaults.
    expect(css).not.toContain('var(--tw-ease');
    expect(css).not.toContain('var(--tw-duration');
    expect(classes).toContain(
      classes === feedbackPulseVariants()
        ? '[transition-property:opacity,transform,height]'
        : '[transition-property:opacity,transform]',
    );
    expect(css).toContain(
      'ds-presence-hold var(--motion-sheet-exit, var(--transition-duration-sheet-exit))',
    );
  });

  it.each(['motion-popup', 'motion-dialog', 'motion-scrim'])(
    '%s compiles a transition enter and an equally timed exit hold',
    async recipe => {
      const css = await buildTheme([recipe]);
      const root = parse(css);
      const rules: Rule[] = [];
      root.walkRules(`.${recipe}`, rule => {
        rules.push(rule);
      });
      expect(rules).toHaveLength(1);
      const rule = rules[0];
      if (!rule) throw new Error(`Missing ${recipe}`);
      const scrim = recipe === 'motion-scrim';
      const enter = scrim
        ? 'var(--transition-duration-overlay)'
        : 'var(--ds-motion-enter, var(--transition-duration-popup))';
      const exit = scrim
        ? 'var(--transition-duration-overlay-exit)'
        : 'var(--ds-motion-exit, var(--transition-duration-popup-exit))';
      expect(ownDeclarations(rule)).toMatchObject({
        opacity: '1',
        'transition-property': scrim
          ? 'opacity'
          : recipe === 'motion-dialog'
            ? 'opacity, transform, scale, translate'
            : 'opacity, transform',
        'transition-duration': enter,
        'transition-timing-function': 'var(--ease-panel)',
      });
      expect(ownDeclarations(rule)).not.toHaveProperty('animation');
      if (recipe === 'motion-dialog') {
        expect(ownDeclarations(rule)).toMatchObject({
          '--ds-motion-enter': 'var(--transition-duration-overlay)',
          '--ds-motion-exit': 'var(--transition-duration-overlay-exit)',
        });
      }
      const closed = rule.nodes.find(
        node => node.type === 'rule' && node.selector.includes('closed'),
      );
      if (closed?.type !== 'rule') throw new Error('Missing closed state');
      expect(ownDeclarations(closed)).toMatchObject({
        opacity: '0',
        'transition-duration': exit,
        'transition-timing-function': 'var(--ease-out)',
        animation: `ds-presence-hold ${exit} linear`,
      });
      const starting = rule.nodes.find(
        node => node.type === 'atrule' && node.name === 'starting-style',
      );
      expect(starting?.toString()).toContain('opacity: 0');
      if (scrim) {
        expect(rule.toString()).not.toContain('transform');
      } else {
        expect(ownDeclarations(rule).transform).toBe('scale(1)');
        expect(ownDeclarations(closed).transform).toBe('scale(var(--ds-motion-scale, .96))');
        expect(starting?.toString()).toContain('scale(var(--ds-motion-scale, .96))');
        const reduced = rule.nodes.find(node => node.type === 'atrule' && node.name === 'media');
        expect(reduced?.toString()).toContain('(prefers-reduced-motion: reduce)');
        expect(tokens(reduced?.toString() ?? '')).toEqual({ '--ds-motion-scale': '1' });
        expect(reduced?.toString()).not.toMatch(/animation|opacity|transition/);
      }
      const holds: string[] = [];
      root.walkAtRules('keyframes', keyframes => {
        if (keyframes.params === 'ds-presence-hold') holds.push(keyframes.toString());
      });
      expect(holds).toHaveLength(1);
      expect(tokens(holds[0] ?? '')).toEqual({ '--ds-presence-hold': '1' });
      expect(holds[0]).not.toMatch(/opacity|transform|visibility/);
    },
  );

  it('emits transition-none after every recipe so resizing can disable transitions', async () => {
    const recipes = ['motion-popup', 'motion-dialog', 'motion-scrim', 'motion-sheet'];
    const css = await buildTheme([...recipes, 'transition-none']);
    expect(declarations(css, '.transition-none')).toEqual({ 'transition-property': 'none' });
    for (const recipe of recipes) {
      expect(cn(recipe, 'transition-none')).toBe(`${recipe} transition-none`);
      expect(css.indexOf(`.${recipe} {`)).toBeGreaterThan(-1);
      expect(css.indexOf('.transition-none {')).toBeGreaterThan(css.indexOf(`.${recipe} {`));
    }
  });

  it('keeps the exported resizing variants and disables the sheet transition in compiled CSS', async () => {
    const classes = cn(drawerContentVariants({ isResizing: true }), 'motion-sheet');
    const css = await buildTheme(classes.split(' '));
    const properties: string[] = [];
    parse(css).walkRules(rule => {
      if (rule.selector === '.motion-sheet' || rule.selector === '.transition-none') {
        const property = ownDeclarations(rule)['transition-property'];
        if (property) properties.push(property);
      }
    });
    expect(properties).toEqual(['opacity, transform, scale, translate', 'none']);
    expect(drawerPositionerVariants({ isResizing: true })).toBe(
      drawerPositionerVariants({ isResizing: false }),
    );
    expect(css).toContain('ds-presence-hold');
  });

  it('defaults sheets to opaque travel, preserves individual translate and retains the reduced-motion fade', async () => {
    const css = await buildTheme(['motion-sheet']);
    const root = parse(css);
    const rules: Rule[] = [];
    root.walkRules('.motion-sheet', rule => {
      rules.push(rule);
    });
    const rule = rules[0];
    if (!rule) throw new Error('Missing motion-sheet');
    expect(ownDeclarations(rule)).toMatchObject({
      transform: 'translate(0, 0)',
      'transition-duration': 'var(--motion-sheet-enter, var(--transition-duration-sheet))',
      'transition-timing-function': 'var(--ease-panel)',
    });
    expect(ownDeclarations(rule).opacity).toBe('1');
    expect(ownDeclarations(rule)).not.toHaveProperty('translate');
    const closed = rule.nodes.find(node => node.type === 'rule');
    if (closed?.type !== 'rule') throw new Error('Missing closed sheet');
    expect(ownDeclarations(closed)).toMatchObject({
      transform: 'translate(var(--motion-sheet-x, 0), var(--motion-sheet-y, 0))',
      'transition-duration': 'var(--motion-sheet-exit, var(--transition-duration-sheet-exit))',
      'transition-timing-function': 'var(--ease-out)',
      animation:
        'ds-presence-hold var(--motion-sheet-exit, var(--transition-duration-sheet-exit)) linear',
    });
    expect(ownDeclarations(closed).opacity).toBe('var(--motion-sheet-opacity, 1)');
    const reduced = rule.nodes.find(node => node.type === 'atrule' && node.name === 'media');
    expect(reduced?.toString()).toContain('(prefers-reduced-motion: reduce)');
    expect(reduced?.toString()).toContain('transform: none');
    expect(reduced?.toString()).toContain('opacity: 0');
    expect(reduced?.toString()).toContain(
      'transition-duration: var(--motion-sheet-exit, var(--transition-duration-fade-exit))',
    );
    expect(reduced?.toString()).toContain(
      'animation-duration: var(--motion-sheet-exit, var(--transition-duration-fade-exit))',
    );
  });
});
