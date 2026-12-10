import { useTestId } from '../../../utils/testId';
import { tourMediaVariants } from './classes';
import type { TourStep } from './types';

const VIDEO_RE = /\.(mp4|webm|ogg)$/i;

export interface TourMediaProps {
  media: NonNullable<TourStep['media']>;
  type: 'dialog' | 'tooltip';
}

/** DS `TourMedia` on `step.media` (was `meta.mediaSrc` / `meta.mediaAlt`, T6). Not exported. */
export const TourMedia = ({ media, type }: TourMediaProps) => {
  const testId = useTestId('media');
  return (
    <div data-testid={testId} className={tourMediaVariants({ type })}>
      {VIDEO_RE.test(media.src) ? (
        <video
          src={media.src}
          autoPlay
          loop
          muted
          playsInline
          className='block w-full h-auto rounded-12'
        />
      ) : (
        <img src={media.src} alt={media.alt ?? ''} className='block w-full h-auto' />
      )}
    </div>
  );
};

TourMedia.displayName = 'TourMedia';
