import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

import { describe, expect, it } from '@rstest/core';
import { parse } from 'postcss';
import { compile } from 'tailwindcss';

import { cn } from '../utils/cn';

const source = readFileSync(path.join(__dirname, 'components/prose.css'), 'utf8');
const require = createRequire(path.join(__dirname, 'prose.test.ts'));
const tailwindTheme = readFileSync(require.resolve('tailwindcss/theme.css'), 'utf8');
const build = async () => {
  const compiler = await compile(`${tailwindTheme}\n@import './index.css';\n@tailwind utilities;`, {
    base: __dirname,
    loadStylesheet: async (id, base) => {
      const file = path.resolve(base, id);
      return { path: file, base: path.dirname(file), content: readFileSync(file, 'utf8') };
    },
  });
  return compiler.build(['typeset', 'typeset-compact', 'typeset-scroll', 'mt-0', 'list-disc']);
};

describe('Prose styles', () => {
  it('compiles zero-specificity descendants and preserves component exclusions', async () => {
    const css = await build();
    // Tailwind preserves native nesting; the browser resolves & inside :where().
    expect(css).toContain(':where(&)');
    expect(css).toContain('[data-slot]:not(.typeset, .typeset-scroll)');
    expect(css).toContain('[data-not-prose]');
    const utility = parse(source).nodes.find(
      node => node.type === 'atrule' && node.params === 'typeset',
    );
    if (utility?.type !== 'atrule') throw new Error('Missing typeset utility');
    utility.walkRules(rule => {
      // Nested tag rules inherit the single guarded, zero-specificity descendant selector.
      expect(rule.selector.startsWith(':where(&)') || rule.selector.startsWith('&:where(')).toBe(
        true,
      );
    });
    const descendants = utility.nodes?.filter(node => node.type === 'rule') ?? [];
    expect(descendants).toHaveLength(2);
    expect(descendants[0]?.toString()).toContain(
      '& :is([data-slot]:not(.typeset, .typeset-scroll), [data-not-prose]) *',
    );
    expect(descendants[1]?.toString()).toContain('[data-not-prose]');
  });

  it('emits a variable-only compact preset and the complete public variable defaults', async () => {
    const css = await build();
    const compact = parse(css).nodes.find(
      node => node.type === 'rule' && node.selector === '.typeset-compact',
    );
    if (compact?.type !== 'rule') throw new Error('Missing compact preset');
    expect(
      compact.nodes.every(node => node.type === 'decl' && node.prop.startsWith('--prose-')),
    ).toBe(true);
    const variables: string[] = [];
    compact.walkDecls(decl => {
      variables.push(decl.prop);
    });
    expect(variables).toHaveLength(17);
    for (const variable of variables) expect(source).toContain(`var(${variable},`);
    expect(css).toContain('max-inline-size: var(--prose-measure, 720px)');
    expect(css).toContain('font-size: var(--text-sm)');
    expect(css).toContain('line-height: var(--leading-base)');
  });

  it('uses one native marker and preserves a semantic table inside its scroll wrapper', async () => {
    const css = await build();
    expect(css).toContain('list-style-type: disc');
    expect(css).toContain('::marker');
    expect(source).not.toContain('::before');
    expect(css).toContain('inline-size: max-content');
    expect(css).toContain('min-inline-size: 100%');
    expect(css).toContain('overscroll-behavior-x: contain');
    expect(source).not.toContain('display: block');
  });

  it('keeps accessibility fallbacks, theme tokens and consumer overrides', async () => {
    const css = await build();
    expect(css).toContain('prefers-reduced-motion: reduce');
    expect(css).toContain('forced-colors: active');
    expect(css).toContain('text-decoration-line: underline');
    expect(source).not.toMatch(/--color-syntax-|\d+ms|cubic-bezier/);
    expect(cn('typeset', 'typeset-compact', 'mt-0')).toBe('typeset typeset-compact mt-0');
  });
});
