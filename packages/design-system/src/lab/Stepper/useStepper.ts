import { useId, useState } from 'react';
import { clampStep, type StepperReason } from '@wallarm-org/behaviors';
import { STEPPER_MAX_STEPS } from '../../components/Stepper/constants';

/** The DS `{ step }`, plus why the step changed (R115). */
export interface StepperStepChangeDetails {
  step: number;
  reason: StepperReason;
}

/** Custom ids for the Stepper elements (the DS `ids`, Zag's `ElementIds`). */
export interface StepperIds {
  root?: string | undefined;
  list?: string | undefined;
  triggerId?: ((index: number) => string) | undefined;
  contentId?: ((index: number) => string) | undefined;
}

export interface StepperGuardProps {
  /** Number of steps, 1–6. Required: each `StepperItem` and `StepperContent` takes its `index`. */
  count: number;
  /** Controlled current step, 0-based. Clamped to `[0, count - 1]`. */
  step?: number;
  /** Uncontrolled initial step. Default `0`. Clamped to `[0, count - 1]`. */
  defaultStep?: number;
  /**
   * Fires when a click changes the step, back or forward: `({ step, reason }) => void`. A click on
   * the current step does not fire it; use the trigger's `onClick` to observe that.
   */
  onStepChange?: (details: StepperStepChangeDetails) => void;
}

const warn = (message: string) =>
  // biome-ignore lint/suspicious/noConsole: dev-only authoring guard (matches the DS Stepper).
  console.warn(`[Stepper] ${message}`);

/**
 * The root guards shared by `Stepper` and `useStepper` (the DS's, verbatim): clamps `step` /
 * `defaultStep`, warns in development, and never reports a step past the last one.
 */
export const useStepperGuards = ({ count, step, defaultStep, onStepChange }: StepperGuardProps) => {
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

  return {
    count,
    step: clampedStep,
    defaultStep: clampedDefaultStep,
    onStepChange: onStepChange
      ? (details: StepperStepChangeDetails) => {
          if (details.step <= count - 1) onStepChange(details);
        }
      : undefined,
  };
};

export interface UseStepperProps extends StepperGuardProps {
  /** Seeds the generated trigger and content ids (`${id}:trigger:${i}`); default `useId()`. */
  id?: string;
  ids?: StepperIds | undefined;
}

/** Ark's `getItemState` result, without `skippable` / `isValid` (the Stepper never blocks a step). */
export interface StepperItemState {
  index: number;
  first: boolean;
  last: boolean;
  current: boolean;
  completed: boolean;
  incomplete: boolean;
  triggerId: string;
  contentId: string;
}

export interface UseStepperReturn {
  /** Current step, always in `[0, count - 1]`. */
  value: number;
  count: number;
  /** `value / count * 100`. */
  percent: number;
  hasNextStep: boolean;
  hasPrevStep: boolean;
  /** Always `false`: the Stepper never reaches Ark's "completed" state. */
  isCompleted: boolean;
  goToNextStep: () => void;
  goToPrevStep: () => void;
  resetStep: () => void;
  /** Moves to `step`, clamped to `[0, count - 1]`. */
  setStep: (step: number) => void;
  getItemState: (props: { index: number }) => StepperItemState;
  /** What `StepperRootProvider` reads: the raw step (Q1), the resolved ids and a reasoned setter. */
  provider: {
    step: number;
    ids: StepperIds;
    setStep: (step: number, reason: StepperReason) => void;
  };
}

/**
 * Creates the Stepper state outside the component, for `StepperRootProvider`, with the same guards
 * as `Stepper`: the step is clamped to `[0, count - 1]`, `setStep` clamps too, and Next / Back move
 * from the shown step. The raw step is kept (a `count` shrink keeps it, as Zag's).
 */
export const useStepper = ({
  id,
  ids,
  count,
  step,
  defaultStep,
  onStepChange,
}: UseStepperProps): UseStepperReturn => {
  const guarded = useStepperGuards({ count, step, defaultStep, onStepChange });
  const generated = useId();
  const baseId = id ?? generated;
  const [own, setOwn] = useState(guarded.defaultStep ?? 0);
  const raw = guarded.step ?? own;
  const value = clampStep(raw, count);
  const hasNextStep = value < count - 1;
  const hasPrevStep = value > 0;
  const triggerId = (index: number) => ids?.triggerId?.(index) ?? `${baseId}:trigger:${index}`;
  const contentId = (index: number) => ids?.contentId?.(index) ?? `${baseId}:content:${index}`;
  // Zag's bindable: a change reports only when it differs from the raw step.
  const change = (next: number, reason: StepperReason = 'imperative') => {
    if (next < 0 || next > count - 1 || next === raw) return;
    if (guarded.step === undefined) setOwn(next);
    guarded.onStepChange?.({ step: next, reason });
  };
  return {
    value,
    count,
    percent: count > 0 ? (value / count) * 100 : 0,
    hasNextStep,
    hasPrevStep,
    isCompleted: false,
    goToNextStep: () => {
      if (hasNextStep) change(value + 1);
    },
    goToPrevStep: () => {
      if (hasPrevStep) change(value - 1);
    },
    resetStep: () => change(0),
    setStep: next => change(clampStep(next, count)),
    getItemState: ({ index }) => ({
      index,
      first: index === 0,
      last: index === count - 1,
      current: index === value,
      completed: index < value,
      incomplete: index > value,
      triggerId: triggerId(index),
      contentId: contentId(index),
    }),
    provider: {
      step: raw,
      ids: { root: ids?.root, list: ids?.list, triggerId, contentId },
      setStep: change,
    },
  };
};
