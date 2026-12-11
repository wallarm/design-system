import { describe, expect, it } from '@rstest/core';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

// Guards the dark theme's hand-picked colors: neutral surfaces carry no hue, status tints are
// not built on blue, and body text keeps WCAG AA on the page and on the surfaces.
const read = (f: string) => readFileSync(path.join(__dirname, f), 'utf8');
const palette = new Map<string, string>();
for (const f of readdirSync(path.join(__dirname, 'colors'))) {
  for (const m of read(`colors/${f}`).matchAll(
    /--color-([a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{6})\s*;/g,
  )) {
    palette.set(m[1] as string, m[2] as string);
  }
}

const semantic = read('semantic.css');
const darkStart = semantic.indexOf('[data-theme="dark"] {');
const blocks = {
  light: semantic.slice(0, darkStart),
  dark: semantic.slice(darkStart, semantic.indexOf('\n}', darkStart)),
};
type Theme = keyof typeof blocks;
type Rgba = [number, number, number, number];

const raw = (theme: Theme, name: string): string => {
  const m = blocks[theme].match(new RegExp(`--color-${name}\\s*:\\s*([^;]+);`));
  if (!m) throw new Error(`no --color-${name} in the ${theme} theme`);
  return (m[1] as string).trim();
};

const color = (theme: Theme, name: string): Rgba => {
  const value = raw(theme, name);
  const hex =
    value.match(/^#([0-9a-fA-F]{6})$/)?.[0] ??
    palette.get(value.match(/var\(--color-([a-z0-9-]+)\)/)?.[1] ?? '');
  if (!hex) throw new Error(`cannot resolve --color-${name}: ${value}`);
  const alpha = value.match(/\/\s*(\d+)%\)$/);
  return [1, 3, 5]
    .map(i => Number.parseInt(hex.slice(i, i + 2), 16))
    .concat(alpha ? Number(alpha[1]) / 100 : 1) as Rgba;
};

const over = ([r, g, b, a]: Rgba, [br, bg, bb]: Rgba): Rgba => [
  r * a + br * (1 - a),
  g * a + bg * (1 - a),
  b * a + bb * (1 - a),
  1,
];
const luminance = ([r, g, b]: Rgba) => {
  const [x, y, z] = [r, g, b].map(c => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * x + 0.7152 * y + 0.0722 * z;
};
const ratio = (text: Rgba, bg: Rgba) => {
  const [hi, lo] = [luminance(over(text, bg)), luminance(bg)].sort((a, b) => b - a) as [
    number,
    number,
  ];
  return (hi + 0.05) / (lo + 0.05);
};

const SURFACES = ['bg-page-bg', 'bg-surface-1', 'bg-surface-2', 'bg-surface-3'];

describe('dark theme colors', () => {
  it('neutral surfaces have no hue', () => {
    for (const name of [
      ...SURFACES,
      'bg-surface-4',
      'bg-surface-5',
      'bg-primary',
      'bg-light-primary',
      'bg-strong-primary',
    ]) {
      const [r, g, b] = color('dark', name);
      expect(Math.max(r, g, b) - Math.min(r, g, b), name).toBeLessThanOrEqual(2);
    }
  });

  it('warm and green status backgrounds are not built on blue', () => {
    for (const status of ['brand', 'danger', 'warning', 'success']) {
      for (const prefix of ['bg-', 'bg-light-', 'bg-strong-']) {
        const [r, g, b] = color('dark', prefix + status);
        expect(b, prefix + status).toBeLessThanOrEqual(Math.max(r, g));
      }
    }
  });

  it('slate syntax colors stay readable on a neutral code block', () => {
    const code = over(color('dark', 'component-code-snippet-bg'), color('dark', 'bg-surface-1'));
    expect(ratio(color('dark', 'syntax-no-syntax'), code)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(color('dark', 'syntax-operator'), code)).toBeGreaterThanOrEqual(4.5);
    // Comments are quiet on purpose: 3.05 on the old navy block, 2.9 on neutral. The mapping is
    // code-managed, so this only guards against a further drop.
    expect(ratio(color('dark', 'syntax-comment'), code)).toBeGreaterThanOrEqual(2.8);
  });
});

describe.each(['light', 'dark'] as const)('text contrast in the %s theme', theme => {
  it.each(['text-primary', 'text-secondary'])('%s passes AA on the page and surfaces', text => {
    for (const bg of SURFACES) {
      expect(
        ratio(color(theme, text), color(theme, bg)),
        `${text} on ${bg}`,
      ).toBeGreaterThanOrEqual(4.5);
    }
  });
});
