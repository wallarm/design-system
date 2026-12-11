import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  MeterIndicator,
  MeterLabel,
  MeterRoot,
  MeterTrack,
  MeterValue,
} from '@wallarm-org/behaviors/react';
import { progressIndicatorPartRecipe, progressTrackRecipe } from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/Meter',
  component: MeterRoot,
} satisfies Meta<typeof MeterRoot>;

export default meta;

// The DS Progress look on a reading: the same rail and fill recipes.
const root = 'flex w-320 flex-col gap-6';
const head = 'flex items-center justify-between';
const labelText = 'text-sm font-medium text-text-primary';
const valueText = 'text-xs font-medium tabular-nums text-text-secondary';
const diskFormat = { style: 'unit', unit: 'gigabyte' } as const;

/** Disk usage as a meter. Screen readers read "Data disk, meter, 70%". */
export const Basic: StoryFn<typeof meta> = () => (
  <MeterRoot value={70} data-testid='meter-basic' className={root}>
    <div className={head}>
      <MeterLabel className={labelText}>Data disk</MeterLabel>
      <MeterValue className={valueText} />
    </div>
    <MeterTrack className={progressTrackRecipe({ size: 'sm', color: 'brand' })}>
      <MeterIndicator className={progressIndicatorPartRecipe({ size: 'sm', color: 'brand' })} />
    </MeterTrack>
  </MeterRoot>
);

/** A unit `format` reads the value itself: "448 GB", not a percent. The red color is the story's choice for a nearly full disk. */
export const Units: StoryFn<typeof meta> = () => (
  <MeterRoot
    value={448}
    max={512}
    format={diskFormat}
    locale='en-US'
    data-testid='meter-units'
    className={root}
  >
    <div className={head}>
      <MeterLabel className={labelText}>Log storage</MeterLabel>
      <MeterValue className={valueText} />
    </div>
    <MeterTrack className={progressTrackRecipe({ size: 'sm', color: 'red' })}>
      <MeterIndicator className={progressIndicatorPartRecipe({ size: 'sm', color: 'red' })} />
    </MeterTrack>
  </MeterRoot>
);
