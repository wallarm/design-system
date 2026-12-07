import { ChannelSlider, type ChannelSliderProps } from './channelSlider';

/** Every prop lands on the thumb, the `role="slider"` control, as on the DS `SliderThumb`. */
export type ColorPickerAlphaSliderProps = ChannelSliderProps;

/** The opacity: 0 to 100 percent, over a checkerboard. */
export function ColorPickerAlphaSlider(props: ColorPickerAlphaSliderProps) {
  return <ChannelSlider channel='alpha' {...props} />;
}
ColorPickerAlphaSlider.displayName = 'ColorPickerAlphaSlider';
