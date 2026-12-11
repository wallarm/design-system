import { describe, expect, it } from '@rstest/core';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

// Tailwind v4 emits no CSS for a utility whose `--color-*` token does not exist, so a
// typo or a removed token renders nothing and fails nowhere. This test is that check.
const src = path.resolve(__dirname, '..');
const files = (dir: string, ext: RegExp): string[] =>
  readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .filter(f => ext.test(f))
    .map(f => path.join(dir, f));

const tokens = new Set(
  files(__dirname, /\.css$/).flatMap(f =>
    [...readFileSync(f, 'utf8').matchAll(/--color-([a-z0-9-]+)\s*:/g)].map(m => m[1] as string),
  ),
);
// Only names in a semantic namespace (`bg-…`, `text-…`, `badge-…`) are checked, so
// unrelated utilities like `text-sm` or `border-2` never match.
const semantic = readFileSync(path.join(__dirname, 'semantic.css'), 'utf8');
const namespaces = new Set([...semantic.matchAll(/--color-([a-z]+)-/g)].map(m => m[1] as string));

const UTILITY =
  /(?<![\w-])(?:bg|text|border(?:-[trblxyse])?|fill|stroke|ring(?:-offset)?|outline|divide|from|via|to|decoration|accent|caret|placeholder)-([a-z][a-z0-9-]*[a-z0-9])(?![\w-]|\$\{)/g;
const VAR = /var\(--color-([a-z0-9-]+)[,)]/g;

const unknownTokens = () =>
  files(src, /\.(tsx?|css|mdx)$/).flatMap(file => {
    const rel = path.relative(src, file);
    return readFileSync(file, 'utf8')
      .split('\n')
      .flatMap((line, i) =>
        /^\s*(\/\/|\*)/.test(line)
          ? []
          : [...line.matchAll(UTILITY), ...line.matchAll(VAR)]
              .map(m => m[1] as string)
              // A one-segment name (`text-badge`) is a plain string value, not a token
              .filter(
                name =>
                  name.includes('-') &&
                  namespaces.has(name.split('-')[0] as string) &&
                  !tokens.has(name),
              )
              .map(name => `${rel}:${i + 1} ${name}`),
      );
  });

describe('theme tokens', () => {
  it('every semantic color utility and var() resolves to a defined --color-* token', () => {
    expect(unknownTokens()).toEqual([]);
  });
});

// The dark theme's base gray is neutral and the light theme's is slate. The `slate` badge color is
// the plain gray badge, so on dark it is drawn in neutral too; only the code-managed syntax colors
// keep slate there.
describe('base gray of the dark theme', () => {
  const SLATE_ALLOWED = /^(syntax-|data-viz-|chart-)/;
  const start = semantic.indexOf('[data-theme="dark"] {');
  const dark = semantic.slice(start, semantic.indexOf('\n}', start));

  it('finds the dark block', () => {
    expect(dark).toContain('--color-bg-page-bg');
  });

  it('neutral roles do not use slate', () => {
    const offenders = [...dark.matchAll(/--color-([a-z0-9-]+)\s*:\s*([^;]*slate[^;]*);/g)]
      .map(m => m[1] as string)
      .filter(name => !SLATE_ALLOWED.test(name));
    expect(offenders).toEqual([]);
  });

  it('neutral has a 975 step', () => {
    expect(tokens.has('neutral-975')).toBe(true);
  });
});
