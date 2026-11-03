import { useState } from 'react';

import { Logo, type LogoProps } from '@wallarm-org/design-system/Logo';
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@wallarm-org/design-system/SegmentedControl';
import { cn } from '@wallarm-org/design-system/utils/cn';

type Surface = 'light' | 'dark' | 'brand';

const SURFACES: { value: Surface; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'brand', label: 'Brand' },
];

const TYPES: { type: NonNullable<LogoProps['type']>; label: string; use: string }[] = [
  { type: 'full', label: 'Full', use: 'Default. Headers, footers, documents.' },
  { type: 'icon', label: 'Icon', use: 'Favicons, avatars, tight spaces.' },
  { type: 'wordmark', label: 'Wordmark', use: 'Next to another mark, co-branding.' },
];

// The mark keeps its orange on light and dark; on the brand fill everything goes white.
const LOGO_COLOR: Record<Surface, NonNullable<LogoProps['color']>> = {
  light: 'default',
  dark: 'white',
  brand: 'full-white',
};

const SURFACE_CLASS: Record<Surface, string> = {
  light: 'bg-white',
  dark: 'bg-slate-950',
  brand: 'bg-w-orange-600',
};

/** The three logo types on a switchable surface: one control instead of a grid of nine images. */
export function BrandLogos() {
  const [surface, setSurface] = useState<Surface>('light');

  return (
    <div data-slot='brand-logos' className='rp-not-doc flex flex-col gap-12'>
      <SegmentedControl
        value={surface}
        onChange={value => setSurface(value as Surface)}
        aria-label='Background'
      >
        {SURFACES.map(({ value, label }) => (
          <SegmentedControlItem key={value} value={value}>
            {label}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
      <div className='grid grid-cols-1 gap-12 sm:grid-cols-3'>
        {TYPES.map(({ type, label, use }) => (
          <figure key={type} className='m-0 flex flex-col gap-8'>
            <div
              className={cn(
                'flex h-[160px] items-center justify-center rounded-12 border border-border-primary-light',
                SURFACE_CLASS[surface],
              )}
            >
              <Logo type={type} color={LOGO_COLOR[surface]} size='2xl' aria-label='Wallarm' />
            </div>
            <figcaption className='flex flex-col text-sm'>
              <span className='font-medium text-text-primary'>{label}</span>
              <span className='text-text-secondary'>{use}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}

export default BrandLogos;
