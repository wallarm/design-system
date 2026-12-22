import type { FC, ReactNode } from 'react';

import { useTourContext } from '@ark-ui/react';

import { useTestId } from '../../utils/testId';
import { tourBodyVariants } from './classes';

interface TourBodyProps {
  children: ReactNode;
}

export const TourBody: FC<TourBodyProps> = ({ children }) => {
  const { step } = useTourContext();
  const testId = useTestId('body');

  const type = step?.type === 'dialog' ? 'dialog' : 'tooltip';

  return (
    <div data-testid={testId} className={tourBodyVariants({ type })}>
      {children}
    </div>
  );
};

TourBody.displayName = 'TourBody';
