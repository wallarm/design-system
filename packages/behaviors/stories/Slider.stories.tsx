import { type FormEvent, useState } from 'react';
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
  title: 'Behaviors/Primitives/Slider',
  component: SliderRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof SliderRoot>;

export default meta;

// The thumbs and markers sit in a `div` inset by half a thumb: they travel the control minus one
// thumb, as the pointer maps.

/** Focus the Volume thumb and press Right Arrow: the value goes from 50 to 51. Shift+Right Arrow or Page Up jumps to the next multiple of 10, and Home or End to 0 or 100. A press on the track jumps the thumb there and drags it. */
export const Basic: StoryFn<typeof meta> = () => (
  <SliderRoot defaultValue={[50]} data-testid='slider'>
    <SliderControl>
      <SliderTrack>
        <SliderRange />
      </SliderTrack>
      <div>
        <SliderThumb index={0} aria-label='Volume' />
      </div>
    </SliderControl>
  </SliderRoot>
);

/** Drag Minimum toward Maximum: it stops 5 steps short, and the thumbs never cross. A press on the track moves the closer thumb. */
export const Range: StoryFn<typeof meta> = () => (
  <SliderRoot defaultValue={[20, 80]} minStepsBetweenThumbs={5} data-testid='slider'>
    <SliderControl>
      <SliderTrack>
        <SliderRange />
      </SliderTrack>
      <div>
        <SliderThumb index={0} aria-label='Minimum' />
        <SliderThumb index={1} aria-label='Maximum' />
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
    <div>
      <SliderRoot
        value={value}
        onValueChange={handleValueChange}
        step={25}
        data-testid='slider-marks'
      >
        <SliderControl>
          <SliderTrack>
            <SliderRange />
          </SliderTrack>
          <div>
            <SliderThumb index={0} aria-label='Level' />
            {MARKS.map(mark => (
              <SliderMarker key={mark} value={mark}>
                {mark}
              </SliderMarker>
            ))}
          </div>
        </SliderControl>
      </SliderRoot>
      <output>Value: {value.join(', ')}</output>
    </div>
  );
};

/** Focus the thumb and press Up Arrow: the value rises. Left and Right Arrow do nothing in a vertical slider; a press near the top of the track jumps the thumb up. */
export const Vertical: StoryFn<typeof meta> = () => (
  <SliderRoot defaultValue={[30]} orientation='vertical' data-testid='slider-vertical'>
    <SliderControl>
      <SliderTrack>
        <SliderRange />
      </SliderTrack>
      <div>
        <SliderThumb index={0} aria-label='Brightness' />
      </div>
    </SliderControl>
  </SliderRoot>
);

const days = (value: number) => `${value} days`;

/** Drag the thumb: the first line follows every change (`onValueChange`), the second only when you let go or press a key (`onValueCommit`). The range is 1 to 90 days, by 1, with Page Up and Page Down moving by 30; screen readers hear "45 days". */
export const Commit: StoryFn<typeof meta> = () => {
  const [live, setLive] = useState([45]);
  const [committed, setCommitted] = useState([45]);
  const handleValueChange = (next: number[]) => setLive(next);
  const handleValueCommit = (next: number[]) => setCommitted(next);
  return (
    <div>
      <SliderRoot
        value={live}
        onValueChange={handleValueChange}
        onValueCommit={handleValueCommit}
        min={1}
        max={90}
        largeStep={30}
        getAriaValueText={days}
        data-testid='slider-commit'
      >
        <SliderControl>
          <SliderTrack>
            <SliderRange />
          </SliderTrack>
          <div>
            <SliderThumb index={0} aria-label='Retention' />
          </div>
        </SliderControl>
      </SliderRoot>
      <output data-testid='live'>Changing: {days(live[0] ?? 0)}</output>
      <output data-testid='committed'>Committed: {days(committed[0] ?? 0)}</output>
    </div>
  );
};

/** Press Tab: the thumb is skipped. A press or drag on the track changes nothing. */
export const Disabled: StoryFn<typeof meta> = () => (
  <SliderRoot defaultValue={[30]} disabled data-testid='slider'>
    <SliderControl>
      <SliderTrack>
        <SliderRange />
      </SliderTrack>
      <div>
        <SliderThumb index={0} aria-label='Volume' />
      </div>
    </SliderControl>
  </SliderRoot>
);

/** Tab to Quota and press Right Arrow: it stays at 40, as the slider is `readOnly`; it keeps its tab stop. Threshold is `invalid`: its thumb has the error border, and it still moves. */
export const ReadOnlyAndInvalid: StoryFn<typeof meta> = () => (
  <div>
    <SliderRoot defaultValue={[40]} readOnly data-testid='slider-readonly'>
      <SliderControl>
        <SliderTrack>
          <SliderRange />
        </SliderTrack>
        <div>
          <SliderThumb index={0} aria-label='Quota' />
        </div>
      </SliderControl>
    </SliderRoot>
    <SliderRoot defaultValue={[95]} invalid data-testid='slider-invalid'>
      <SliderControl>
        <SliderTrack>
          <SliderRange />
        </SliderTrack>
        <div>
          <SliderThumb index={0} aria-label='Threshold' />
        </div>
      </SliderControl>
    </SliderRoot>
  </div>
);

/** Press Submit: the form sends from=20&to=80, one hidden input per thumb. Move a thumb and press Reset: both go back. */
export const InAForm: StoryFn<typeof meta> = () => {
  const [submitted, setSubmitted] = useState('');
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(
      [...new FormData(event.currentTarget)].map(([name, value]) => `${name}=${value}`).join('&'),
    );
  };
  return (
    <form data-testid='form' onSubmit={handleSubmit}>
      <SliderRoot defaultValue={[20, 80]} data-testid='slider-form'>
        <SliderControl>
          <SliderTrack>
            <SliderRange />
          </SliderTrack>
          <div>
            <SliderThumb index={0} aria-label='From'>
              <SliderHiddenInput index={0} name='from' />
            </SliderThumb>
            <SliderThumb index={1} aria-label='To'>
              <SliderHiddenInput index={1} name='to' />
            </SliderThumb>
          </div>
        </SliderControl>
      </SliderRoot>
      <div>
        <button type='submit' data-testid='submit'>
          Submit
        </button>
        <button type='reset' data-testid='reset'>
          Reset
        </button>
      </div>
      <output data-testid='submitted'>{submitted || 'Not submitted'}</output>
    </form>
  );
};
