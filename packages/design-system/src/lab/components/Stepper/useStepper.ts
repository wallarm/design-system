import { clampStep } from '@wallarm-org/behaviors';

import { STEPPER_MAX_STEPS } from '../../../components/Stepper/constants';

const warn = (message: string) =>
  // biome-ignore lint/suspicious/noConsole: dev-only authoring guard (matches the DS Stepper).
  console.warn(`[Stepper] ${message}`);

/**
 * The DS root guards, verbatim: clamps `step` / `defaultStep` to `[0, count - 1]` and warns in
 * development. The kernel never reports a step past the last one.
 */
export const useStepperGuards = ({
  count,
  step,
  defaultStep,
}: {
  count: number;
  step?: number;
  defaultStep?: number;
}) => {
  const clamp = (value?: number) => (value === undefined ? undefined : clampStep(value, count));
  const clampedStep = clamp(step);
  const clampedDefaultStep = clamp(defaultStep);

  if (process.env.NODE_ENV !== 'production') {
    if (count > STEPPER_MAX_STEPS) {
      warn(`${count} steps; the design supports up to ${STEPPER_MAX_STEPS}.`);
    }
    if (count < 1) warn(`count=${count}; a Stepper needs at least one step.`);
    if (step !== undefined && step !== clampedStep) {
      warn(`step=${step} is out of range [0, ${count - 1}]; clamped.`);
    }
    if (defaultStep !== undefined && defaultStep !== clampedDefaultStep) {
      warn(`defaultStep=${defaultStep} is out of range [0, ${count - 1}]; clamped.`);
    }
  }

  return { step: clampedStep, defaultStep: clampedDefaultStep };
};
