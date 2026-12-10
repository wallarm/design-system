import { type FC, type Ref, useLayoutEffect } from 'react';
import { SliderMarker as MarkerPart } from '@wallarm-org/behaviors/react';
import {
  sliderMarkerClassNames,
  sliderMarkerGroupClassNames,
} from '../../../components/Slider/classes';
import type { SliderMark } from '../../../components/Slider/types';
import { cn } from '../../../utils/cn';
import { useTestId } from '../../../utils/testId';
import { useSliderContext } from './SliderContext';

/** Ark's inline marker style: placed by the primitive's percent inside the contain box, centred. */
export const SLIDER_MARKER_POSITION =
  'absolute left-[var(--slider-marker-position)] -translate-x-1/2';

export interface SliderMarksProps {
  /** A tick per entry at `value`; `label` renders below it and becomes the value text there. */
  marks: SliderMark[];
  className?: string;
  /** The marker group element (the tick overlay). */
  ref?: Ref<HTMLDivElement>;
}

/**
 * Ticks along the track. A press on one is a track press; its click then lands the nearest
 * thumb on the tick (as the DS). Render inside `SliderControl`.
 */
export const SliderMarks: FC<SliderMarksProps> = ({ marks, className, ref }) => {
  const { registerMarks } = useSliderContext();
  const testId = useTestId('marker-group');

  // Publish the marks for the value text; the root ignores an unchanged list.
  useLayoutEffect(() => {
    registerMarks(marks);
  });
  // Clear them on unmount only.
  useLayoutEffect(() => () => registerMarks([]), [registerMarks]);

  if (marks.length === 0) return null;

  return (
    <div
      ref={ref}
      role='presentation'
      aria-hidden
      data-slot='slider-marker-group'
      data-orientation='horizontal'
      data-testid={testId}
      className={cn(sliderMarkerGroupClassNames, className)}
    >
      {marks.map(mark => (
        <MarkerPart
          key={mark.value}
          value={mark.value}
          className={cn(sliderMarkerClassNames, SLIDER_MARKER_POSITION)}
        >
          {mark.label}
        </MarkerPart>
      ))}
    </div>
  );
};

SliderMarks.displayName = 'SliderMarks';
