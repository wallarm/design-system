import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import * as DSProgress from '../../../components/Progress';
import { ProgressColorEnum } from '../../../components/Progress/constants';
import type { ProgressProps as DsProgressProps } from '../../../components/Progress/Progress';
import { VStack } from '../../../components/Stack';
import { Text } from '../../../components/Text';
import * as DS from '../../../index';
import { Progress, type ProgressProps } from './index';

const DESCRIPTION = [
  'The lab Progress (on the behaviors `progress` primitive) above, the DS `Progress` story (Ark) below.',
  'Same markup, classes and ARIA: `role=progressbar` on the track (the primitive\'s root slot), named by its value text ("70%", "loading..."), the label a sibling span (its `live` value part). Zag value rules where they are not bugs: no `value` is the midpoint, `en-US` percent text. The primitive clamps: an out-of-range value reads the nearest bound and `complete` starts at `max` (OB-3, OB-4, OB-7 fixed).',
  "Not copied: the mount throw on an out-of-range value (OB-1). The width comes inline from the primitive's indicator and the indeterminate sweep from lab classes on the global keyframes. Dropped Zag markup: `id`, `dir`, `data-max`, `--percent`, `data-scope`/`data-part`. Final API (R140): `showLabel` is `showValue` (its span is `data-slot=progress-value`), `value` is required, and every rest prop (`id`, `aria-*`, `data-*`, handlers) lands on the progressbar; `ref`, `className`, `style` and `data-testid` stay on the root. An author `aria-label` / `aria-labelledby` names the bar, and the value text then becomes its `aria-valuetext` (`Named`).",
].join(' ');

const meta = {
  title: 'Behaviors/Components/Progress',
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
    showValue: { control: 'boolean' },
  },
} satisfies Meta<typeof Progress>;

export default meta;

const label = 'text-xs text-text-secondary mb-8';

export const Basic: StoryFn<ProgressProps> = ({ showValue, ...args }) => (
  <DS.VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='w-280'>
        <Progress data-testid='progress' showValue={showValue} {...args} />
      </div>
    </div>
    {/* DS: Basic (from components/Progress/Progress.stories.tsx) with {...args} showLabel={showValue} */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='w-280'>
        <DS.Progress {...args} showLabel={showValue} />
      </div>
    </div>
  </DS.VStack>
);

// The DS Basic story's args (components/Progress/Progress.stories.tsx).
const DS_BASIC_ARGS: Partial<DsProgressProps> = {
  value: 70,
  min: 0,
  max: 100,
  size: 'xs',
  color: 'brand',
  showLabel: false,
};
const { showLabel: dsShowLabel, ...dsBasicArgs } = DS_BASIC_ARGS;
Basic.args = { ...dsBasicArgs, value: dsBasicArgs.value ?? 70, showValue: dsShowLabel };

const sizeRows = [
  { size: 'xs', label: 'xs (default)', value: 20 },
  { size: 'sm', label: 'sm', value: 40 },
  { size: 'md', label: 'md', value: 60 },
  { size: 'lg', label: 'lg', value: 80 },
] as const;
export const Sizes: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='flex w-[360px] flex-col gap-16'>
        {sizeRows.map(({ size, label: text, value }: (typeof sizeRows)[number]) => (
          <div key={size} className='flex items-center gap-16'>
            <span className='sb-annotation w-[112px] shrink-0'>{text}</span>
            <Progress
              value={value}
              size={size}
              className='flex-1'
              data-testid={`progress-${size}`}
            />
          </div>
        ))}
      </div>
    </div>
    {/* DS: Sizes (from components/Progress/Progress.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='flex w-[360px] flex-col gap-16'>
        {sizeRows.map(({ size, label, value }) => (
          <div key={size} className='flex items-center gap-16'>
            <span className='sb-annotation w-[112px] shrink-0'>{label}</span>
            <DS.Progress value={value} size={size} className='flex-1' />
          </div>
        ))}
      </div>
    </div>
  </DS.VStack>
);

export const WithLabel: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='w-280'>
        <VStack>
          <Progress value={20} showValue data-testid='progress-xs' />
          <Progress value={40} showValue size='sm' data-testid='progress-sm' />
          <Progress value={60} showValue size='md' data-testid='progress-md' />
          <Progress value={80} showValue size='lg' data-testid='progress-lg' />
        </VStack>
      </div>
    </div>
    {/* DS: WithLabel (from components/Progress/Progress.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='w-280'>
        <DS.VStack>
          <DS.Progress value={20} showLabel />
          <DS.Progress value={40} showLabel size='sm' />
          <DS.Progress value={60} showLabel size='md' />
          <DS.Progress value={80} showLabel size='lg' />
        </DS.VStack>
      </div>
    </div>
  </DS.VStack>
);

const colorEntries = Object.entries(ProgressColorEnum);
export const Colors: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='flex w-[360px] flex-col gap-16'>
        {colorEntries.map(([key, color]: (typeof colorEntries)[number], index: number) => (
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
        ))}
      </div>
    </div>
    {/* DS: Colors (from components/Progress/Progress.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='flex w-[360px] flex-col gap-16'>
        {Object.entries(DSProgress.ProgressColorEnum).map(([key, color], index) => (
          <div key={color} className='flex items-center gap-16'>
            <span className='sb-annotation w-[112px] shrink-0'>{key}</span>
            <DS.Progress
              value={index + 1}
              max={Object.entries(DSProgress.ProgressColorEnum).length}
              color={color}
              size='sm'
              className='flex-1'
            />
          </div>
        ))}
      </div>
    </div>
  </DS.VStack>
);

export const Indeterminate: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='w-280'>
        <Progress value={null} data-testid='progress' />
      </div>
    </div>
    {/* DS: Indeterminate (from components/Progress/Progress.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='w-280'>
        <DS.Progress value={null} />
      </div>
    </div>
  </DS.VStack>
);

// Probe-only: the recon §2 edge values, lab and DS side by side. The DS half throws at mount on
// 150 and -5 (OB-1); the lab half does not.
// `value` is required in the type; the 'none' row checks the runtime midpoint (OB-5).
const edgeRows: { id: string; props: { value?: number; min?: number; max?: number } }[] = [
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
// A row's props as an untyped caller passes them: the 'none' row has no `value` at all.
const labProps = ({ value, ...rest }: (typeof edgeRows)[number]['props']): ProgressProps => {
  const props: ProgressProps = { ...rest, value: value ?? null };
  if (value === undefined) Reflect.deleteProperty(props, 'value');
  return props;
};
export const Values: StoryFn<typeof meta> = () => (
  <div className='flex w-[600px] gap-32'>
    <div data-testid='lab' className='flex w-280 flex-col gap-16'>
      <p className={label}>Lab</p>
      {edgeRows.map(({ id, props }: (typeof edgeRows)[number]) => (
        <Progress key={id} {...labProps(props)} showValue data-testid={`lab-${id}`} />
      ))}
    </div>
    <div data-testid='ds' className='flex w-280 flex-col gap-16'>
      <p className={label}>DS</p>
      {edgeRows.map(({ id, props }: (typeof edgeRows)[number]) => (
        // DS half by hand: the DS Basic story (components/Progress/Progress.stories.tsx) for each row
        <div key={id} className='w-280'>
          <DS.Progress {...props} showLabel data-testid={`ds-${id}`} />
        </div>
      ))}
    </div>
  </div>
);

// Lab-only (additive): a visible label names the bar through aria-labelledby, so the value text
// becomes its aria-valuetext ("Data disk, 70%"); rest props such as data-analytics-id land on it.
export const Named: StoryFn<typeof meta> = () => (
  <div className='flex w-280 flex-col gap-8'>
    <Text id='disk-label' size='sm'>
      Data disk
    </Text>
    <Progress
      value={70}
      showValue
      aria-labelledby='disk-label'
      data-analytics-id='disk-usage'
      data-testid='progress'
    />
  </div>
);
