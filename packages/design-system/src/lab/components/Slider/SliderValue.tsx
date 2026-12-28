import type { FC, Ref } from 'react';

import { useSliderState } from '@wallarm-org/behaviors/react';

import { cn } from '../../../utils/cn';
import { useTestId } from '../../../utils/testId';
import { useSliderContext } from './SliderContext';

export interface SliderValueProps {
  /** One thumb's value (range). Omit for all: single "50", range "20 – 80". */
  index?: number;
  className?: string;
  ref?: Ref<HTMLSpanElement>;
}

/** Live value readout; a mark's label stands in for its value. */
export const SliderValue: FC<SliderValueProps> = ({ index, className, ref }) => {
  const { marks } = useSliderContext();
  const value = useSliderState(state => state.value) ?? [];
  const testId = useTestId('value');

  const display = (v: number) => marks.find(mark => mark.value === v)?.label ?? String(v);
  const text = index !== undefined ? display(value[index] ?? 0) : value.map(display).join(' – ');

  return (
    <span
      ref={ref}
      data-slot='slider-value'
      data-testid={testId}
      className={cn('text-sm text-text-primary tabular-nums', className)}
    >
      {text}
    </span>
  );
};

SliderValue.displayName = 'SliderValue';
