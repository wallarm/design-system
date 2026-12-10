import { type FC, Fragment } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import * as DsFormatNumberStories from '../../../components/FormatNumber/FormatNumber.stories';
import { VStack } from '../../../components/Stack';
import { FormatNumber, type FormatNumberProps } from './index';

const DESCRIPTION = [
  'The lab FormatNumber (the DS file on the lab Tooltip) above, the DS `FormatNumber` story below, in the same state.',
  'Same props, markup and text as DS: only the tooltip under the dashed underline and the `null` dash is the lab one.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/FormatNumber',
  component: FormatNumber,
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
  argTypes: {
    type: { control: 'select', options: ['decimal', 'percent', 'byte'] },
    notation: { control: 'radio', options: ['compact', 'standard'] },
    decimals: { control: 'number' },
  },
  args: {
    value: 12345,
    type: 'decimal',
    notation: 'compact',
  },
} satisfies Meta<typeof FormatNumber>;

export default meta;

type Story = StoryFn<typeof meta>;

// The DS stories, rendered as components below the lab version.
const Ds = DsFormatNumberStories as unknown as Record<
  Exclude<keyof typeof DsFormatNumberStories, 'default'>,
  FC
>;

const label = 'text-xs text-text-secondary mb-8';

type Row = [string, FormatNumberProps];

const COMPACT_VALUES = [0, 5, 42, 999, 1_000, 12_042, 59_614, 999_499, 999_500, 1_400_000_000_000];

const COMPACT: Row[] = COMPACT_VALUES.map(value => [value.toLocaleString('en-US'), { value }]);
const STANDARD: Row[] = COMPACT_VALUES.map(value => [
  value.toLocaleString('en-US'),
  { value, notation: 'standard' },
]);
const WITH_UNIT: Row[] = [
  ['42', { value: 42, unit: 'requests' }],
  ['12,042', { value: 12_042, unit: 'requests' }],
  ['59,614,283', { value: 59_614_283, unit: 'errors' }],
  ['500 (standard)', { value: 500, unit: 'requests', notation: 'standard' }],
];
const PERCENT: Row[] = [
  ['0%', { value: 0, type: 'percent' }],
  ['0.02% (decimals=0)', { value: 0.02, type: 'percent' }],
  ['0.02% (decimals=1)', { value: 0.02, type: 'percent', decimals: 1 }],
  ['25.5%', { value: 25.5, type: 'percent', decimals: 1 }],
  ['50%', { value: 50, type: 'percent' }],
  ['99.97% (decimals=0)', { value: 99.97, type: 'percent' }],
  ['99.97% (decimals=1)', { value: 99.97, type: 'percent', decimals: 1 }],
  ['100%', { value: 100, type: 'percent' }],
];
const BYTES: Row[] = [
  ['512 (compact)', { value: 512, type: 'byte' }],
  ['3,400 (compact)', { value: 3_400, type: 'byte' }],
  ['12,700,000 (compact)', { value: 12_700_000, type: 'byte' }],
  ['2,345,678,901 (compact)', { value: 2_345_678_901, type: 'byte' }],
  ['1,100,000,000,000 (compact)', { value: 1_100_000_000_000, type: 'byte' }],
  ['12,700,000 (standard)', { value: 12_700_000, type: 'byte', notation: 'standard' }],
];
const NO_TOOLTIP: Row[] = [
  ['12,042 (decimal)', { value: 12_042, tooltip: false }],
  ['59,614,283 (decimal)', { value: 59_614_283, tooltip: false }],
  ['12,042 with unit', { value: 12_042, unit: 'requests', tooltip: false }],
  ['12,700,000 (byte)', { value: 12_700_000, type: 'byte', tooltip: false }],
];
const NEGATIVE: Row[] = [
  ['-42', { value: -42 }],
  ['-12,042', { value: -12_042 }],
  ['-59,614,283', { value: -59_614_283 }],
];
const NULL_VALUES: Row[] = [
  ['null', { value: null }],
  ['undefined', { value: undefined }],
];
const SPECIAL: Row[] = [
  ['0', { value: 0 }],
  ['NaN', { value: Number.NaN }],
  ['Infinity', { value: Number.POSITIVE_INFINITY }],
];

export const Compact: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='grid grid-cols-[1fr_1fr] items-center gap-x-16 gap-y-12'>
        {COMPACT.map(([name, props]) => (
          <Fragment key={name}>
            <span className='sb-annotation text-right'>{name}</span>
            <FormatNumber {...props} />
          </Fragment>
        ))}
      </div>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Compact />
    </div>
  </VStack>
);

export const Standard: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='grid grid-cols-[1fr_1fr] items-center gap-x-16 gap-y-12'>
        {STANDARD.map(([name, props]) => (
          <Fragment key={name}>
            <span className='sb-annotation text-right'>{name}</span>
            <FormatNumber {...props} />
          </Fragment>
        ))}
      </div>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Standard />
    </div>
  </VStack>
);

export const WithUnit: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='grid grid-cols-[1fr_1fr] items-center gap-x-16 gap-y-12'>
        {WITH_UNIT.map(([name, props]) => (
          <Fragment key={name}>
            <span className='sb-annotation text-right'>{name}</span>
            <FormatNumber {...props} />
          </Fragment>
        ))}
      </div>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.WithUnit />
    </div>
  </VStack>
);

export const Percent: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='grid grid-cols-[1fr_1fr] items-center gap-x-16 gap-y-12'>
        {PERCENT.map(([name, props]) => (
          <Fragment key={name}>
            <span className='sb-annotation text-right'>{name}</span>
            <FormatNumber {...props} />
          </Fragment>
        ))}
      </div>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Percent />
    </div>
  </VStack>
);

export const Bytes: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='grid grid-cols-[1fr_1fr] items-center gap-x-16 gap-y-12'>
        {BYTES.map(([name, props]) => (
          <Fragment key={name}>
            <span className='sb-annotation text-right'>{name}</span>
            <FormatNumber {...props} />
          </Fragment>
        ))}
      </div>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Bytes />
    </div>
  </VStack>
);

export const NoTooltip: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='grid grid-cols-[1fr_1fr] items-center gap-x-16 gap-y-12'>
        {NO_TOOLTIP.map(([name, props]) => (
          <Fragment key={name}>
            <span className='sb-annotation text-right'>{name}</span>
            <FormatNumber {...props} />
          </Fragment>
        ))}
      </div>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.NoTooltip />
    </div>
  </VStack>
);

export const NegativeValues: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='grid grid-cols-[1fr_1fr] items-center gap-x-16 gap-y-12'>
        {NEGATIVE.map(([name, props]) => (
          <Fragment key={name}>
            <span className='sb-annotation text-right'>{name}</span>
            <FormatNumber {...props} />
          </Fragment>
        ))}
      </div>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.NegativeValues />
    </div>
  </VStack>
);

export const NullValue: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='grid grid-cols-[1fr_1fr] items-center gap-x-16 gap-y-12'>
        {NULL_VALUES.map(([name, props]) => (
          <Fragment key={name}>
            <span className='sb-annotation text-right'>{name}</span>
            <FormatNumber {...props} />
          </Fragment>
        ))}
      </div>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.NullValue />
    </div>
  </VStack>
);

export const SpecialValues: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='grid grid-cols-[1fr_1fr] items-center gap-x-16 gap-y-12'>
        {SPECIAL.map(([name, props]) => (
          <Fragment key={name}>
            <span className='sb-annotation text-right'>{name}</span>
            <FormatNumber {...props} />
          </Fragment>
        ))}
      </div>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.SpecialValues />
    </div>
  </VStack>
);

export const InheritTypography: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='font-sans-display text-xl font-medium text-text-primary'>
        <FormatNumber value={12_042} typography='inherit' />
      </div>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.InheritTypography />
    </div>
  </VStack>
);
