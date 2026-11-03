import type { FC, ReactNode } from 'react';

import { Tour as ArkUiTour, useTourContext } from '@ark-ui/react';

import { useTestId } from '../../utils/testId';
import { tourPositionerVariants } from './classes';

export { tourPositionerVariants };

interface TourPositionerProps {
  children: ReactNode;
}

export const TourPositioner: FC<TourPositionerProps> = ({ children }) => {
  const { step } = useTourContext();
  const testId = useTestId('positioner');

  const type = step?.type === 'dialog' ? 'dialog' : 'tooltip';

  return (
    <ArkUiTour.Positioner data-testid={testId} className={tourPositionerVariants({ type })}>
      {children}
    </ArkUiTour.Positioner>
  );
};

TourPositioner.displayName = 'TourPositioner';
