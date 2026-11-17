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

const meta = {
  title: 'Behaviors Lab/Primitives/Slider',
  component: SliderRoot,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Unstyled Slider primitive on the behaviors kernel (APG `slider`, measured on the Ark Slider): a press on the control jumps the closest thumb (a tie to the higher one) and drags it, a press on a thumb drags it from where it was grabbed, thumbs never cross. Arrows step, Shift and Page keys take 10 steps, Home/End go to the thumb’s bounds. Positions come as CSS variables written without a React render while dragging: `--slider-thumb-position` on each thumb, `--slider-range-start`/`--slider-range-end` on the range, `--slider-marker-position` on each marker, as percentages. Lay thumbs and markers out in a box inset by half a thumb (the pointer maps the same way). Utility classes are only for readability.',
      },
    },
  },
} satisfies Meta<typeof SliderRoot>;

export default meta;

const controlClass = 'relative flex h-32 w-320 items-center cursor-pointer';
const trackClass = 'relative h-4 w-full overflow-hidden rounded-2 bg-bg-surface-4';
const rangeClass =
  'absolute h-full left-[var(--slider-range-start)] right-[calc(100%-var(--slider-range-end))] bg-bg-fill-brand';
// The contain box: half a 16px thumb in from each end.
const boxClass = 'absolute inset-y-0 inset-x-8 flex items-center';
const thumbClass =
  'absolute left-[var(--slider-thumb-position)] -translate-x-1/2 size-16 rounded-full border-2 border-border-brand bg-bg-surface-1 data-focus:z-1 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus-primary data-dragging:scale-110';
const markerClass =
  'absolute top-24 left-[var(--slider-marker-position)] -translate-x-1/2 text-xs text-text-secondary data-[state=at-value]:text-text-primary';

export const Basic: StoryFn<typeof meta> = () => (
  <SliderRoot defaultValue={[50]} data-testid='slider'>
    <SliderControl className={controlClass}>
      <SliderTrack className={trackClass}>
        <SliderRange className={rangeClass} />
      </SliderTrack>
      <div className={boxClass}>
        <SliderThumb index={0} aria-label='Volume' className={thumbClass}>
          <SliderHiddenInput index={0} name='volume' />
        </SliderThumb>
      </div>
    </SliderControl>
  </SliderRoot>
);

export const Range: StoryFn<typeof meta> = () => (
  <SliderRoot defaultValue={[20, 80]} minStepsBetweenThumbs={5} data-testid='slider'>
    <SliderControl className={controlClass}>
      <SliderTrack className={trackClass}>
        <SliderRange className={rangeClass} />
      </SliderTrack>
      <div className={boxClass}>
        <SliderThumb index={0} aria-label='Minimum' className={thumbClass} />
        <SliderThumb index={1} aria-label='Maximum' className={thumbClass} />
      </div>
    </SliderControl>
  </SliderRoot>
);

const MARKS = [0, 25, 50, 75, 100];

export const Marks: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState([50]);
  const handleValueChange = (next: number[]) => setValue(next);
  return (
    <div className='flex flex-col gap-24'>
      <SliderRoot
        value={value}
        onValueChange={handleValueChange}
        step={25}
        data-testid='slider-marks'
      >
        <SliderControl className={controlClass}>
          <SliderTrack className={trackClass}>
            <SliderRange className={rangeClass} />
          </SliderTrack>
          <div className={boxClass}>
            <SliderThumb index={0} aria-label='Level' className={thumbClass} />
            {MARKS.map(mark => (
              <SliderMarker key={mark} value={mark} className={markerClass}>
                {mark}
              </SliderMarker>
            ))}
          </div>
        </SliderControl>
      </SliderRoot>
      <output className='text-sm text-text-primary'>Value: {value.join(', ')}</output>
    </div>
  );
};

export const Disabled: StoryFn<typeof meta> = () => (
  <SliderRoot defaultValue={[30]} disabled data-testid='slider' className='opacity-50'>
    <SliderControl className={controlClass}>
      <SliderTrack className={trackClass}>
        <SliderRange className={rangeClass} />
      </SliderTrack>
      <div className={boxClass}>
        <SliderThumb index={0} aria-label='Volume' className={thumbClass} />
      </div>
    </SliderControl>
  </SliderRoot>
);
