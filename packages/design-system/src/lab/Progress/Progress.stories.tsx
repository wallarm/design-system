import type { FC } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import * as ArkStories from '../../components/Progress/Progress.stories';
import { VStack } from '../../components/Stack';
import { Progress, ProgressColorEnum, type ProgressProps } from './index';

const DESCRIPTION = [
  'The lab Progress (plain elements, no primitive: R123) above, the DS `Progress` story (Ark) below.',
  'Same markup, classes and ARIA: `role=progressbar` on the track, named by its value text ("70%", "loading..."), the label a sibling span. Zag value rules: no `value` is the midpoint, the percent is unclamped, `complete` only at exactly `max`, `en-US` percent text.',
  'Not copied: the mount throw on an out-of-range value (OB-1) and `data-value="NaN"` (OB-7). The width comes from `--progress-value` and the indeterminate sweep from lab classes on the global keyframes. Dropped Zag markup: `id`, `dir`, `data-max`, `--percent`, `data-scope`/`data-part`. Rest props land on the root (new).',
].join(' ');

const meta = {
  title: 'Behaviors Lab/Components/Progress',
  component: Progress,
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
  argTypes: {
    value: { control: { type: 'number', min: 1 } },
    min: { control: { type: 'number' } },
    max: { control: { type: 'number', min: 1 } },
    size: { control: 'select', options: ['xs', 'sm', 'md', 'lg'] },
    color: { control: 'select', options: Object.values(ProgressColorEnum) },
    showLabel: { control: 'boolean' },
  },
} satisfies Meta<typeof Progress>;

export default meta;

// The Ark stories, rendered as components next to the lab version.
const Ark = ArkStories as unknown as Record<
  Exclude<keyof typeof ArkStories, 'default'>,
  FC<Partial<ProgressProps>>
>;

const label = 'text-xs text-text-secondary mb-8';

export const Basic: StoryFn<ProgressProps> = args => (
  <VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='w-280'>
        <Progress data-testid='progress' {...args} />
      </div>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.Basic {...args} />
    </div>
  </VStack>
);

Basic.args = { ...ArkStories.Basic.args };

const sizeRows = [
  { size: 'xs', label: 'xs (default)', value: 20 },
  { size: 'sm', label: 'sm', value: 40 },
  { size: 'md', label: 'md', value: 60 },
  { size: 'lg', label: 'lg', value: 80 },
] as const;

const renderSizeRow = ({ size, label: text, value }: (typeof sizeRows)[number]) => (
  <div key={size} className='flex items-center gap-16'>
    <span className='sb-annotation w-[112px] shrink-0'>{text}</span>
    <Progress value={value} size={size} className='flex-1' data-testid={`progress-${size}`} />
  </div>
);

export const Sizes: StoryFn<typeof meta> = () => (
  <VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='flex w-[360px] flex-col gap-16'>{sizeRows.map(renderSizeRow)}</div>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.Sizes />
    </div>
  </VStack>
);

export const WithLabel: StoryFn<typeof meta> = () => (
  <VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='w-280'>
        <VStack>
          <Progress value={20} showLabel data-testid='progress-xs' />
          <Progress value={40} showLabel size='sm' data-testid='progress-sm' />
          <Progress value={60} showLabel size='md' data-testid='progress-md' />
          <Progress value={80} showLabel size='lg' data-testid='progress-lg' />
        </VStack>
      </div>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.WithLabel />
    </div>
  </VStack>
);

const colorEntries = Object.entries(ProgressColorEnum);

const renderColorRow = ([key, color]: (typeof colorEntries)[number], index: number) => (
  <div key={color} className='flex items-center gap-16'>
    <span className='sb-annotation w-[112px] shrink-0'>{key}</span>
    <Progress
      value={index + 1}
      max={colorEntries.length}
      color={color}
      size='sm'
      className='flex-1'
      data-testid={`progress-${color}`}
    />
  </div>
);

export const Colors: StoryFn<typeof meta> = () => (
  <VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='flex w-[360px] flex-col gap-16'>{colorEntries.map(renderColorRow)}</div>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.Colors />
    </div>
  </VStack>
);

export const Indeterminate: StoryFn<typeof meta> = () => (
  <VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='w-280'>
        <Progress value={null} data-testid='progress' />
      </div>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.Indeterminate />
    </div>
  </VStack>
);

// Probe-only: the recon §2 edge values, lab and DS side by side. The DS half throws at mount on
// 150 and -5 (OB-1); the lab half does not.
const edgeRows: { id: string; props: Partial<ProgressProps> }[] = [
  { id: 'none', props: {} },
  { id: '0', props: { value: 0 } },
  { id: '20', props: { value: 20 } },
  { id: '33', props: { value: 100 / 3 } },
  { id: '70', props: { value: 70 } },
  { id: '99995', props: { value: 99.995 } },
  { id: '100', props: { value: 100 } },
  { id: 'range', props: { value: 30, min: 20, max: 40 } },
  { id: 'minmax', props: { value: 20, min: 20, max: 20 } },
  { id: '150', props: { value: 150 } },
  { id: 'neg5', props: { value: -5 } },
  { id: 'nan', props: { value: Number.NaN } },
];

const renderLabRow = ({ id, props }: (typeof edgeRows)[number]) => (
  <Progress key={id} {...props} showLabel data-testid={`lab-${id}`} />
);

const renderDsRow = ({ id, props }: (typeof edgeRows)[number]) => (
  <Ark.Basic key={id} {...props} showLabel data-testid={`ds-${id}`} />
);

export const Values: StoryFn<typeof meta> = () => (
  <div className='flex w-[600px] gap-32'>
    <div data-testid='lab' className='flex w-280 flex-col gap-16'>
      <p className={label}>Lab</p>
      {edgeRows.map(renderLabRow)}
    </div>
    <div data-testid='ark' className='flex w-280 flex-col gap-16'>
      <p className={label}>Ark</p>
      {edgeRows.map(renderDsRow)}
    </div>
  </div>
);
