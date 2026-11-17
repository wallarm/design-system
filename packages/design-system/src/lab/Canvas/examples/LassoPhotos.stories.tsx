// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { cn } from '../../../utils/cn';
import { lassoClass, lassoItemClass, lassoSurfaceClass } from './classes';
import { Photos, PhotosLasso, PhotosPhoto } from './lassoPhotos.primitive';

const meta = {
  title: 'Behaviors Lab/Canvas/LassoPhotos',
  component: Photos,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'UI SDK’s `lasso-photos` example on the behaviors kernel (`createLasso` with `selectable` and `message`, behavior as UI SDK 220c1a0). Drag across the grid to select the photos the rectangle touches; City and Lake are locked, so the rectangle never selects them. Shift adds, Escape lets go, and a press under 3 px selects nothing. Screen readers hear “4 photos selected”. The photos are tinted placeholder tiles, as in UI SDK (no images). The “Locked” badge is compared without its rect, since its width follows the font.',
      },
    },
  },
} satisfies Meta<typeof Photos>;

export default meta;

const names = ['Beach', 'Forest', 'City', 'Desert', 'Lake', 'Snow'];
const locked = ['City', 'Lake'];

export const LassoPhotos: StoryFn<typeof meta> = () => (
  <Photos
    locked={locked}
    aria-label='Photos'
    className={cn(lassoSurfaceClass, 'grid grid-cols-3 gap-12 p-12')}
    data-testid='photos'
  >
    {names.map(name => (
      <PhotosPhoto
        key={name}
        value={name}
        className={cn(
          lassoItemClass,
          'flex h-64 flex-col items-start justify-end gap-2 bg-bg-surface-3 p-6 text-sm text-text-primary',
        )}
      >
        {name}
        {locked.includes(name) && (
          <span
            data-slot='badge'
            className='rounded-4 bg-bg-surface-1 px-4 text-xs text-text-secondary'
          >
            Locked
          </span>
        )}
      </PhotosPhoto>
    ))}
    <PhotosLasso className={lassoClass} />
  </Photos>
);
