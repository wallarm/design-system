// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// Showing and reading numbers in someone's language through `Intl.NumberFormat`, with formatters
// and the symbols they're made of learned once per locale and options. Where UI SDK and Zag
// (`@internationalized/number`) read the same text differently, this follows Zag: a percent is
// rounded to the decimals its format shows plus two; a minus after the digits is not a number
// (no ICU locale writes one there); and while typing, a plus sign and a decimal separator in a
// format with no decimals are refused.
const formatters = new Map<string, Intl.NumberFormat>();

/** The `Intl.NumberFormat` for a locale and options, built once and reused, since formatters are slow to build. */
export function numberFormatter(locale: string, options: Intl.NumberFormatOptions = {}) {
  const key = `${locale}|${JSON.stringify(options)}`;
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, options);
    formatters.set(key, formatter);
  }
  return formatter;
}

/** A value as people read it in the locale, like "$1,234.50" or "45%". Empty for a non-finite value. */
export function formatNumber(value: number, locale: string, options?: Intl.NumberFormatOptions) {
  return Number.isFinite(value) ? numberFormatter(locale, options).format(value) : '';
}

const minusSigns = /[−‒–﹣－]/g;
const plusSigns = /[﹢＋]/g;
// Bidirectional marks and other invisible format characters some locales add.
const formatCharacters = /[؜‎‏‪-‮⁦-⁩]/g;
const spaces = /[\s  ]/g;
const apostrophes = /['’]/g;

interface Symbols {
  group: string;
  decimal: string;
  // Currency, percent and unit text, and literals, which carry no number.
  strip: string[];
  // The locale's own digits, mapped to 0-9.
  digits: Map<string, string>;
  // Percents format 0.5 as 50%, so they're read divided by 100 and rounded by this format.
  percent: Intl.NumberFormat | null;
  // Whether the format shows any decimals.
  noDecimals: boolean;
}

const symbolCache = new Map<string, Symbols>();

// What a locale's formatted numbers are made of, learned from Intl itself.
function symbolsOf(locale: string, options: Intl.NumberFormatOptions) {
  const key = `${locale}|${JSON.stringify(options)}`;
  const cached = symbolCache.get(key);
  if (cached) return cached;
  const formatter = numberFormatter(locale, options);
  const parts = [
    ...formatter.formatToParts(-12345.6),
    ...formatter.formatToParts(12345.6),
    // Long currency names differ between one and many.
    ...formatter.formatToParts(1),
  ];
  const find = (type: string) => parts.find(part => part.type === type)?.value;
  // Formats that show no decimals or no grouping, like percents, yen or `useGrouping: false`,
  // still read the locale's own separators.
  const resolved = formatter.resolvedOptions();
  const { numberingSystem, minimumFractionDigits = 0, maximumFractionDigits = 0 } = resolved;
  const separators = numberFormatter(locale, {
    numberingSystem,
    minimumFractionDigits: 1,
  }).formatToParts(12345.6);
  const separator = (type: 'group' | 'decimal') =>
    find(type) ?? separators.find(part => part.type === type)?.value;
  const strip = parts
    .filter(part => ['currency', 'percentSign', 'unit', 'literal', 'plusSign'].includes(part.type))
    .map(part => part.value.trim())
    .filter(Boolean);
  const digitFormatter = numberFormatter(locale, { useGrouping: false, numberingSystem });
  const digits = new Map<string, string>();
  for (let digit = 0; digit < 10; digit++) {
    digits.set(digitFormatter.format(digit), String(digit));
  }
  const symbols: Symbols = {
    group: separator('group') ?? ',',
    decimal: separator('decimal') ?? '.',
    // Longest first, so "US$" goes before "$".
    strip: [...new Set(strip)].sort((a, b) => b.length - a.length),
    digits,
    // Zag rounds a percent by formatting it as a decimal with two more fraction digits.
    percent:
      options.style === 'percent'
        ? new Intl.NumberFormat('en-US', {
            ...resolved,
            style: 'decimal',
            numberingSystem: 'latn',
            useGrouping: false,
            minimumFractionDigits: Math.min(minimumFractionDigits + 2, 20),
            maximumFractionDigits: Math.min(maximumFractionDigits + 2, 20),
          })
        : null,
    noDecimals: maximumFractionDigits === 0,
  };
  symbolCache.set(key, symbols);
  return symbols;
}

// Accounting formats wrap negatives in parentheses, like ($1,234.56).
const parenthesized = /^\s*\(.*\)\s*$/;

// Text reduced to ASCII digits, one "-", and "." as the decimal separator.
function normalize(text: string, symbols: Symbols) {
  let result = text.replace(formatCharacters, '').replace(minusSigns, '-').replace(plusSigns, '+');
  const negative = parenthesized.test(result);
  result = Array.from(result, char => symbols.digits.get(char) ?? char).join('');
  for (const symbol of symbols.strip) {
    result = result.split(symbol).join('');
  }
  const groupIsSpace = symbols.group.trim() === '';
  result = groupIsSpace
    ? result.replace(spaces, '')
    : result.split(symbols.group).join('').replace(spaces, '');
  // Swiss numbers group with an apostrophe, typed either straight or curly.
  if (symbols.group === "'" || symbols.group === '’') {
    result = result.replace(apostrophes, '');
  }
  if (symbols.decimal !== '.') {
    // "." can only be a decimal point when the locale doesn't use it to group.
    if (symbols.group === '.') {
      result = result.split('.').join('');
    }
    result = result.split(symbols.decimal).join('.');
  }
  return negative ? `-${result.replace(/[()]/g, '')}` : result;
}

const complete = /^-?(\d+\.?\d*|\.\d+)$/;
const partial = /^-?\d*\.?\d*$/;

/**
 * Reads a number typed in a locale's format: its digits, group and decimal separators, minus
 * signs, and currency, percent and unit text. Percent formats divide by 100.
 * NaN when the text is not a number in this locale and format.
 */
export function parseNumber(text: string, locale: string, options?: Intl.NumberFormatOptions) {
  const symbols = symbolsOf(locale, options ?? {});
  const normalized = normalize(text, symbols).replace(/^\+/, '');
  if (!complete.test(normalized)) return Number.NaN;
  if (!symbols.percent) return Number(normalized);
  // Divided by 100 on the digits, as Zag does, since a float division adds binary error.
  const [, sign, whole = '', fraction = ''] = /^(-?)(\d*)\.?(\d*)$/.exec(normalized) ?? [];
  const padded = whole.padStart(3, '0');
  const value = Number(`${sign}${padded.slice(0, -2)}.${padded.slice(-2)}${fraction}`);
  return Number(symbols.percent.format(value));
}

/** Text that can still become a number while typing (`-`, `1.`, `$1,0`). */
export function isPartialNumber(
  text: string,
  locale: string,
  options?: Intl.NumberFormatOptions,
  allowNegative = true,
) {
  const symbols = symbolsOf(locale, options ?? {});
  const normalized = normalize(text, symbols);
  if (!partial.test(normalized)) return false;
  if (symbols.noDecimals && normalized.includes('.')) return false;
  return allowNegative || !normalized.startsWith('-');
}
