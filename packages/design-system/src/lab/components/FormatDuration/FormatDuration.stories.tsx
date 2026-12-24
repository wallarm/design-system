import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { VStack } from '../../../components/Stack';
import * as DS from '../../../index';
import { FormatDuration } from './index';

const DESCRIPTION = [
  'The lab FormatDuration (DS `FormatDuration` on the lab Tooltip) above, the DS story below, in the same state.',
  'Same props, markup, text and formatter (`utils/formatDuration`); lab test ids carry a `lab-` prefix.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/FormatDuration',
  component: FormatDuration,
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
  args: {
    value: 5_400_000,
  },
} satisfies Meta<typeof FormatDuration>;

export default meta;

type Story = StoryFn<typeof meta>;

const label = 'text-xs text-text-secondary mb-8';
const grid = 'grid grid-cols-[1fr_1fr] items-center gap-x-16 gap-y-12';

export const Units: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className={grid}>
        <span className='sb-annotation text-right'>0</span>
        <FormatDuration value={0} data-testid='lab-duration-zero' />

        <span className='sb-annotation text-right'>300</span>
        <FormatDuration value={300} data-testid='lab-duration-sub-second' />

        <span className='sb-annotation text-right'>45,000</span>
        <FormatDuration value={45_000} data-testid='lab-duration-seconds' />

        <span className='sb-annotation text-right'>1,823,000</span>
        <FormatDuration value={1_823_000} data-testid='lab-duration-minutes' />

        <span className='sb-annotation text-right'>3,600,000</span>
        <FormatDuration value={3_600_000} data-testid='lab-duration-hour' />

        <span className='sb-annotation text-right'>5,400,000</span>
        <FormatDuration value={5_400_000} data-testid='lab-duration-hours' />

        <span className='sb-annotation text-right'>184,500,000</span>
        <FormatDuration value={184_500_000} data-testid='lab-duration-days' />
      </div>
    </div>
    {/* DS: Units (from components/FormatDuration/FormatDuration.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='grid grid-cols-[1fr_1fr] items-center gap-x-16 gap-y-12'>
        <span className='sb-annotation text-right'>0</span>
        <DS.FormatDuration value={0} data-testid='duration-zero' />
        <span className='sb-annotation text-right'>300</span>
        <DS.FormatDuration value={300} data-testid='duration-sub-second' />
        <span className='sb-annotation text-right'>45,000</span>
        <DS.FormatDuration value={45_000} data-testid='duration-seconds' />
        <span className='sb-annotation text-right'>1,823,000</span>
        <DS.FormatDuration value={1_823_000} data-testid='duration-minutes' />
        <span className='sb-annotation text-right'>3,600,000</span>
        <DS.FormatDuration value={3_600_000} data-testid='duration-hour' />
        <span className='sb-annotation text-right'>5,400,000</span>
        <DS.FormatDuration value={5_400_000} data-testid='duration-hours' />
        <span className='sb-annotation text-right'>184,500,000</span>
        <DS.FormatDuration value={184_500_000} data-testid='duration-days' />
      </div>
    </div>
  </DS.VStack>
);

export const Truncated: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className={grid}>
        <span className='sb-annotation text-right'>1h 4m 30s</span>
        <FormatDuration value={3_870_000} data-testid='lab-duration-truncated' />

        <span className='sb-annotation text-right'>2d 3h 15m</span>
        <FormatDuration value={184_500_000} data-testid='lab-duration-truncated-days' />

        <span className='sb-annotation text-right'>1h 4m 30s (tooltip=false)</span>
        <FormatDuration value={3_870_000} tooltip={false} data-testid='lab-duration-no-tooltip' />
      </div>
    </div>
    {/* DS: Truncated (from components/FormatDuration/FormatDuration.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='grid grid-cols-[1fr_1fr] items-center gap-x-16 gap-y-12'>
        <span className='sb-annotation text-right'>1h 4m 30s</span>
        <DS.FormatDuration value={3_870_000} data-testid='duration-truncated' />
        <span className='sb-annotation text-right'>2d 3h 15m</span>
        <DS.FormatDuration value={184_500_000} data-testid='duration-truncated-days' />
        <span className='sb-annotation text-right'>1h 4m 30s (tooltip=false)</span>
        <DS.FormatDuration value={3_870_000} tooltip={false} data-testid='duration-no-tooltip' />
      </div>
    </div>
  </DS.VStack>
);

export const IsoDuration: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className={grid}>
        <span className='sb-annotation text-right'>PT52S</span>
        <FormatDuration value='PT52S' />

        <span className='sb-annotation text-right'>PT2M13S</span>
        <FormatDuration value='PT2M13S' />

        <span className='sb-annotation text-right'>PT41.6S</span>
        <FormatDuration value='PT41.6S' />

        <span className='sb-annotation text-right'>P1DT2H</span>
        <FormatDuration value='P1DT2H' />
      </div>
    </div>
    {/* DS: IsoDuration (from components/FormatDuration/FormatDuration.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='grid grid-cols-[1fr_1fr] items-center gap-x-16 gap-y-12'>
        <span className='sb-annotation text-right'>PT52S</span>
        <DS.FormatDuration value='PT52S' />
        <span className='sb-annotation text-right'>PT2M13S</span>
        <DS.FormatDuration value='PT2M13S' />
        <span className='sb-annotation text-right'>PT41.6S</span>
        <DS.FormatDuration value='PT41.6S' />
        <span className='sb-annotation text-right'>P1DT2H</span>
        <DS.FormatDuration value='P1DT2H' />
      </div>
    </div>
  </DS.VStack>
);

export const NullValue: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className={grid}>
        <span className='sb-annotation text-right'>null</span>
        <FormatDuration value={null} data-testid='lab-duration-null' />

        <span className='sb-annotation text-right'>-1000</span>
        <FormatDuration value={-1000} />

        <span className='sb-annotation text-right'>'2 minutes'</span>
        <FormatDuration value='2 minutes' />
      </div>
    </div>
    {/* DS: NullValue (from components/FormatDuration/FormatDuration.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='grid grid-cols-[1fr_1fr] items-center gap-x-16 gap-y-12'>
        <span className='sb-annotation text-right'>null</span>
        <DS.FormatDuration value={null} data-testid='duration-null' />
        <span className='sb-annotation text-right'>-1000</span>
        <DS.FormatDuration value={-1000} />
        <span className='sb-annotation text-right'>'2 minutes'</span>
        <DS.FormatDuration value='2 minutes' />
      </div>
    </div>
  </DS.VStack>
);

export const InheritTypography: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='font-sans-display text-xl font-medium text-text-primary'>
        <FormatDuration value={1_823_000} typography='inherit' />
      </div>
    </div>
    {/* DS: InheritTypography (from components/FormatDuration/FormatDuration.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='font-sans-display text-xl font-medium text-text-primary'>
        <DS.FormatDuration value={1_823_000} typography='inherit' />
      </div>
    </div>
  </DS.VStack>
);
