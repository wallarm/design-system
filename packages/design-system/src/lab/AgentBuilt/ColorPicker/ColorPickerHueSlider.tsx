import { ChannelSlider, type ChannelSliderProps } from './channelSlider';

/** Every prop lands on the thumb, the `role="slider"` control, as on the DS `SliderThumb`. */
export type ColorPickerHueSliderProps = ChannelSliderProps;

/** The hue: 0 to 360 degrees around the color wheel. */
export function ColorPickerHueSlider(props: ColorPickerHueSliderProps) {
  return <ChannelSlider channel='hue' {...props} />;
}
ColorPickerHueSlider.displayName = 'ColorPickerHueSlider';
