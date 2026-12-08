import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  ProgressIndicator,
  ProgressLabel,
  ProgressRoot,
  ProgressTrack,
  ProgressValue,
} from '@wallarm-org/behaviors/react';
import {
  buttonBaseRecipe,
  buttonRecipe,
  cn,
  progressIndicatorPartRecipe,
  progressTrackRecipe,
} from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/Progress',
  component: ProgressRoot,
} satisfies Meta<typeof ProgressRoot>;

export default meta;

// The DS Progress look: a rail and a fill from the recipes, the value text beside the bar.
const root = 'flex w-320 flex-col gap-6';
const row = 'flex items-center gap-8';
const track = progressTrackRecipe({ size: 'sm', color: 'brand' });
const indicator = progressIndicatorPartRecipe({ size: 'sm', color: 'brand' });
const labelText = 'text-sm font-medium text-text-primary';
const valueText = 'shrink-0 text-xs font-medium tabular-nums text-text-secondary';
const button = cn(
  buttonBaseRecipe({ size: 'small' }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);

/** A bar named by its label. Screen readers read "Uploading logs, progress bar, 40%". */
export const Basic: StoryFn<typeof meta> = () => (
  <ProgressRoot value={40} data-testid='progress-basic' className={root}>
    <ProgressLabel className={labelText}>Uploading logs</ProgressLabel>
    <div className={row}>
      <ProgressTrack className={track}>
        <ProgressIndicator className={indicator} />
      </ProgressTrack>
      <ProgressValue className={valueText} />
    </div>
  </ProgressRoot>
);

/** No `value` (or `null`) is indeterminate: the fill sweeps, and there is no `aria-valuenow`. */
export const Indeterminate: StoryFn<typeof meta> = () => (
  <ProgressRoot value={null} data-testid='progress-indeterminate' className={root}>
    <ProgressLabel className={labelText}>Connecting to the node</ProgressLabel>
    <ProgressTrack className={track}>
      <ProgressIndicator className={indicator} />
    </ProgressTrack>
  </ProgressRoot>
);

const countLabel = (value: number | null) => `${value ?? 0} of 12 files`;
const filesFormat = (value: number) => `${value} / 12`;

/** Press Add a file: the bar fills and reads "4 of 12 files"; at 12 it is complete (`data-complete`). */
export const ValueLabel: StoryFn<typeof meta> = () => {
  const [files, setFiles] = useState(3);
  const handleAdd = () => setFiles(count => Math.min(count + 1, 12));
  return (
    <div className='flex flex-col items-start gap-12'>
      <ProgressRoot
        value={files}
        max={12}
        format={filesFormat}
        getValueLabel={countLabel}
        data-testid='progress-files'
        className={root}
      >
        <ProgressLabel className={labelText}>Uploaded files</ProgressLabel>
        <div className={row}>
          <ProgressTrack className={track}>
            <ProgressIndicator className={indicator} />
          </ProgressTrack>
          <ProgressValue className={valueText} />
        </div>
      </ProgressRoot>
      <button type='button' className={button} onClick={handleAdd}>
        Add a file
      </button>
    </div>
  );
};
