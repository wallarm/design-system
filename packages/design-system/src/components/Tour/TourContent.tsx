import { type FC, type KeyboardEvent, type ReactNode, useCallback, useEffect, useRef } from 'react';

import { Tour as ArkUiTour, useTourContext } from '@ark-ui/react';

import { useTestId } from '../../utils/testId';
import { tourContentVariants } from './classes';

const UNAVAILABLE_DURING_EFFECT = 'ArrowRight';

interface TourContentProps {
  children: ReactNode;
}

export const TourContent: FC<TourContentProps> = ({ children }) => {
  const { step } = useTourContext();
  const testId = useTestId('content');

  const contentRef = useRef<HTMLDivElement>(null);
  const type = step?.type === 'dialog' ? 'dialog' : 'tooltip';
  const hasEffect = !!step?.effect;
  const stepId = step?.id;

  useEffect(() => {
    if (hasEffect) return;

    const el = contentRef.current;
    if (!el) return;
    const actions = el.querySelectorAll<HTMLElement>('[data-part="action-trigger"]');
    const target = actions[actions.length - 1];

    /**
     * @experimental "focusVisible" is experimental option to force focus behavior
     */
    // @ts-ignore
    target?.focus({ focusVisible: true });
  }, [hasEffect, stepId]);

  const handleKeyDownCapture = useCallback(
    (e: KeyboardEvent) => {
      if (hasEffect && e.key === UNAVAILABLE_DURING_EFFECT) {
        e.preventDefault();
      }
    },
    [hasEffect],
  );

  return (
    <ArkUiTour.Content
      data-testid={testId}
      ref={contentRef}
      onKeyDownCapture={handleKeyDownCapture}
      className={tourContentVariants({ type })}
    >
      {children}
    </ArkUiTour.Content>
  );
};

TourContent.displayName = 'TourContent';
