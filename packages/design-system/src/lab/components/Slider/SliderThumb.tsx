import type { ComponentPropsWithRef, FC, ReactElement } from 'react';
import {
  SliderHiddenInput as HiddenInputPart,
  SliderThumb as ThumbPart,
  useSliderState,
} from '@wallarm-org/behaviors/react';
import { sliderThumbClassNames } from '../../../components/Slider/classes';
import type { SliderMark } from '../../../components/Slider/types';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';
import { useSliderContext } from './SliderContext';

/**
 * Ark's inline thumb style: placed by the primitive's percent inside the control's contain box,
 * centred with `transform` (under the `scale` emphasis, as Ark composes them), and the focused
 * thumb on top, so a press on stacked thumbs reaches it.
 */
export const SLIDER_THUMB_POSITION =
  'absolute left-[var(--slider-thumb-position)] [transform:translateX(-50%)] data-focus:z-1';

export interface SliderThumbProps
  extends Omit<ComponentPropsWithRef<'div'>, 'children'>,
    TestableProps {
  /** Which thumb this is (0 = single/low, 1 = high). */
  index?: number;
  /** Show the value in a bubble above the thumb while dragging (lab Tooltip). */
  tooltip?: boolean;
}

/**
 * The draggable handle: the real interactive node (`role="slider"`, focusable). `ref` and consumer
 * `data-*` / `aria-*` / event props land on it.
 */
export const SliderThumb: FC<SliderThumbProps> = ({
  index = 0,
  tooltip = false,
  className,
  'data-testid': testIdProp,
  'aria-label': ariaLabelProp,
  'aria-labelledby': ariaLabelledbyProp,
  'aria-describedby': ariaDescribedbyProp,
  ...props
}) => {
  const { isRange, disabled, marks, name, form, fieldLabelId, ariaDescribedby } =
    useSliderContext();
  const testId = useTestId(isRange ? `thumb-${index}` : 'thumb', testIdProp);

  // components/Slider/SliderThumb.tsx:39-72: explicit props win; else a range names its thumbs,
  // a single one in a Field is named by the FieldLabel, and otherwise it is 'Value'.
  const hasExplicit = ariaLabelProp !== undefined || ariaLabelledbyProp !== undefined;
  let ariaLabel = ariaLabelProp;
  let ariaLabelledby = ariaLabelledbyProp;
  if (!hasExplicit) {
    if (isRange) ariaLabel = index === 0 ? 'Minimum' : 'Maximum';
    else if (fieldLabelId) ariaLabelledby = fieldLabelId;
    else ariaLabel = 'Value';
  }

  const thumb = (
    <ThumbPart
      {...props}
      index={index}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledby}
      aria-describedby={ariaDescribedbyProp ?? ariaDescribedby}
      data-testid={testId}
      className={cn(sliderThumbClassNames, SLIDER_THUMB_POSITION, className)}
    >
      <HiddenInputPart index={index} name={name && (isRange ? `${name}[]` : name)} form={form} />
    </ThumbPart>
  );

  if (!tooltip) return thumb;
  return <ThumbTooltip index={index} disabled={disabled} marks={marks} thumb={thumb} />;
};

/**
 * The value bubble around a thumb. Its own component, so only a thumb with a bubble re-renders
 * on every value (the bubble text); the thumb's position is painted without a render.
 */
const ThumbTooltip: FC<{
  index: number;
  disabled: boolean;
  marks: SliderMark[];
  thumb: ReactElement;
}> = ({ index, disabled, marks, thumb }) => {
  const dragging = useSliderState(state => state.dragging) ?? false;
  const current = useSliderState(state => state.value[index]) ?? 0;

  return (
    <Tooltip
      // Opened by a drag only, as the DS thumb: hover and focus never show it.
      open={dragging}
      closeOnPointerDown={false}
      closeDelay={0}
      disabled={disabled}
      positioning={{ placement: 'top', offset: { mainAxis: 6 }, overflowPadding: 8 }}
    >
      <TooltipTrigger asChild>{thumb}</TooltipTrigger>
      <TooltipContent className='data-[placement=top]:slide-in-from-bottom-[4px] data-[placement=bottom]:slide-in-from-top-[4px]'>
        {marks.find(mark => mark.value === current)?.label ?? String(current)}
      </TooltipContent>
    </Tooltip>
  );
};

SliderThumb.displayName = 'SliderThumb';
