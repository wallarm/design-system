import type { DesignSystemMetadata, TokenMetadata } from '@wallarm-org/mcp-core';

import { levenshtein } from './guidelines';
import { tokenUtilities } from './search-token';

type Rgb = [r: number, g: number, b: number];
interface Color {
  rgb: Rgb;
  alpha: number;
}

const AA_TEXT = 4.5;
const WHITE: Rgb = [255, 255, 255];

/** A color value as the theme files write it: hex, `var(--…)`, `--alpha(… / N%)`, `transparent`. */
function readColor(value: string, tokens: Map<string, string>): Color | undefined {
  const text = value.trim();
  if (text === 'transparent') return { rgb: WHITE, alpha: 0 };
  const ref = /^var\((--[\w-]+)\)$/.exec(text)?.[1];
  if (ref) return readColor(tokens.get(ref) ?? '', tokens);
  const [, inner, percent] = /^--alpha\((.+) \/ ([\d.]+)%\)$/.exec(text) ?? [];
  if (inner) {
    const color = readColor(inner, tokens);
    return color && { ...color, alpha: (color.alpha * Number(percent)) / 100 };
  }
  const hex = /^#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.exec(text)?.[1];
  if (!hex) return undefined;
  const full = hex.length < 6 ? hex.replace(/./g, '$&$&') : hex;
  const at = (i: number) => Number.parseInt(full.slice(i, i + 2) || 'ff', 16);
  return { rgb: [at(0), at(2), at(4)], alpha: at(6) / 255 };
}

// Rounded, as a screen paints it.
const blend = (c: number, u: number, alpha: number) => Math.round(c * alpha + u * (1 - alpha));
const over = ({ rgb: [r, g, b], alpha }: Color, [ur, ug, ub]: Rgb): Rgb => [
  blend(r, ur, alpha),
  blend(g, ug, alpha),
  blend(b, ub, alpha),
];

/** WCAG 2 relative luminance. */
const linear = (c: number) =>
  c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4;
function luminance([r, g, b]: Rgb): number {
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

const shortName = (token: TokenMetadata) => token.name.replace('--color-', '');

/** `check_contrast`: the WCAG contrast of two colors, each a token, a utility or hex. */
export function contrastText(
  metadata: DesignSystemMetadata,
  foreground: string,
  background: string,
  theme: 'light' | 'dark' = 'light',
): string {
  // `semantic-dark` comes after `semantic`, so its values win.
  const all = metadata.tokens
    .filter(category => theme === 'dark' || category.name !== 'semantic-dark')
    .flatMap(category => category.tokens);
  const tokens = new Map(all.map(token => [token.name, token.value]));
  const colors = all.filter(token => token.name.startsWith('--color-'));

  /** The color, or why there is none. */
  const resolve = (input: string): Color | string => {
    const query = input.trim().toLowerCase();
    const direct = readColor(query, tokens);
    if (direct) return direct;
    const token =
      colors.find(t => t.name === query || t.name === `--${query}` || shortName(t) === query) ??
      colors.find(t => tokenUtilities(t.name).includes(query));
    if (token) {
      return (
        readColor(`var(${token.name})`, tokens) ??
        `Can't read the color of \`${token.name}\`: \`${tokens.get(token.name)}\`.`
      );
    }
    const distance = (t: TokenMetadata) =>
      Math.min(...[shortName(t), ...tokenUtilities(t.name)].map(name => levenshtein(query, name)));
    const closest = [...new Map(colors.map(t => [t.name, distance(t)]))]
      .sort(([, a], [, b]) => a - b)
      .slice(0, 3)
      .map(([name]) => `\`${name}\``);
    return `Token "${input}" not found. Closest: ${closest.join(', ')}`;
  };

  const text = resolve(foreground);
  if (typeof text === 'string') return text;
  const back = resolve(background);
  if (typeof back === 'string') return back;

  const surface = readColor('var(--color-bg-surface-2)', tokens)?.rgb ?? WHITE;
  const behind = over(back, surface);
  const [dark = 0, light = 0] = [luminance(over(text, behind)), luminance(behind)].sort(
    (a, b) => a - b,
  );
  const ratio = (light + 0.05) / (dark + 0.05);
  return `${ratio.toFixed(2)}:1 (${theme}) ${ratio >= AA_TEXT ? 'passes' : 'fails'} AA for text (${AA_TEXT})`;
}
