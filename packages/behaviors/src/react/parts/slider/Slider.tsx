import { slider } from '../../../primitives/slider/sliderPrimitive';
import { createParts } from '../../createParts';

const parts = createParts(slider, {
  root: 'div',
  control: 'div',
  track: 'div',
  range: 'div',
  thumb: 'div',
  'marker-group': 'div',
  marker: 'span',
  'hidden-input': 'input',
});

/**
 * Unstyled Slider parts on the behaviors kernel; published from `./react` as `Slider<Part>`.
 * @stable
 */
export const { Root, Control, Track, Range, Thumb, MarkerGroup, Marker, HiddenInput } = parts;
/**
 * `select(state, api)` of the enclosing Slider Root (e.g. `dragging`, `focusedIndex` for a value bubble).
 * @stable
 */
export const useSliderState = parts.useRoot;
