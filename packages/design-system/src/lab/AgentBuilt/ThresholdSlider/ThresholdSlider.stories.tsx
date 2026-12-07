import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  ThresholdSlider,
  ThresholdSliderControl,
  ThresholdSliderRange,
  ThresholdSliderThumb,
  ThresholdSliderTrack,
  type Thresholds,
} from './index';

const meta = {
  title: 'Behaviors/Lab/Agent-built/ThresholdSlider',
  component: ThresholdSlider,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A two-thumb gauge that splits a 0–100 scale into normal, warning and critical segments. An agent with no prior context built it from the shipped `@wallarm-org/behaviors` docs and the DS recipes, on the shipped slider primitive. `value` is `[warning, critical]`; drag a thumb, or focus it and use the arrows, Home and End. The thumbs never cross.',
      },
    },
  },
} satisfies Meta<typeof ThresholdSlider>;

export default meta;

/** Use to set alert thresholds on a metric, such as when CPU load raises a warning and when it pages someone. */
export const Basic: StoryFn<typeof meta> = () => {
  const [thresholds, setThresholds] = useState<Thresholds>([60, 85]);
  const handleValueChange = (value: Thresholds) => setThresholds(value);
  return (
    <div className='flex max-w-480 flex-col gap-12'>
      <p className='text-sm font-medium' id='cpu-thresholds-label'>
        CPU load alerts
      </p>
      <ThresholdSlider
        aria-labelledby='cpu-thresholds-label'
        value={thresholds}
        onValueChange={handleValueChange}
        data-testid='threshold-slider'
      >
        <ThresholdSliderControl>
          <ThresholdSliderTrack>
            <ThresholdSliderRange />
          </ThresholdSliderTrack>
          <ThresholdSliderThumb index={0} aria-label='Warning threshold' />
          <ThresholdSliderThumb index={1} aria-label='Critical threshold' />
        </ThresholdSliderControl>
      </ThresholdSlider>
      <p className='text-sm text-text-secondary' data-testid='threshold-slider--summary'>
        Warning at {thresholds[0]}%, critical at {thresholds[1]}%
      </p>
    </div>
  );
};

/** Uncontrolled with no `defaultValue`: the thumbs start at `min` and `max`. */
export const Default: StoryFn<typeof meta> = () => (
  <div className='max-w-480'>
    <ThresholdSlider aria-label='Error rate thresholds' data-testid='threshold-slider'>
      <ThresholdSliderControl>
        <ThresholdSliderTrack>
          <ThresholdSliderRange />
        </ThresholdSliderTrack>
        <ThresholdSliderThumb index={0} aria-label='Warning threshold' />
        <ThresholdSliderThumb index={1} aria-label='Critical threshold' />
      </ThresholdSliderControl>
    </ThresholdSlider>
  </div>
);

/** `min`, `max` and `step` set the scale; here latency in milliseconds, 50 ms per key. */
export const CustomScale: StoryFn<typeof meta> = () => (
  <div className='max-w-480'>
    <ThresholdSlider
      aria-label='Latency thresholds'
      min={0}
      max={2000}
      step={50}
      defaultValue={[500, 1500]}
      data-testid='threshold-slider'
    >
      <ThresholdSliderControl>
        <ThresholdSliderTrack>
          <ThresholdSliderRange />
        </ThresholdSliderTrack>
        <ThresholdSliderThumb index={0} aria-label='Warning threshold' />
        <ThresholdSliderThumb index={1} aria-label='Critical threshold' />
      </ThresholdSliderControl>
    </ThresholdSlider>
  </div>
);

/** `disabled` shows the thresholds but takes no input. */
export const Disabled: StoryFn<typeof meta> = () => (
  <div className='max-w-480'>
    <ThresholdSlider
      aria-label='Memory thresholds'
      defaultValue={[70, 90]}
      disabled
      data-testid='threshold-slider'
    >
      <ThresholdSliderControl>
        <ThresholdSliderTrack>
          <ThresholdSliderRange />
        </ThresholdSliderTrack>
        <ThresholdSliderThumb index={0} aria-label='Warning threshold' />
        <ThresholdSliderThumb index={1} aria-label='Critical threshold' />
      </ThresholdSliderControl>
    </ThresholdSlider>
  </div>
);
