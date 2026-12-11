import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  MeterIndicator,
  MeterLabel,
  MeterRoot,
  MeterTrack,
  MeterValue,
} from '@wallarm-org/behaviors/react';

const meta = {
  title: 'Behaviors/Primitives/Meter',
  component: MeterRoot,
} satisfies Meta<typeof MeterRoot>;

export default meta;

// A decimal format reads the value itself; `de-DE` groups thousands with a dot.
const megabytes = { maximumFractionDigits: 0 };
const gigabytes = (value: number) => `${value} GB`;

/** Disk usage as a meter. Screen readers read "Data disk, meter, 70%". */
export const Basic: StoryFn<typeof meta> = () => (
  <MeterRoot value={70} data-testid='meter'>
    <div>
      <MeterLabel>Data disk</MeterLabel>
      <MeterValue />
    </div>
    <MeterTrack>
      <MeterIndicator />
    </MeterTrack>
  </MeterRoot>
);

/** A format that isn't a percent reads the value itself: "4.480", not 88%. `locale='de-DE'` formats it in German, whatever the page's language. */
export const Units: StoryFn<typeof meta> = () => (
  <MeterRoot value={4480} max={5120} format={megabytes} locale='de-DE' data-testid='meter'>
    <div>
      <MeterLabel>Log storage, MB</MeterLabel>
      <MeterValue />
    </div>
    <MeterTrack>
      <MeterIndicator />
    </MeterTrack>
  </MeterRoot>
);

const requestsFormat = (value: number) => `${value} / 1000`;
const requestsLabel = (value: number | null) => `${value ?? 0} of 1000 requests`;

/** The bar shows "750 / 1000"; screen readers hear "750 of 1000 requests" from `getValueLabel`. */
export const ValueLabel: StoryFn<typeof meta> = () => (
  <MeterRoot
    value={750}
    max={1000}
    format={requestsFormat}
    getValueLabel={requestsLabel}
    data-testid='meter'
  >
    <div>
      <MeterLabel>Rate limit used</MeterLabel>
      <MeterValue />
    </div>
    <MeterTrack>
      <MeterIndicator />
    </MeterTrack>
  </MeterRoot>
);

/**
 * Bounds of 20 and 80. The first reading, 95, is past `max`: the fill is full and screen readers
 * hear 100%. The second, 10, is under `min`: the fill is empty. The state keeps both as given.
 */
export const Bounds: StoryFn<typeof meta> = () => (
  <>
    <MeterRoot value={95} min={20} max={80} data-testid='meter-over'>
      <div>
        <MeterLabel>CPU over the limit</MeterLabel>
        <MeterValue />
      </div>
      <MeterTrack>
        <MeterIndicator />
      </MeterTrack>
    </MeterRoot>
    <MeterRoot value={10} min={20} max={80} data-testid='meter-under'>
      <div>
        <MeterLabel>CPU under the floor</MeterLabel>
        <MeterValue />
      </div>
      <MeterTrack>
        <MeterIndicator />
      </MeterTrack>
    </MeterRoot>
  </>
);

/** No `MeterLabel`: an `aria-label` that already holds the value names the meter, and `valueText={false}` leaves `aria-valuetext` off, so the value isn't read twice. */
export const AriaLabel: StoryFn<typeof meta> = () => (
  <MeterRoot value={30} aria-label='Memory, 30%' valueText={false} data-testid='meter'>
    <MeterTrack>
      <MeterIndicator />
    </MeterTrack>
  </MeterRoot>
);

/** Press Write 64 GB: the reading grows and the fill follows, up to the disk's 512 GB. Press Clean up to empty it. */
export const LiveReading: StoryFn<typeof meta> = () => {
  const [used, setUsed] = useState(192);

  const handleWrite = () => setUsed(value => Math.min(value + 64, 512));
  const handleClean = () => setUsed(0);

  return (
    <>
      <MeterRoot value={used} max={512} format={gigabytes} data-testid='meter'>
        <div>
          <MeterLabel>Scratch disk</MeterLabel>
          <MeterValue />
        </div>
        <MeterTrack>
          <MeterIndicator />
        </MeterTrack>
      </MeterRoot>
      <div>
        <button type='button' onClick={handleWrite}>
          Write 64 GB
        </button>
        <button type='button' onClick={handleClean}>
          Clean up
        </button>
      </div>
    </>
  );
};
