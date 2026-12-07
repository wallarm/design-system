import type { ComponentProps } from 'react';
import type { ChangeDetails, SliderCommitDetails, SliderReason } from '@wallarm-org/behaviors';
import { SliderRoot } from '@wallarm-org/behaviors/react';
import { cn } from '../../../recipes';
import { thresholdSliderClasses } from './classes';

/** `[warning, critical]`. */
export type Thresholds = [warning: number, critical: number];

export interface ThresholdSliderProps
  extends Omit<
    ComponentProps<typeof SliderRoot>,
    'value' | 'defaultValue' | 'onValueChange' | 'onValueCommit'
  > {
  value?: Thresholds | undefined;
  /** Defaults to `[min, max]`. */
  defaultValue?: Thresholds | undefined;
  onValueChange?: ((value: Thresholds, details: ChangeDetails<SliderReason>) => void) | undefined;
  onValueCommit?: ((value: Thresholds, details: SliderCommitDetails) => void) | undefined;
}

// The slider keeps one value per thumb, and this one always renders two.
const asThresholds = (value: number[]) => value as Thresholds;

export function ThresholdSlider({
  className,
  value,
  defaultValue,
  onValueChange,
  onValueCommit,
  ...props
}: ThresholdSliderProps) {
  return (
    <SliderRoot
      role='group'
      {...props}
      value={value}
      defaultValue={value ? undefined : (defaultValue ?? [props.min ?? 0, props.max ?? 100])}
      onValueChange={(next, details) => onValueChange?.(asThresholds(next), details)}
      onValueCommit={(next, details) => onValueCommit?.(asThresholds(next), details)}
      className={cn(thresholdSliderClasses, className)}
    />
  );
}
