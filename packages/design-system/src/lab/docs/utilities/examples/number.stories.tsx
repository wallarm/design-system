import { type ChangeEvent, useState } from 'react';

import { formatNumber, isPartialNumber, parseNumber } from '@wallarm-org/behaviors';
import { ToggleGroupItem, ToggleGroupRoot } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import {
  buttonBaseRecipe,
  buttonRecipe,
  cn,
  fieldLabelClasses,
  inputRecipe,
} from '../../../../recipes';

// One typed amount, read and shown in the locale the switch picks. The field refuses a keystroke
// only when isPartialNumber says the text can't become a number any more.

const meta = {
  title: 'Behaviors/Examples/Utilities/Numbers',
  component: ToggleGroupRoot,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof ToggleGroupRoot>;

export default meta;

const locales = ['en-US', 'de-DE'];
const euro = { style: 'currency', currency: 'EUR' } as const;

const column = 'flex w-360 flex-col items-start gap-12';
const row = 'flex items-center gap-4';
const localeButton = cn(
  buttonBaseRecipe({
    size: 'small',
    iconOnly: false,
    fullWidth: false,
    loading: false,
    hasNonTextEnd: false,
  }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
  'data-[state=on]:border-border-brand data-[state=on]:text-text-brand',
);
const field = 'flex w-full flex-col gap-4';
const input = inputRecipe({ error: false, size: 'default' });
const readout = 'grid w-full grid-cols-[auto_1fr] gap-x-16 gap-y-4 font-mono text-xs';
const term = 'text-text-secondary';
const value = 'text-text-primary';

/** The amount reads 1234.5 in de-DE and shows back as 1.234,5 and 1.234,50 €. Press en-US: the same text reads 1.2345, since `,` groups there and `.` is the decimal point. Clear the field and type `-`: it waits as "not a number yet". Type a letter: the field refuses it. */
export const Basic: StoryFn<typeof meta> = () => {
  const [locale, setLocale] = useState('de-DE');
  const [text, setText] = useState('1.234,5');
  const parsed = parseNumber(text, locale);
  const valid = !Number.isNaN(parsed);

  const handleLocaleChange = (next: string | null) => {
    if (next) setLocale(next);
  };
  const handleTextChange = (event: ChangeEvent<HTMLInputElement>) => {
    const next = event.target.value;
    if (next === '' || isPartialNumber(next, locale)) setText(next);
  };

  return (
    <div data-testid='numbers-basic' className={column}>
      <ToggleGroupRoot
        aria-label='Locale'
        value={locale}
        deselectable={false}
        onValueChange={handleLocaleChange}
        className={row}
      >
        {locales.map(item => (
          <ToggleGroupItem key={item} value={item} className={localeButton}>
            {item}
          </ToggleGroupItem>
        ))}
      </ToggleGroupRoot>
      <label className={field}>
        <span className={fieldLabelClasses}>Amount</span>
        <input
          className={input}
          inputMode='decimal'
          value={text}
          onChange={handleTextChange}
          data-testid='numbers-input'
        />
      </label>
      <dl className={readout} data-testid='numbers-readout'>
        <dt className={term}>parseNumber</dt>
        <dd className={value}>{valid ? String(parsed) : 'not a number yet'}</dd>
        <dt className={term}>formatNumber</dt>
        <dd className={value}>{formatNumber(parsed, locale) || '—'}</dd>
        <dt className={term}>formatNumber, EUR</dt>
        <dd className={value}>{formatNumber(parsed, locale, euro) || '—'}</dd>
      </dl>
    </div>
  );
};
