import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  SliderControl,
  SliderHiddenInput,
  SliderMarker,
  SliderRange,
  SliderRoot,
  SliderThumb,
  SliderTrack,
} from '@wallarm-org/behaviors/react';
import {
  cn,
  sliderControlClasses,
  sliderMarkerClasses,
  sliderMarkerGroupClasses,
  sliderRangeClasses,
  sliderRootClasses,
  sliderThumbClasses,
  sliderTrackClasses,
} from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/Slider',
  component: SliderRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof SliderRoot>;

export default meta;

// The DS Slider look, all from recipes. Only the positions are the story's own.
const root = cn(sliderRootClasses, 'w-380');
const control = sliderControlClasses;
// The primitive writes positions as percentages from the left (it is left to right only).
const range = cn(
  sliderRangeClasses,
  'absolute left-(--slider-range-start) right-[calc(100%-var(--slider-range-end))]',
);
// Thumbs and markers travel the control minus one 12px thumb (the pointer maps the same way), so
// they sit in a box inset by half a thumb.
const box = 'absolute inset-y-0 inset-x-6 flex items-center';
const thumb = cn(
  sliderThumbClasses,
  'absolute left-(--slider-thumb-position) [transform:translateX(-50%)] data-focus:z-1',
);
const markerGroup = sliderMarkerGroupClasses;
const marker = cn(
  sliderMarkerClasses,
  'absolute left-(--slider-marker-position) -translate-x-1/2',
  'data-disabled:pointer-events-none! data-disabled:cursor-not-allowed',
);

/** Focus the Volume thumb and press Right Arrow: the value goes from 50 to 51. Shift+Right Arrow or Page Up jumps to the next multiple of 10, and Home or End to 0 or 100. A press on the track jumps the thumb there and drags it. */
export const Basic: StoryFn<typeof meta> = () => (
  <SliderRoot defaultValue={[50]} data-testid='slider' className={root}>
    <SliderControl className={control}>
      <SliderTrack className={sliderTrackClasses}>
        <SliderRange className={range} />
      </SliderTrack>
      <div className={box}>
        <SliderThumb index={0} aria-label='Volume' className={thumb}>
          <SliderHiddenInput index={0} name='volume' />
        </SliderThumb>
      </div>
    </SliderControl>
  </SliderRoot>
);

/** Drag Minimum toward Maximum: it stops 5 steps short, and the thumbs never cross. A press on the track moves the closer thumb. */
export const Range: StoryFn<typeof meta> = () => (
  <SliderRoot
    defaultValue={[20, 80]}
    minStepsBetweenThumbs={5}
    data-testid='slider'
    className={root}
  >
    <SliderControl className={control}>
      <SliderTrack className={sliderTrackClasses}>
        <SliderRange className={range} />
      </SliderTrack>
      <div className={box}>
        <SliderThumb index={0} aria-label='Minimum' className={thumb} />
        <SliderThumb index={1} aria-label='Maximum' className={thumb} />
      </div>
    </SliderControl>
  </SliderRoot>
);

const MARKS = [0, 25, 50, 75, 100];

/** Click 75 under the track: the thumb lands on it and the value below reads 75. With `step={25}`, Right Arrow moves from mark to mark. */
export const Marks: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState([50]);
  const handleValueChange = (next: number[]) => setValue(next);
  return (
    <div className='flex flex-col gap-16'>
      <SliderRoot
        value={value}
        onValueChange={handleValueChange}
        step={25}
        data-testid='slider-marks'
        className={cn(root, 'pb-28')}
      >
        <SliderControl className={control}>
          <SliderTrack className={sliderTrackClasses}>
            <SliderRange className={range} />
          </SliderTrack>
          <div className={box}>
            <SliderThumb index={0} aria-label='Level' className={thumb} />
            <div className={markerGroup}>
              {MARKS.map(mark => (
                <SliderMarker key={mark} value={mark} className={marker}>
                  {mark}
                </SliderMarker>
              ))}
            </div>
          </div>
        </SliderControl>
      </SliderRoot>
      <output className='text-sm text-text-primary'>Value: {value.join(', ')}</output>
    </div>
  );
};

/** Press Tab: the thumb is skipped. A press or drag on the track changes nothing. */
export const Disabled: StoryFn<typeof meta> = () => (
  <SliderRoot defaultValue={[30]} disabled data-testid='slider' className={root}>
    <SliderControl className={control}>
      <SliderTrack className={sliderTrackClasses}>
        <SliderRange className={range} />
      </SliderTrack>
      <div className={box}>
        <SliderThumb index={0} aria-label='Volume' className={thumb} />
      </div>
    </SliderControl>
  </SliderRoot>
);
