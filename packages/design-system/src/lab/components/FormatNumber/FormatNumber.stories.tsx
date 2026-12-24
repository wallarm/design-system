import { Fragment } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { VStack } from '../../../components/Stack';
import * as DS from '../../../index';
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

const compactValues = [0, 5, 42, 999, 1_000, 12_042, 59_614, 999_499, 999_500, 1_400_000_000_000];

export const Compact: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: Compact (from components/FormatNumber/FormatNumber.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='grid grid-cols-[1fr_1fr] items-center gap-x-16 gap-y-12'>
        {compactValues.map(v => (
          <>
            <span key={`label-${v}`} className='sb-annotation text-right'>
              {v.toLocaleString('en-US')}
            </span>
            <DS.FormatNumber key={v} value={v} />
          </>
        ))}
      </div>
    </div>
  </DS.VStack>
);

export const Standard: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: Standard (from components/FormatNumber/FormatNumber.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='grid grid-cols-[1fr_1fr] items-center gap-x-16 gap-y-12'>
        {compactValues.map(v => (
          <>
            <span key={`label-${v}`} className='sb-annotation text-right'>
              {v.toLocaleString('en-US')}
            </span>
            <DS.FormatNumber key={v} value={v} notation='standard' />
          </>
        ))}
      </div>
    </div>
  </DS.VStack>
);

export const WithUnit: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: WithUnit (from components/FormatNumber/FormatNumber.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='grid grid-cols-[1fr_1fr] items-center gap-x-16 gap-y-12'>
        <span className='sb-annotation text-right'>42</span>
        <DS.FormatNumber value={42} unit='requests' />
        <span className='sb-annotation text-right'>12,042</span>
        <DS.FormatNumber value={12_042} unit='requests' />
        <span className='sb-annotation text-right'>59,614,283</span>
        <DS.FormatNumber value={59_614_283} unit='errors' />
        <span className='sb-annotation text-right'>500 (standard)</span>
        <DS.FormatNumber value={500} unit='requests' notation='standard' />
      </div>
    </div>
  </DS.VStack>
);

export const Percent: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: Percent (from components/FormatNumber/FormatNumber.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='grid grid-cols-[1fr_1fr] items-center gap-x-16 gap-y-12'>
        <span className='sb-annotation text-right'>0%</span>
        <DS.FormatNumber value={0} type='percent' />
        <span className='sb-annotation text-right'>0.02% (decimals=0)</span>
        <DS.FormatNumber value={0.02} type='percent' />
        <span className='sb-annotation text-right'>0.02% (decimals=1)</span>
        <DS.FormatNumber value={0.02} type='percent' decimals={1} />
        <span className='sb-annotation text-right'>25.5%</span>
        <DS.FormatNumber value={25.5} type='percent' decimals={1} />
        <span className='sb-annotation text-right'>50%</span>
        <DS.FormatNumber value={50} type='percent' />
        <span className='sb-annotation text-right'>99.97% (decimals=0)</span>
        <DS.FormatNumber value={99.97} type='percent' />
        <span className='sb-annotation text-right'>99.97% (decimals=1)</span>
        <DS.FormatNumber value={99.97} type='percent' decimals={1} />
        <span className='sb-annotation text-right'>100%</span>
        <DS.FormatNumber value={100} type='percent' />
      </div>
    </div>
  </DS.VStack>
);

export const Bytes: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: Bytes (from components/FormatNumber/FormatNumber.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='grid grid-cols-[1fr_1fr] items-center gap-x-16 gap-y-12'>
        <span className='sb-annotation text-right'>512 (compact)</span>
        <DS.FormatNumber value={512} type='byte' />
        <span className='sb-annotation text-right'>3,400 (compact)</span>
        <DS.FormatNumber value={3_400} type='byte' />
        <span className='sb-annotation text-right'>12,700,000 (compact)</span>
        <DS.FormatNumber value={12_700_000} type='byte' />
        <span className='sb-annotation text-right'>2,345,678,901 (compact)</span>
        <DS.FormatNumber value={2_345_678_901} type='byte' />
        <span className='sb-annotation text-right'>1,100,000,000,000 (compact)</span>
        <DS.FormatNumber value={1_100_000_000_000} type='byte' />
        <span className='sb-annotation text-right'>12,700,000 (standard)</span>
        <DS.FormatNumber value={12_700_000} type='byte' notation='standard' />
      </div>
    </div>
  </DS.VStack>
);

export const NoTooltip: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: NoTooltip (from components/FormatNumber/FormatNumber.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='grid grid-cols-[1fr_1fr] items-center gap-x-16 gap-y-12'>
        <span className='sb-annotation text-right'>12,042 (decimal)</span>
        <DS.FormatNumber value={12_042} tooltip={false} />
        <span className='sb-annotation text-right'>59,614,283 (decimal)</span>
        <DS.FormatNumber value={59_614_283} tooltip={false} />
        <span className='sb-annotation text-right'>12,042 with unit</span>
        <DS.FormatNumber value={12_042} unit='requests' tooltip={false} />
        <span className='sb-annotation text-right'>12,700,000 (byte)</span>
        <DS.FormatNumber value={12_700_000} type='byte' tooltip={false} />
      </div>
    </div>
  </DS.VStack>
);

export const NegativeValues: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: NegativeValues (from components/FormatNumber/FormatNumber.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='grid grid-cols-[1fr_1fr] items-center gap-x-16 gap-y-12'>
        <span className='sb-annotation text-right'>-42</span>
        <DS.FormatNumber value={-42} />
        <span className='sb-annotation text-right'>-12,042</span>
        <DS.FormatNumber value={-12_042} />
        <span className='sb-annotation text-right'>-59,614,283</span>
        <DS.FormatNumber value={-59_614_283} />
      </div>
    </div>
  </DS.VStack>
);

export const NullValue: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: NullValue (from components/FormatNumber/FormatNumber.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='grid grid-cols-[1fr_1fr] items-center gap-x-16 gap-y-12'>
        <span className='sb-annotation text-right'>null</span>
        <DS.FormatNumber value={null} />
        <span className='sb-annotation text-right'>undefined</span>
        <DS.FormatNumber value={undefined} />
      </div>
    </div>
  </DS.VStack>
);

export const SpecialValues: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: SpecialValues (from components/FormatNumber/FormatNumber.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='grid grid-cols-[1fr_1fr] items-center gap-x-16 gap-y-12'>
        <span className='sb-annotation text-right'>0</span>
        <DS.FormatNumber value={0} />
        <span className='sb-annotation text-right'>NaN</span>
        <DS.FormatNumber value={Number.NaN} />
        <span className='sb-annotation text-right'>Infinity</span>
        <DS.FormatNumber value={Number.POSITIVE_INFINITY} />
      </div>
    </div>
  </DS.VStack>
);

export const InheritTypography: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='font-sans-display text-xl font-medium text-text-primary'>
        <FormatNumber value={12_042} typography='inherit' />
      </div>
    </div>
    {/* DS: InheritTypography (from components/FormatNumber/FormatNumber.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='font-sans-display text-xl font-medium text-text-primary'>
        <DS.FormatNumber value={12_042} typography='inherit' />
      </div>
    </div>
  </DS.VStack>
);
