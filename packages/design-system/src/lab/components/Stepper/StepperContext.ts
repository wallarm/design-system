import { createContext, useContext } from 'react';

import { clampStep } from '@wallarm-org/behaviors';
import { useStepperState } from '@wallarm-org/behaviors/react';

import type { StepperStatusLabels, StepperVisualStatus } from '../../../components/Stepper/types';

interface StepperRootContextValue {
  statusLabels?: StepperStatusLabels | undefined;
  /** `${id}:trigger:${i}`, from the root `id`, else `useId()`. */
  triggerId: (index: number) => string;
  /** `${id}:content:${i}`, from the root `id`, else `useId()`. */
  contentId: (index: number) => string;
  /** The bar spans its container; the lines between steps take the free space. */
  fullWidth: boolean;
}

export const StepperRootContext = createContext<StepperRootContextValue | undefined>(undefined);

/** Reads the enclosing `Stepper`; misuse throws a `[Stepper]` error. */
export const useStepperRootContext = (part: string): StepperRootContextValue => {
  const context = useContext(StepperRootContext);
  if (!context) {
    throw new Error(`[Stepper] ${part} must be used inside a Stepper.`);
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

/** Reads the enclosing `StepperItem`: `{ index, current, last, status, statusLabel }`. */
export const useStepperItemContext = (): StepperItemContextValue => {
  const context = useContext(StepperItemContext);
  if (!context) {
    throw new Error('[Stepper] the item parts must be used inside a StepperItem.');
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
