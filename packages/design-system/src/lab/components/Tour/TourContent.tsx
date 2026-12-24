import { type KeyboardEvent, type ReactElement, useEffect, useRef } from 'react';

import {
  TourContent as ContentPart,
  TourDescription,
  TourPositioner,
  TourTitle,
} from '@wallarm-org/behaviors/react';

import { Heading } from '../../../components/Heading';
import { Text } from '../../../components/Text';
import { TestIdProvider, useTestId } from '../../../utils/testId';
import {
  OverflowTooltip,
  OverflowTooltipContent,
  OverflowTooltipTrigger,
} from '../OverflowTooltip';
import { tourBodyVariants, tourContentVariants, tourPositionerVariants } from './classes';
import { lookType, useTourStep } from './lib/useTourStep';
import { TourClose } from './TourClose';
import { TourFooter } from './TourFooter';
import { TourMedia } from './TourMedia';
import type { TourStep } from './types';

// DS: an effect step advances on its own, so ArrowRight does nothing there.
const UNAVAILABLE_DURING_EFFECT = 'ArrowRight';

export interface TourContentProps {
  steps: readonly TourStep[];
  customClose?: ReactElement;
}

/** DS `TourPositioner` + `TourContent` and what they hold, on the kernel parts. Not exported. */
export const TourContent = ({ steps, customClose }: TourContentProps) => {
  const step = useTourStep();
  const type = lookType(step);
  const hasEffect = !!step?.effect;
  const stepId = step?.id;
  const ref = useRef<HTMLDivElement>(null);
  const positionerTestId = useTestId('positioner');
  const contentTestId = useTestId('content');
  const bodyTestId = useTestId('body');
  const titleTestId = useTestId('title');
  const descriptionTestId = useTestId('description');

  // DS: per step, the last action (the primary) gets focus, visibly; a browser without the
  // `focusVisible` option still focuses it. Without scrolling: a tooltip step is positioned a frame
  // later, so the focus would scroll the page to its unplaced top (the target scroll is the tour's).
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs per step, as DS
  useEffect(() => {
    if (hasEffect) return;
    const actions = ref.current?.querySelectorAll<HTMLElement>('[data-slot=tour-action]');
    const options: FocusOptions & { focusVisible: boolean } = {
      focusVisible: true,
      preventScroll: true,
    };
    actions?.[actions.length - 1]?.focus(options);
  }, [hasEffect, stepId]);

  function handleKeyDownCapture(event: KeyboardEvent) {
    if (hasEffect && event.key === UNAVAILABLE_DURING_EFFECT) event.preventDefault();
  }

  const shown = steps.filter(item => item.type !== 'wait');
  const position = shown.findIndex(item => item.id === stepId);

  return (
    <TourPositioner data-testid={positionerTestId} className={tourPositionerVariants({ type })}>
      <ContentPart
        ref={ref}
        data-testid={contentTestId}
        onKeyDownCapture={handleKeyDownCapture}
        className={tourContentVariants({ type })}
      >
        {step?.media && <TourMedia media={step.media} type={type} />}
        <div data-slot='tour-body' data-testid={bodyTestId} className={tourBodyVariants({ type })}>
          {/* No cascade into the lab OverflowTooltips: their content would take `--content`. */}
          <TestIdProvider value={undefined}>
            {step?.title && (
              <OverflowTooltip>
                <OverflowTooltipTrigger>
                  <TourTitle asChild>
                    <Heading size='lg' weight='medium' lineClamp={2} data-testid={titleTestId}>
                      {step.title}
                    </Heading>
                  </TourTitle>
                </OverflowTooltipTrigger>
                <OverflowTooltipContent>{step.title}</OverflowTooltipContent>
              </OverflowTooltip>
            )}
            {step?.description && (
              <OverflowTooltip>
                <OverflowTooltipTrigger>
                  <TourDescription asChild>
                    <Text size='sm' lineClamp={4} data-testid={descriptionTestId}>
                      {step.description}
                    </Text>
                  </TourDescription>
                </OverflowTooltipTrigger>
                <OverflowTooltipContent>{step.description}</OverflowTooltipContent>
              </OverflowTooltip>
            )}
          </TestIdProvider>
        </div>
        {step && <TourFooter step={step} type={type} position={position} total={shown.length} />}
        {customClose ?? <TourClose />}
      </ContentPart>
    </TourPositioner>
  );
};

TourContent.displayName = 'TourContent';
