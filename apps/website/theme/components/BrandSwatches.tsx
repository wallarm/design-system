import { useState } from 'react';

import { cn } from '@wallarm-org/design-system/utils/cn';

interface Swatch {
  step: string;
  hex: string;
  /** Text on the swatch: dark ink on light steps, white on dark ones. */
  ink: 'dark' | 'light';
  note?: string;
}

// Values mirror packages/design-system/src/theme/colors/primary.css (w-orange).
const ORANGE: Swatch[] = [
  { step: '50', hex: '#FFF5ED', ink: 'dark', note: 'Branded frame' },
  { step: '100', hex: '#FFE1D0', ink: 'dark', note: 'Soft fill' },
  { step: '200', hex: '#FFC8AC', ink: 'dark' },
  { step: '300', hex: '#FFA985', ink: 'dark', note: 'Brand text on dark' },
  { step: '400', hex: '#FF8A52', ink: 'dark', note: 'Brand fill on dark' },
  { step: '500', hex: '#FF6633', ink: 'dark' },
  { step: '600', hex: '#FF441C', ink: 'light', note: 'Wallarm orange' },
  { step: '700', hex: '#E12F0C', ink: 'light' },
  { step: '800', hex: '#B82005', ink: 'light' },
  { step: '900', hex: '#911908', ink: 'light' },
  { step: '950', hex: '#560E06', ink: 'light' },
];

const CORE: Swatch[] = [
  { step: 'Wallarm orange', hex: '#FF441C', ink: 'light', note: 'w-orange-600' },
  { step: 'Ink', hex: '#020618', ink: 'light', note: 'slate-950' },
  { step: 'Paper', hex: '#F8FAFC', ink: 'dark', note: 'slate-50' },
  { step: 'White', hex: '#FFFFFF', ink: 'dark' },
];

const SETS = { core: CORE, orange: ORANGE } as const;

export interface BrandSwatchesProps {
  set?: keyof typeof SETS;
}

/** Color swatches that copy their hex value on click. */
export function BrandSwatches({ set = 'core' }: BrandSwatchesProps) {
  const [copied, setCopied] = useState<string>();

  const copy = (hex: string) => {
    navigator.clipboard?.writeText(hex).then(
      () => {
        setCopied(hex);
        window.setTimeout(
          () => setCopied(current => (current === hex ? undefined : current)),
          1200,
        );
      },
      () => undefined,
    );
  };

  return (
    <div
      data-slot='brand-swatches'
      className={cn(
        'rp-not-doc grid gap-8',
        set === 'core'
          ? 'grid-cols-2 sm:grid-cols-4'
          : 'grid-cols-3 sm:grid-cols-6 lg:grid-cols-11',
      )}
    >
      {SETS[set].map(({ step, hex, ink, note }) => (
        <button
          key={`${step}-${hex}`}
          type='button'
          onClick={() => copy(hex)}
          aria-label={`Copy ${hex}, ${step}`}
          style={{ backgroundColor: hex }}
          className={cn(
            'flex cursor-pointer flex-col justify-between rounded-12 border border-border-primary-light p-12 text-left font-mono text-xs outline-none',
            'focus-visible:ring-3 focus-visible:ring-focus-primary',
            set === 'core' ? 'h-[128px]' : 'h-[96px]',
            ink === 'light' ? 'text-white' : 'text-text-primary-fixed',
          )}
        >
          <span className='font-sans-display text-sm font-medium'>{step}</span>
          <span className='flex flex-col'>
            <span>{copied === hex ? 'Copied' : hex}</span>
            {note ? <span className='opacity-70'>{note}</span> : null}
          </span>
        </button>
      ))}
    </div>
  );
}

export default BrandSwatches;
