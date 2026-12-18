import type { ComponentProps } from 'react';
import type { ChangeDetails, SliderReason } from '@wallarm-org/behaviors';
import { SliderControl, SliderRoot } from '@wallarm-org/behaviors/react';
import { cn } from '../../../recipes';
import { imageCompareClasses, imageCompareControlClasses } from './classes';

type SliderRootProps = ComponentProps<typeof SliderRoot>;

export interface ImageCompareProps
  extends Omit<
    SliderRootProps,
    'value' | 'defaultValue' | 'onValueChange' | 'onValueCommit' | 'min' | 'max' | 'orientation'
  > {
  /** How much of the before image shows, 0 to 100. */
  value?: number | undefined;
  /** Defaults to 50. */
  defaultValue?: number | undefined;
  onValueChange?: ((value: number, details: ChangeDetails<SliderReason>) => void) | undefined;
}

const percent = (value: number) => `${value}%`;

export function ImageCompare({
  value,
  defaultValue = 50,
  onValueChange,
  className,
  children,
  ...props
}: ImageCompareProps) {
  return (
    <SliderRoot
      role='group'
      getAriaValueText={percent}
      {...props}
      value={value === undefined ? undefined : [value]}
      defaultValue={value === undefined ? [defaultValue] : undefined}
      onValueChange={(next, details) => onValueChange?.(next[0] ?? 0, details)}
      className={cn(imageCompareClasses, className)}
    >
      <SliderControl className={imageCompareControlClasses}>{children}</SliderControl>
    </SliderRoot>
  );
}
