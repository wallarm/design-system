import { type FC, type ReactNode, useEffect, useState } from 'react';

import { useTourContext } from '@ark-ui/react';

import { cn } from '../../utils/cn';
import { prefersReducedMotion } from '../../utils/prefersReducedMotion';
import { useTestId } from '../../utils/testId';
import { tourMediaVariants } from './classes';

export interface TourMediaProps {
  children?: ReactNode;
  className?: string;
}

const VIDEO_RE = /\.(mp4|webm|ogg)$/i;

export const TourMedia: FC<TourMediaProps> = ({ children, className }) => {
  const { step } = useTourContext();
  const testId = useTestId('media');
  const [autoPlay, setAutoPlay] = useState(false);
  useEffect(() => {
    // Read the browser preference after hydration before enabling media playback.
    // oxlint-disable-next-line react/set-state-in-effect -- Autoplay is gated by the browser motion preference after hydration.
    setAutoPlay(!prefersReducedMotion());
  }, []);
  const type = step?.type === 'dialog' ? 'dialog' : 'tooltip';
  const src = step?.meta?.mediaSrc as string | undefined;
  const alt = (step?.meta?.mediaAlt as string) ?? '';

  if (!src && !children) return null;

  const isVideo = src && VIDEO_RE.test(src);

  return (
    <div data-testid={testId} className={cn(tourMediaVariants({ type }), className)}>
      {src ? (
        isVideo ? (
          <video
            src={src}
            autoPlay={autoPlay}
            loop
            muted
            playsInline
            className='block h-auto w-full rounded-12'
          />
        ) : (
          <img src={src} alt={alt} className='block h-auto w-full' />
        )
      ) : (
        children
      )}
    </div>
  );
};

TourMedia.displayName = 'TourMedia';
