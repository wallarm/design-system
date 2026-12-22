import { Button } from '@wallarm-org/design-system/Button';

import { FoundationPairs, type Pair } from './FoundationPairs';

const TRACK = 'flex gap-4 border border-border-primary-light bg-bg-light-primary p-4';
const ITEM = 'bg-bg-surface-1 px-16 py-8 text-sm text-text-primary shadow-xs';
const REST = 'px-16 py-8 text-sm text-text-secondary';
const MENU_LINE = 'block rounded-6 px-8 py-4 text-sm text-text-primary';

const menu = (
  <>
    <span className={`${MENU_LINE} bg-states-primary-hover`}>Edit rule</span>
    <span className={MENU_LINE}>Duplicate</span>
  </>
);

const PAIRS: Pair[] = [
  {
    title: 'Step the radius down inside',
    do: {
      caption: 'rounded-12 outside, 4px of padding, rounded-8 inside: the corners run in parallel.',
      example: (
        <div className={`${TRACK} rounded-12`}>
          <span className={`${ITEM} rounded-8`}>Day</span>
          <span className={REST}>Week</span>
        </div>
      ),
    },
    dont: {
      caption: 'The same radius inside and out: the gap swells at every corner.',
      example: (
        <div className={`${TRACK} rounded-12`}>
          <span className={`${ITEM} rounded-12`}>Day</span>
          <span className={REST}>Week</span>
        </div>
      ),
    },
  },
  {
    title: 'Copy the corner of the neighbor',
    do: {
      caption: 'Your own element next to a Button takes its rounded-8.',
      example: (
        <div className='flex items-center gap-8'>
          <span className='flex h-32 items-center rounded-8 border border-border-primary bg-bg-surface-1 px-12 text-sm text-text-primary'>
            Last 24 hours
          </span>
          <Button variant='outline' color='neutral' size='medium'>
            Export
          </Button>
        </div>
      ),
    },
    dont: {
      caption: 'A pill beside a Button reads as a part of another product.',
      example: (
        <div className='flex items-center gap-8'>
          <span className='flex h-32 items-center rounded-full border border-border-primary bg-bg-surface-1 px-12 text-sm text-text-primary'>
            Last 24 hours
          </span>
          <Button variant='outline' color='neutral' size='medium'>
            Export
          </Button>
        </div>
      ),
    },
  },
  {
    title: 'Pair a shadow with an edge and a fill',
    do: {
      dark: true,
      caption: 'Shadows do not change in the dark theme: the border and the fill carry the depth.',
      example: (
        <div className='w-[176px] rounded-12 border border-border-primary-light bg-bg-surface-2 p-4 shadow-md'>
          {menu}
        </div>
      ),
    },
    dont: {
      dark: true,
      caption: 'A shadow alone is lost on a dark page: the menu has no outline.',
      example: <div className='w-[176px] rounded-12 bg-bg-page-bg p-4 shadow-md'>{menu}</div>,
    },
  },
];

/** The radius and elevation rules that are easier to see than to read, as Do / Don't pairs. */
export function RadiusPairs() {
  return <FoundationPairs slot='radius-pairs' pairs={PAIRS} />;
}

RadiusPairs.displayName = 'RadiusPairs';

// Rspress injects markdown.globalComponents as default imports.
export default RadiusPairs;
