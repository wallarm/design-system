import { type MouseEvent, useSyncExternalStore } from 'react';

import { createColorScheme, createLocalStorage, createPointerKind } from '@wallarm-org/behaviors';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import {
  cn,
  segmentedControlIndicatorClasses,
  segmentedControlItemClasses,
  segmentedControlRecipe,
} from '../../../../recipes';

const meta = {
  title: 'Behaviors/Examples/Utilities/Preferences',
  tags: ['!dev', '!autodocs'],
} satisfies Meta;

export default meta;

// One color scheme for the page, kept in localStorage, and the device's pointer.
const colorScheme = createColorScheme({
  storage: createLocalStorage('behaviors-docs-color-scheme'),
});
const pointerKind = createPointerKind();

const SCHEMES = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
] as const;

const column = 'flex w-400 max-w-full flex-col gap-12';
const segmented = segmentedControlRecipe({ fullWidth: false });
const segment = cn(segmentedControlItemClasses, 'hover:text-text-primary');
const segmentOn = cn(segmentedControlIndicatorClasses, 'text-text-primary');
const facts = 'flex flex-col gap-4 text-sm text-text-primary';
const value = 'font-mono text-text-secondary';

const serverScheme = () => colorScheme.initialState;
const serverPointer = () => pointerKind.initialState;

/** Press Dark, then reload the page: Dark stays chosen, read back from localStorage. With System chosen, Shows follows the operating system's light or dark setting. */
export const ColorScheme: StoryFn = () => {
  const scheme = useSyncExternalStore(colorScheme.subscribe, colorScheme.get, serverScheme);
  const pointer = useSyncExternalStore(pointerKind.subscribe, pointerKind.get, serverPointer);

  const handleSchemeClick = (event: MouseEvent<HTMLButtonElement>) => {
    const picked = SCHEMES.find(option => option.value === event.currentTarget.value);
    if (picked) colorScheme.set(picked.value, { reason: 'item-press', event: event.nativeEvent });
  };

  return (
    <div data-testid='preferences-color-scheme' className={column}>
      <div role='group' aria-label='Color scheme' className={segmented}>
        {SCHEMES.map(option => (
          <button
            key={option.value}
            type='button'
            value={option.value}
            aria-pressed={scheme.value === option.value}
            className={cn(segment, scheme.value === option.value && segmentOn)}
            onClick={handleSchemeClick}
          >
            {option.label}
          </button>
        ))}
      </div>
      <dl className={facts}>
        <div className='flex gap-8'>
          <dt>Shows</dt>
          <dd className={value}>{scheme.resolved}</dd>
        </div>
        <div className='flex gap-8'>
          <dt>The system prefers</dt>
          <dd className={value}>{scheme.system}</dd>
        </div>
        <div className='flex gap-8'>
          <dt>Pointer</dt>
          <dd className={value}>
            {pointer.pointer}, {pointer.hover === 'hover' ? 'hovers' : 'no hover'}
          </dd>
        </div>
      </dl>
    </div>
  );
};
