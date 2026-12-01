import { createContext, useContext } from 'react';
import { clampStep } from '@wallarm-org/behaviors';
import { useStepperState } from '@wallarm-org/behaviors/react';
import type { StepperStatusLabels, StepperVisualStatus } from '../../components/Stepper/types';

interface StepperRootContextValue {
  statusLabels?: StepperStatusLabels;
  /** The root `ids.list`, else none (Zag's `steps:…:list` is dropped). */
  listId?: string;
  /** `ids.triggerId(i)`, else `${baseId}:trigger:${i}`. */
  triggerId: (index: number) => string;
  /** `ids.contentId(i)`, else `${baseId}:content:${i}`. */
  contentId: (index: number) => string;
}

export const StepperRootContext = createContext<StepperRootContextValue | undefined>(undefined);

/** Reads the enclosing `Stepper` / `StepperRootProvider`; misuse throws a `[Stepper]` error. */
export const useStepperRootContext = (part: string): StepperRootContextValue => {
  const context = useContext(StepperRootContext);
  if (!context) {
    throw new Error(`[Stepper] ${part} must be used inside a Stepper or StepperRootProvider.`);
  }
  return context;
};

/** `true` inside a `StepperList`, so a `StepperItem` can tell it is rendered outside one. */
export const StepperListContext = createContext(false);

export interface StepperItemContextValue {
  /** 0-based position, from the item's `index` prop. */
  index: number;
  /** This item is the current step. */
  current: boolean;
  /** This item is the last step: it renders no separator. */
  last: boolean;
  /** Rendered state: `'active'` while current, else the item's `status`. */
  status: StepperVisualStatus;
  /** Screen-reader-only suffix for completed and danger steps, already resolved. */
  statusLabel?: string;
}

export const StepperItemContext = createContext<StepperItemContextValue | undefined>(undefined);

/** Reads the enclosing `StepperItem`: `{ index, current, last, status }`. */
export const useStepperItemContext = (): StepperItemContextValue => {
  const context = useContext(StepperItemContext);
  if (!context) {
    throw new Error('[Stepper] useStepperItemContext must be used inside a StepperItem.');
  }
  return context;
};

/**
 * The enclosing kernel root's step: `raw` as stored (a `count` shrink keeps it, as Zag), `value`
 * clamped to `[0, count - 1]`, and the kernel api. Call it under `useStepperRootContext`.
 */
export const useSteps = () => {
  const steps = useStepperState((state, api) => ({
    raw: state.step,
    count: state.count,
    value: clampStep(state.step, state.count),
    api,
  }));
  if (!steps) throw new Error('[Stepper] the lab Stepper parts need the lab Stepper root.');
  return steps;
};

export interface UseStepperContextReturn {
  /** Current step, 0-based, always in `[0, count - 1]`. */
  value: number;
  /** Number of steps. */
  count: number;
  /** There is a later step. `false` on the last step. */
  hasNextStep: boolean;
  /** There is an earlier step. `false` on the first step. */
  hasPrevStep: boolean;
  /** Moves to the next step; does nothing on the last step. */
  goToNextStep: () => void;
  /** Moves to the previous step; does nothing on the first step. */
  goToPrevStep: () => void;
  /** Moves to the first step. */
  resetStep: () => void;
  /** Moves to `step`, clamped to `[0, count - 1]`. */
  setStep: (step: number) => void;
}

/**
 * Reads the enclosing `Stepper`. It never moves past the last step, so there is always a current
 * step. Its changes report `reason: 'imperative'`.
 */
export const useStepperContext = (): UseStepperContextReturn => {
  useStepperRootContext('useStepperContext');
  const { value, count, api } = useSteps();
  const hasNextStep = value < count - 1;
  return {
    value,
    count,
    hasNextStep,
    hasPrevStep: value > 0,
    goToNextStep: () => {
      if (hasNextStep) api.setStep(value + 1);
    },
    goToPrevStep: () => {
      if (value > 0) api.setStep(value - 1);
    },
    resetStep: api.reset,
    setStep: step => {
      api.setStep(clampStep(step, count));
    },
  };
};
