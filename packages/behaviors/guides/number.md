# Number

Showing and reading numbers in someone's language, through `Intl.NumberFormat`. Formatters, and the digits and separators they're made of, are learned once per locale and options, since building one is slow.

## Format

`formatNumber(value, locale, options)` shows a value as people read it in the locale — `"$1,234.50"`, `"45 %"`, `"1.234,5"` — and returns an empty string for `NaN` or `Infinity`. `numberFormatter(locale, options)` returns the cached `Intl.NumberFormat` itself, for `formatToParts` and the like.

```ts title="price.ts"
import { formatNumber, numberFormatter } from '@wallarm-org/behaviors';

const currency = { style: 'currency', currency: 'EUR' } as const;

export const price = (value: number, locale: string) => formatNumber(value, locale, currency);

/** The currency sign alone, like "€", for a field's prefix. */
export const currencySign = (locale: string) =>
  numberFormatter(locale, currency)
    .formatToParts(0)
    .find(part => part.type === 'currency')?.value ?? '';
```

## Parse

`parseNumber(text, locale, options)` reads a number typed in a locale's format: its digits (Arabic-Indic and other numbering systems too), group and decimal separators, minus signs, and currency, percent and unit text. A percent format divides by 100. It returns `NaN` when the text isn't a number in this locale and format — never a guess from another one.

While someone types, the text is often not a number yet: `-`, `1.`, `$1,0`. `isPartialNumber(text, locale, options, allowNegative)` says whether it can still become one, so a field refuses a keystroke only when it can't:

```ts title="amountField.ts"
import { formatNumber, isPartialNumber, parseNumber } from '@wallarm-org/behaviors';

const options = { maximumFractionDigits: 2 };

/** Whether to accept the text a keystroke would leave in the field. */
export const accepts = (next: string, locale: string) =>
  next === '' || isPartialNumber(next, locale, options, false);

/** On blur: the value the text means, and the text to show for it. */
export function commit(text: string, locale: string): { value: number | null; text: string } {
  const value = parseNumber(text, locale, options);
  if (Number.isNaN(value)) return { value: null, text: '' };
  return { value, text: formatNumber(value, locale, options) };
}
```

Where UI SDK and Zag (`@internationalized/number`) read the same text differently, this follows Zag: a percent is rounded to the decimals its format shows plus two; a minus after the digits is not a number (no ICU locale writes one there); and while typing, a plus sign, and a decimal separator in a format with no decimals, are refused.

## The Number Input

You rarely need the helpers above directly: the `numberInput` primitive (APG spinbutton) does all of it — it formats on blur, reads what was typed through `parseNumber`, refuses keystrokes `isPartialNumber` rejects, steps with the arrows, Page Up/Down, Home/End and its two step buttons (`holdToRepeat` while held), and clamps to `min`/`max` on blur. It reports `onValueChange` while typing and `onValueCommit` once a value lands, with reasons; `numberOf(text, options)` and `isNumberInputInvalid` read its value outside the component.

```tsx title="Quantity.tsx"
import {
  NumberInputControl,
  NumberInputDecrementTrigger,
  NumberInputIncrementTrigger,
  NumberInputInput,
  NumberInputRoot,
} from '@wallarm-org/behaviors/react';

export function Quantity() {
  return (
    <NumberInputRoot defaultValue={1} min={1} max={99} locale='de-DE'>
      <NumberInputControl>
        <NumberInputDecrementTrigger aria-label='Fewer'>−</NumberInputDecrementTrigger>
        <NumberInputInput aria-label='Quantity' />
        <NumberInputIncrementTrigger aria-label='More'>+</NumberInputIncrementTrigger>
      </NumberInputControl>
    </NumberInputRoot>
  );
}
```

The locale comes from the `locale` option, else the page's `lang` (see [Text](text.md#the-pages-language)), so a German page shows `1.234,5` without a prop.
