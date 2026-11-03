import type { FC } from 'react';

import { Tour as ArkUiTour, useTourContext } from '@ark-ui/react';

import { cn } from '../../utils/cn';
import { useTestId } from '../../utils/testId';
import { tourSpotlightVariants } from './classes';

export const TourSpotlight: FC = () => {
  const { step } = useTourContext();
  const testId = useTestId('spotlight');

  const shape = (step?.meta?.shape as 'rect' | 'circle') ?? 'rect';

  return (
    <ArkUiTour.Spotlight data-testid={testId} className={cn(tourSpotlightVariants({ shape }))} />
  );
};

TourSpotlight.displayName = 'TourSpotlight';
