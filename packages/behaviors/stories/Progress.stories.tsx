import { useEffect, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  ProgressIndicator,
  ProgressLabel,
  ProgressRoot,
  ProgressTrack,
  ProgressValue,
} from '@wallarm-org/behaviors/react';

const meta = {
  title: 'Behaviors/Primitives/Progress',
  component: ProgressRoot,
} satisfies Meta<typeof ProgressRoot>;

export default meta;

/** A bar named by its label. Screen readers read "Uploading logs, progress bar, 40%". */
export const Basic: StoryFn<typeof meta> = () => (
  <ProgressRoot value={40} data-testid='progress'>
    <ProgressLabel>Uploading logs</ProgressLabel>
    <div>
      <ProgressTrack>
        <ProgressIndicator />
      </ProgressTrack>
      <ProgressValue />
    </div>
  </ProgressRoot>
);

/** No `value` (or `null`) is indeterminate: the fill sweeps, every part has `data-indeterminate`, and there is no `aria-valuenow`. */
export const Indeterminate: StoryFn<typeof meta> = () => (
  <ProgressRoot value={null} data-testid='progress'>
    <ProgressLabel>Connecting to the node</ProgressLabel>
    <ProgressTrack>
      <ProgressIndicator />
    </ProgressTrack>
  </ProgressRoot>
);

const countLabel = (value: number | null) => `${value ?? 0} of 12 files`;
const filesFormat = (value: number) => `${value} / 12`;

/** Press Add a file: the bar fills and reads "4 / 12", and screen readers hear "4 of 12 files". At 12 it is complete (`data-complete`). */
export const ValueLabel: StoryFn<typeof meta> = () => {
  const [files, setFiles] = useState(3);

  const handleAdd = () => setFiles(count => Math.min(count + 1, 12));
  const handleReset = () => setFiles(0);

  return (
    <>
      <ProgressRoot
        value={files}
        max={12}
        format={filesFormat}
        getValueLabel={countLabel}
        data-testid='progress'
      >
        <ProgressLabel>Uploaded files</ProgressLabel>
        <div>
          <ProgressTrack>
            <ProgressIndicator />
          </ProgressTrack>
          <ProgressValue />
        </div>
      </ProgressRoot>
      <div>
        <button type='button' onClick={handleAdd}>
          Add a file
        </button>
        <button type='button' onClick={handleReset}>
          Reset
        </button>
      </div>
    </>
  );
};

/**
 * Press Start scan: the bar is indeterminate while it connects, then fills a step a second, and
 * the value is a polite live region (`live`), so a screen reader hears each step without moving
 * focus. `aria-label` holds the value and `valueText={false}` leaves `aria-valuetext` off, the
 * markup of the DS Progress.
 */
export const LiveValue: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<number | null>(0);
  const [running, setRunning] = useState(false);

  // Stands in for the scan's own progress events.
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(
      () => setValue(current => (current === null ? 0 : Math.min(current + 20, 100))),
      1000,
    );
    return () => clearInterval(timer);
  }, [running]);

  const handleStart = () => {
    setValue(null);
    setRunning(true);
  };

  return (
    <>
      <ProgressRoot
        value={value}
        aria-label={value === null ? 'Scan, connecting' : `Scan, ${value}%`}
        valueText={false}
        data-testid='progress'
      >
        <ProgressTrack>
          <ProgressIndicator />
        </ProgressTrack>
        <ProgressValue live />
      </ProgressRoot>
      <button type='button' onClick={handleStart}>
        Start scan
      </button>
    </>
  );
};
