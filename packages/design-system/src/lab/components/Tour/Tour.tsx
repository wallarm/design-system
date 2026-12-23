import { Children, type FC, isValidElement, type ReactElement, type ReactNode } from 'react';
import type { TourOpenChange } from '@wallarm-org/behaviors';
import { Portal, TourBackdrop, TourRoot, TourSpotlight } from '@wallarm-org/behaviors/react';
import { Overlay } from '../../../components/Overlay';
import { type TestableProps, TestIdProvider, useTestId } from '../../../utils/testId';
import { usePortalContainer } from '../Popover/usePortalContainer';
import { tourSpotlightVariants } from './classes';
import { useTourStep } from './lib/useTourStep';
import { TourClose } from './TourClose';
import { TourContent } from './TourContent';
import type { TourOpenChangeDetails, TourStep, TourStepChangeDetails } from './types';

export interface TourProps extends TestableProps {
  steps: TourStep[];
  /** The tour runs while open; opening starts at `step`, `defaultStep` or the first step. */
  open?: boolean;
  defaultOpen?: boolean;
  /** `details.status` says why it closed; `details.cancel()` keeps it as it is. */
  onOpenChange?: (open: boolean, details: TourOpenChangeDetails) => void;
  step?: string | null;
  defaultStep?: string;
  onStepChange?: (step: string | null, details: TourStepChangeDetails) => void;
  /** Default true: a press outside the step and its spotlight closes the tour. */
  closeOnInteractOutside?: boolean;
  /** A `<TourClose>` here replaces the default X; other children are ignored. */
  children?: ReactNode;
}

const isLabDetails = (details: TourOpenChange): details is TourOpenChangeDetails =>
  details.status !== 'started';

const findCustomClose = (children: ReactNode): ReactElement | undefined =>
  Children.toArray(children).find(
    (child): child is ReactElement => isValidElement(child) && child.type === TourClose,
  );

// DS `TourInner`: backdrop, spotlight, positioner and content, in a portal.
const TourView = ({ steps, customClose }: { steps: TourStep[]; customClose?: ReactElement }) => {
  const step = useTourStep();
  const overlayTestId = useTestId('overlay');
  const spotlightTestId = useTestId('spotlight');
  // DS `TourInner` portals to the `PortalContainerContext` element too, like the other twins.
  const container = usePortalContainer();
  if (container === undefined) return null;

  return (
    <Portal container={container}>
      {!!step && step.backdrop !== false && (
        <TourBackdrop asChild data-testid={overlayTestId}>
          <Overlay />
        </TourBackdrop>
      )}
      <TourSpotlight
        data-testid={spotlightTestId}
        className={tourSpotlightVariants({ shape: step?.spotlight ?? 'rect' })}
      />
      <TourContent steps={steps} customClose={customClose} />
    </Portal>
  );
};

/**
 * A guided tour on the behaviors `tour` primitive, styled as `components/Tour`. Renders no element
 * of its own: each step is portaled to the body.
 */
export const Tour: FC<TourProps> = ({
  steps,
  open,
  defaultOpen,
  onOpenChange,
  step,
  defaultStep,
  onStepChange,
  closeOnInteractOutside = true,
  children,
  'data-testid': testId,
}) => (
  <TourRoot
    steps={steps}
    open={open}
    defaultOpen={defaultOpen}
    // The kernel's details as they are (a copy would break `cancel()`). Opening never calls back
    // (T3): the kernel's `started` (an agent's open) is dropped.
    onOpenChange={
      onOpenChange &&
      ((next, details) => {
        if (isLabDetails(details)) onOpenChange(next, details);
      })
    }
    step={step}
    defaultStep={defaultStep}
    onStepChange={onStepChange}
    closeOnInteractOutside={closeOnInteractOutside}
  >
    <TestIdProvider value={testId}>
      <TourView steps={steps} customClose={findCustomClose(children)} />
    </TestIdProvider>
  </TourRoot>
);

Tour.displayName = 'Tour';
