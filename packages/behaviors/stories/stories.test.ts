// Gate: the primitive stories show the parts alone. No classes, recipes or design system: the look
// is the docs theme's (`.storybook/theme`), which styles parts by `data-slot` and state.
import { describe, expect, it } from '@rstest/core';
import { readdirSync, readFileSync } from 'node:fs';
import { basename, join, relative } from 'node:path';
import { importsOf } from '../src/tests/imports';

const ROOT = join(__dirname, '..');

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? files(path) : [path];
  });

const stories = files(__dirname).filter(file => /\.stories\.tsx$|[/\\]icons\.tsx$/.test(file));
const pages = files(__dirname).filter(file => file.endsWith('.mdx'));
const storybook = files(join(ROOT, '.storybook'));

/** Where a hook hands back a value to apply: item offsets, node positions. */
const STYLE_ALLOWED = ['Virtualizer.stories.tsx', 'Canvas.stories.tsx'];

const ALLOWED_IMPORTS = [
  /^react$/,
  /^@wallarm-org\/behaviors(\/react|\/agent)?$/,
  /^storybook-react-rsbuild$/,
  // The Pagination and Tabs link demos.
  /^@tanstack\/react-router$/,
  /^\.\/(icons|renderStory)$/,
  /^\.\/fixtures\//,
];

const FORBIDDEN = /className|\bcn\(|recipes|design-system|data-variant|data-layout/;

/** `file:line: text` of every line that matches. */
const hits = (list: string[], pattern: RegExp) =>
  list.flatMap(file =>
    readFileSync(file, 'utf8')
      .split('\n')
      .flatMap((line, i) =>
        pattern.test(line) ? [`${relative(ROOT, file)}:${i + 1}: ${line.trim()}`] : [],
      ),
  );

describe('primitive stories', () => {
  it('finds the stories and pages', () => {
    expect(stories.length).toBeGreaterThan(1);
    expect(pages.length).toBeGreaterThan(1);
  });

  it('use no class, recipe, design system or docs-only attribute', () => {
    expect(hits(stories, FORBIDDEN)).toEqual([]);
  });

  it('set `style` only where a hook hands back the value', () => {
    const styled = stories.filter(file => !STYLE_ALLOWED.includes(basename(file)));
    expect(hits(styled, /\bstyle=/)).toEqual([]);
  });

  it('import only react, behaviors, the router demo and their own helpers', () => {
    const outside = stories.flatMap(file =>
      importsOf(file)
        .filter(({ spec }) => !ALLOWED_IMPORTS.some(allowed => allowed.test(spec)))
        .map(({ spec }) => `${relative(ROOT, file)}: ${spec}`),
    );
    expect(outside).toEqual([]);
  });

  it('pages name no recipe or class', () => {
    expect(hits(pages, /Recipe|recipes|className/)).toEqual([]);
  });

  it('the Storybook config imports no design system', () => {
    expect(hits(storybook, /@wallarm-org\/design-system/)).toEqual([]);
  });
});
