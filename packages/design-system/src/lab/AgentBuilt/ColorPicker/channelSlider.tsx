import type { ComponentProps } from 'react';
import type { ChangeDetails } from '@wallarm-org/behaviors';
import {
  SliderControl,
  SliderRoot,
  SliderThumb,
  SliderTrack,
  useTestId,
} from '@wallarm-org/behaviors/react';
import { cn } from '../../../recipes';
import {
  colorPickerAlphaTrackClasses,
  colorPickerHueTrackClasses,
  colorPickerSliderClasses,
  colorPickerSliderControlClasses,
  colorPickerSliderThumbClasses,
} from './classes';
import type { ColorPickerReason } from './colorPickerPrimitive';
import { ColorPickerParts } from './parts';

/** Every prop lands on the thumb, the `role="slider"` control, as on the DS `SliderThumb`. */
export type ChannelSliderProps = Omit<ComponentProps<typeof SliderThumb>, 'index'>;

const CHANNELS = {
  hue: {
    max: 360,
    track: colorPickerHueTrackClasses,
    of: (h: number) => h,
    to: (n: number) => ({ h: n }),
  },
  alpha: {
    max: 100,
    track: colorPickerAlphaTrackClasses,
    of: (a: number) => a * 100,
    to: (n: number) => ({ a: n / 100 }),
  },
} as const;

/** One channel's slider, shared by the hue and alpha parts. */
export function ChannelSlider({
  channel,
  className,
  ...props
}: ChannelSliderProps & { channel: keyof typeof CHANNELS }) {
  const { max, track, of, to } = CHANNELS[channel];
  const picker = ColorPickerParts.useRoot((state, api) => {
    const color = api.current();
    return {
      value: Math.round(of(channel === 'hue' ? color.h : color.a)),
      disabled: state.disabled,
      api,
    };
  });
  const testId = useTestId(`${channel}-slider`);
  const thumbTestId = useTestId(`${channel}-slider-thumb`);
  if (!picker) return null;
  const onValueChange = ([next]: number[], details: ChangeDetails<string>) => {
    if (next !== undefined)
      picker.api.set(to(next), details.reason as ColorPickerReason, details.event);
  };
  return (
    // The picker's own setValue covers this slider, so an agent sees one component, not three.
    <SliderRoot
      data-agent-hidden=''
      data-testid={testId}
      min={0}
      max={max}
      value={[picker.value]}
      disabled={picker.disabled}
      onValueChange={onValueChange}
      className={colorPickerSliderClasses}
    >
      <SliderControl className={colorPickerSliderControlClasses}>
        <SliderTrack className={track} />
        <SliderThumb
          index={0}
          data-testid={thumbTestId}
          {...props}
          className={cn(colorPickerSliderThumbClasses, className)}
        />
      </SliderControl>
    </SliderRoot>
  );
}
