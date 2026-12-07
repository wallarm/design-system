import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  formatTime,
  MediaScrubber,
  MediaScrubberChapter,
  MediaScrubberPreview,
  MediaScrubberRange,
  MediaScrubberThumb,
  MediaScrubberTrack,
} from './index';

const meta = {
  title: 'Behaviors/Lab/Agent-built/MediaScrubber',
  component: MediaScrubber,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A seek bar for a recording: the current time as a slider, with chapter marks and a preview of the time under the pointer. An agent with no prior context built it from the shipped `@wallarm-org/behaviors` docs and the DS recipes, on a primitive of its own. The whole bar is the `role="slider"`; press or drag anywhere to seek. Arrows move 5 s, Page Up / Page Down 30 s, Home and End go to the ends, `]` and `[` jump to the next or previous chapter. LTR only.',
      },
    },
  },
} satisfies Meta<typeof MediaScrubber>;

export default meta;

/** Use to seek through a recorded session, such as replaying an incident walkthrough by chapter. */
export const Basic: StoryFn<typeof meta> = () => {
  const [time, setTime] = useState(95);
  const handleValueChange = (value: number) => setTime(value);
  return (
    <div className='flex max-w-640 flex-col gap-12 pt-40'>
      <p className='text-sm font-medium' id='replay-label'>
        Incident replay
      </p>
      <MediaScrubber
        aria-labelledby='replay-label'
        duration={1260}
        value={time}
        onValueChange={handleValueChange}
        data-testid='media-scrubber'
      >
        <MediaScrubberTrack>
          <MediaScrubberRange />
        </MediaScrubberTrack>
        <MediaScrubberChapter start={0} label='Detection' />
        <MediaScrubberChapter start={240} label='Triage' />
        <MediaScrubberChapter start={610} label='Mitigation' />
        <MediaScrubberChapter start={980} label='Postmortem' />
        <MediaScrubberThumb />
        <MediaScrubberPreview />
      </MediaScrubber>
      <p className='text-sm text-text-secondary' data-testid='media-scrubber--summary'>
        {formatTime(time)} / {formatTime(1260)}
      </p>
    </div>
  );
};

/** With no chapters the bar is a plain time slider; the preview shows the time alone. */
export const NoChapters: StoryFn<typeof meta> = () => (
  <div className='max-w-640 pt-40'>
    <MediaScrubber aria-label='Seek' duration={300} defaultValue={42} data-testid='media-scrubber'>
      <MediaScrubberTrack>
        <MediaScrubberRange />
      </MediaScrubberTrack>
      <MediaScrubberThumb />
      <MediaScrubberPreview />
    </MediaScrubber>
  </div>
);

/** `step` and `largeStep` set what the keys move by, in seconds; here 1 s and 10 s over an hour. */
export const CustomSteps: StoryFn<typeof meta> = () => (
  <div className='max-w-640 pt-40'>
    <MediaScrubber
      aria-label='Seek'
      duration={3725}
      defaultValue={1800}
      step={1}
      largeStep={10}
      data-testid='media-scrubber'
    >
      <MediaScrubberTrack>
        <MediaScrubberRange />
      </MediaScrubberTrack>
      <MediaScrubberChapter start={0} label='Opening' />
      <MediaScrubberChapter start={1500} label='Q&A' />
      <MediaScrubberThumb />
      <MediaScrubberPreview />
    </MediaScrubber>
  </div>
);

/** `disabled` shows the position but takes no input and no tab stop. */
export const Disabled: StoryFn<typeof meta> = () => (
  <div className='max-w-640 pt-40'>
    <MediaScrubber
      aria-label='Seek'
      duration={600}
      defaultValue={200}
      disabled
      data-testid='media-scrubber'
    >
      <MediaScrubberTrack>
        <MediaScrubberRange />
      </MediaScrubberTrack>
      <MediaScrubberChapter start={0} label='Intro' />
      <MediaScrubberChapter start={120} label='Setup' />
      <MediaScrubberThumb />
      <MediaScrubberPreview />
    </MediaScrubber>
  </div>
);
