import { ShieldAlert } from '@wallarm-org/design-system/icons/ShieldAlert';
import { cn } from '@wallarm-org/design-system/utils/cn';

import { FoundationPairs, type Pair } from './FoundationPairs';

const CARD = 'flex w-[200px] flex-col gap-4 rounded-12 border p-12';

const PAIRS: Pair[] = [
  {
    title: 'Paint with semantic tokens',
    do: {
      dark: true,
      caption: 'A semantic token follows the theme: the card turns dark with the page.',
      example: (
        <div className={cn(CARD, 'border-border-primary-light bg-bg-surface-1')}>
          <span className='text-sm font-medium text-text-primary'>Production</span>
          <span className='text-xs text-text-secondary'>api.example.com</span>
        </div>
      ),
    },
    dont: {
      dark: true,
      caption: 'A raw palette class ignores the theme: a white card on a dark page.',
      // oxlint-disable better-tailwindcss/no-restricted-classes -- the "don't" example shows raw palette classes on purpose.
      example: (
        <div className={cn(CARD, 'border-slate-200 bg-white')}>
          <span className='text-sm font-medium text-slate-900'>Production</span>
          <span className='text-xs text-slate-500'>api.example.com</span>
        </div>
      ),
      // oxlint-enable better-tailwindcss/no-restricted-classes
    },
  },
  {
    title: 'Give a floating surface an edge',
    do: {
      caption: 'A border and a shadow lift the menu: the surfaces are the same white.',
      example: (
        <div className='rounded-12 border border-border-primary-light bg-bg-surface-1 p-16'>
          <div className='w-[160px] rounded-8 border border-border-primary-light bg-bg-surface-2 p-8 shadow-lg'>
            <span className='block rounded-4 bg-states-primary-hover px-8 py-4 text-xs text-text-primary'>
              Edit rule
            </span>
            <span className='block px-8 py-4 text-xs text-text-primary'>Duplicate</span>
          </div>
        </div>
      ),
    },
    dont: {
      caption: 'Without an edge the menu melts into the card under it.',
      example: (
        <div className='rounded-12 border border-border-primary-light bg-bg-surface-1 p-16'>
          <div className='w-[160px] rounded-8 bg-bg-surface-2 p-8'>
            <span className='block rounded-4 bg-states-primary-hover px-8 py-4 text-xs text-text-primary'>
              Edit rule
            </span>
            <span className='block px-8 py-4 text-xs text-text-primary'>Duplicate</span>
          </div>
        </div>
      ),
    },
  },
  {
    title: 'Pair a status color with a word',
    do: {
      caption: 'An icon and a word say what the color means.',
      example: (
        <span className='flex items-center gap-8 rounded-8 border border-border-danger bg-bg-light-danger px-12 py-8 text-sm text-text-danger'>
          <ShieldAlert size='sm' className='text-icon-danger' />3 attacks blocked
        </span>
      ),
    },
    dont: {
      caption: 'Color alone is lost on a reader who cannot tell red from green.',
      example: (
        <span className='flex items-center gap-8 rounded-8 border border-border-primary-light bg-bg-surface-1 px-12 py-8 text-sm text-text-primary'>
          <span className='size-8 rounded-full bg-bg-fill-danger' />3
        </span>
      ),
    },
  },
];

/**
 * The color rules that are easier to see than to read, as Do / Don't pairs: the same look as
 * the pairs of a component page (DoDont), with the examples drawn here.
 */
export function ColorPairs() {
  return <FoundationPairs slot='color-pairs' pairs={PAIRS} />;
}

ColorPairs.displayName = 'ColorPairs';

// Rspress injects markdown.globalComponents as default imports.
export default ColorPairs;
