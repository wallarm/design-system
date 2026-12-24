import { Children, type FC, isValidElement, type ReactNode, type Ref } from 'react';

import {
  SliderControl as ControlPart,
  SliderRange as RangePart,
  SliderTrack as TrackPart,
} from '@wallarm-org/behaviors/react';

import {
  sliderControlClassNames,
  sliderRangeClassNames,
  sliderTrackClassNames,
} from '../../../components/Slider/classes';
import { cn } from '../../../utils/cn';
import { useTestId } from '../../../utils/testId';
import { useSliderContext } from './SliderContext';
import { SliderThumb } from './SliderThumb';

/** Ark's inline range style, from the primitive's percentages. */
export const SLIDER_RANGE_POSITION =
  'absolute left-[var(--slider-range-start)] right-[calc(100%-var(--slider-range-end))]';

export interface SliderControlProps {
  children?: ReactNode;
  className?: string;
  /** The control element (the track region). */
  ref?: Ref<HTMLDivElement>;
}

/** The pressable track region: renders the track and range, then the thumb(s) and marks. */
export const SliderControl: FC<SliderControlProps> = ({ children, className, ref }) => {
  const { thumbCount } = useSliderContext();
  const testId = useTestId('control');

  // Dev-only: one <SliderThumb> per value entry (counts direct children only, as the DS).
  if (process.env.NODE_ENV !== 'production') {
    const renderedThumbs = Children.toArray(children).filter(
      child => isValidElement(child) && child.type === SliderThumb,
    ).length;
    if (renderedThumbs > 0 && renderedThumbs !== thumbCount) {
      // biome-ignore lint/suspicious/noConsole: dev-only authoring guard (as components/Slider).
      console.warn(
        `[Slider] Rendered ${renderedThumbs} <SliderThumb> but the value has ${thumbCount} ` +
          `entr${thumbCount === 1 ? 'y' : 'ies'}. Render exactly one <SliderThumb index> per value entry.`,
      );
    }
  }

  return (
    <ControlPart ref={ref} data-testid={testId} className={cn(sliderControlClassNames, className)}>
      <TrackPart className={sliderTrackClassNames}>
        <RangePart className={cn(sliderRangeClassNames, SLIDER_RANGE_POSITION)} />
      </TrackPart>
      {/* Ark's "contain" alignment: thumbs and marks travel the control minus one 12px thumb, so
          they sit in a box inset by half a thumb and place themselves by percent inside it. */}
      <div className='absolute inset-x-6 inset-y-0 flex items-center'>{children}</div>
    </ControlPart>
  );
};

SliderControl.displayName = 'SliderControl';
