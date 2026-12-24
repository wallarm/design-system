import { useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { VStack } from '../../../components/Stack';
import * as DS from '../../../index';
import { Field, FieldDescription, FieldError, FieldLabel } from '../Field';
import {
  Slider,
  SliderControl,
  SliderInput,
  SliderMarks,
  type SliderProps,
  SliderThumb,
  SliderValue,
} from './index';

const DESCRIPTION = [
  'The lab Slider (behaviors `slider` primitive) above, the DS `Slider` story below, in the same state. Story args go to both halves, `invalid` as the Ark `error`; the callbacks in the Actions panel (`onValueChange`, `onValueCommit`) are logged by the lab half only.',
  'Look and behavior are meant to be the same, measured on the DS half: a thumb press drags from where it was grabbed (the 44px hit area counts), a track press jumps the closest thumb (a tie to the higher one) and drags it, thumbs never cross, keys step by `step` (Shift and Page keys by 10 steps, Home/End to the thumb’s bounds, Up/Down do nothing), one `onValueChange` per pointermove that changes the value and an `onValueCommit` on release and after every handled key. A press on a tick is a track press, and its click then lands the nearest thumb on the tick (a second end). The `WithTooltip` bubble opens only while dragging.',
  'Not copied from Ark: on a quick click (press and release) Ark’s bubble fades out at the page’s top-left corner, because it closes before it is ever placed; the lab’s fades out above the thumb.',
  'The `Field` stories use the lab `Field`, read as DS reads the DS one: a single thumb is labelled by the mounted `FieldLabel` and described by the `FieldDescription`, `invalid` on the Field gives the danger look (`error || field.invalid`, DS’s rule), and `SliderInput` takes the Field’s description, error and invalid but keeps its own id. The Slider root takes the Field’s control id, so the `FieldLabel htmlFor` names an element (Ark’s names nothing).',
  'What differs is API only: `onValueChange(value, details)` can veto with `details.cancel()`, the end callback is `onValueCommit(value, details)`, `error` is `invalid`, `getAriaValueText(value, index)`, `ref` on `SliderThumb` is the `role="slider"` node, and `thumbCollisionBehavior` is gone (thumbs stop at each other, the DS default).',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Slider',
  component: Slider,
  subcomponents: { SliderControl, SliderThumb, SliderMarks, SliderInput, SliderValue },
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
  argTypes: {
    onValueChange: { action: 'onValueChange' },
    onValueCommit: { action: 'onValueCommit' },
  },
} satisfies Meta<typeof Slider>;

export default meta;

type Story = StoryFn<SliderProps>;
// The lab args in the DS names, for the DS half: `invalid` → `error`, `getAriaValueText(value,
// index)` → Ark's `({ value, index })`. The callbacks stay with the lab half: the lab
// `onValueChange` takes the change details, which the DS one never passes.
const toDs = ({
  invalid,
  getAriaValueText,
  onValueChange: _change,
  onValueCommit: _commit,
  ...rest
}: SliderProps): DS.SliderProps => ({
  ...rest,
  ...(invalid === undefined ? {} : { error: invalid }),
  ...(getAriaValueText && {
    getAriaValueText: ({ value, index }) => getAriaValueText(value, index),
  }),
});

const label = 'text-xs text-text-secondary mb-8';
const half = 'w-380';

const TICKS = [
  { value: 0, label: '0' },
  { value: 25, label: '25' },
  { value: 50, label: '50' },
  { value: 75, label: '75' },
  { value: 100, label: '100' },
];
const LEVELS = [
  { value: 0, label: 'Low' },
  { value: 50, label: 'Medium' },
  { value: 100, label: 'High' },
];

export const Basic: Story = args => (
  <DS.VStack gap={32}>
    <div data-testid='lab' className={half}>
      <p className={label}>Lab</p>
      <Slider {...args} data-testid='slider'>
        <SliderControl>
          <SliderThumb aria-label='Value' />
        </SliderControl>
      </Slider>
    </div>
    {/* DS: Basic (from components/Slider/Slider.stories.tsx) with {...toDs(args)} */}
    <div data-testid='ds' className={half}>
      <p className={label}>DS</p>
      <DS.Slider {...toDs(args)}>
        <DS.SliderControl>
          <DS.SliderThumb aria-label='Value' />
        </DS.SliderControl>
      </DS.Slider>
    </div>
  </DS.VStack>
);

export const Range: Story = args => (
  <DS.VStack gap={32}>
    <div data-testid='lab' className={half}>
      <p className={label}>Lab</p>
      <Slider {...args} defaultValue={[20, 80]}>
        <SliderControl>
          <SliderThumb index={0} />
          <SliderThumb index={1} />
        </SliderControl>
      </Slider>
    </div>
    {/* DS: Range (from components/Slider/Slider.stories.tsx) with {...toDs(args)} */}
    <div data-testid='ds' className={half}>
      <p className={label}>DS</p>
      <DS.Slider {...toDs(args)} defaultValue={[20, 80]}>
        <DS.SliderControl>
          <DS.SliderThumb index={0} />
          <DS.SliderThumb index={1} />
        </DS.SliderControl>
      </DS.Slider>
    </div>
  </DS.VStack>
);

export const Ticks: Story = args => (
  <DS.VStack gap={32}>
    <div data-testid='lab' className={half}>
      <p className={label}>Lab</p>
      <Slider {...args} step={25} defaultValue={[50]}>
        <SliderControl>
          <SliderThumb aria-label='Volume' />
          <SliderMarks marks={TICKS} />
        </SliderControl>
      </Slider>
    </div>
    {/* DS: Ticks (from components/Slider/Slider.stories.tsx) with {...toDs(args)} */}
    <div data-testid='ds' className={half}>
      <p className={label}>DS</p>
      <DS.Slider {...toDs(args)} step={25} defaultValue={[50]}>
        <DS.SliderControl>
          <DS.SliderThumb aria-label='Volume' />
          <DS.SliderMarks
            marks={[
              { value: 0, label: '0' },
              { value: 25, label: '25' },
              { value: 50, label: '50' },
              { value: 75, label: '75' },
              { value: 100, label: '100' },
            ]}
          />
        </DS.SliderControl>
      </DS.Slider>
    </div>
  </DS.VStack>
);

export const TicksWithoutSnapping: Story = args => (
  <DS.VStack gap={32}>
    <div data-testid='lab' className={half}>
      <p className={label}>Lab</p>
      <Slider {...args} step={1} defaultValue={[40]}>
        <SliderControl>
          <SliderThumb aria-label='Volume' />
          <SliderMarks marks={TICKS} />
        </SliderControl>
      </Slider>
    </div>
    {/* DS: TicksWithoutSnapping (from components/Slider/Slider.stories.tsx) with {...toDs(args)} */}
    <div data-testid='ds' className={half}>
      <p className={label}>DS</p>
      <DS.Slider {...toDs(args)} step={1} defaultValue={[40]}>
        <DS.SliderControl>
          <DS.SliderThumb aria-label='Volume' />
          <DS.SliderMarks
            marks={[
              { value: 0, label: '0' },
              { value: 25, label: '25' },
              { value: 50, label: '50' },
              { value: 75, label: '75' },
              { value: 100, label: '100' },
            ]}
          />
        </DS.SliderControl>
      </DS.Slider>
    </div>
  </DS.VStack>
);

export const Labeled: Story = args => (
  <DS.VStack gap={32}>
    <div data-testid='lab' className={half}>
      <p className={label}>Lab</p>
      <Slider {...args} min={0} max={100} step={50} defaultValue={[50]}>
        <SliderControl>
          <SliderThumb aria-label='Risk level' />
          <SliderMarks marks={LEVELS} />
        </SliderControl>
      </Slider>
    </div>
    {/* DS: Labeled (from components/Slider/Slider.stories.tsx) with {...toDs(args)} */}
    <div data-testid='ds' className={half}>
      <p className={label}>DS</p>
      <DS.Slider {...toDs(args)} min={0} max={100} step={50} defaultValue={[50]}>
        <DS.SliderControl>
          <DS.SliderThumb aria-label='Risk level' />
          <DS.SliderMarks
            marks={[
              { value: 0, label: 'Low' },
              { value: 50, label: 'Medium' },
              { value: 100, label: 'High' },
            ]}
          />
        </DS.SliderControl>
      </DS.Slider>
    </div>
  </DS.VStack>
);

export const WithTooltip: Story = args => (
  <DS.VStack gap={32}>
    <div data-testid='lab' className={half}>
      <p className={label}>Lab</p>
      <Slider {...args}>
        <SliderControl>
          <SliderThumb aria-label='Value' tooltip />
        </SliderControl>
      </Slider>
    </div>
    {/* DS: WithTooltip (from components/Slider/Slider.stories.tsx) with {...toDs(args)} */}
    <div data-testid='ds' className={half}>
      <p className={label}>DS</p>
      <DS.Slider {...toDs(args)}>
        <DS.SliderControl>
          <DS.SliderThumb aria-label='Value' tooltip />
        </DS.SliderControl>
      </DS.Slider>
    </div>
  </DS.VStack>
);

export const WithInput: Story = args => (
  <DS.VStack gap={32}>
    <div data-testid='lab' className={half}>
      <p className={label}>Lab</p>
      <Slider {...args} data-testid='slider-with-input'>
        <SliderControl>
          <SliderThumb aria-label='Value' />
        </SliderControl>
        <SliderInput />
      </Slider>
    </div>
    {/* DS: WithInput (from components/Slider/Slider.stories.tsx) with {...toDs(args)} */}
    <div data-testid='ds' className={half}>
      <p className={label}>DS</p>
      <DS.Slider {...toDs(args)} data-testid='slider-with-input'>
        <DS.SliderControl>
          <DS.SliderThumb aria-label='Value' />
        </DS.SliderControl>
        <DS.SliderInput />
      </DS.Slider>
    </div>
  </DS.VStack>
);

export const RangeWithInput: Story = args => (
  <DS.VStack gap={32}>
    <div data-testid='lab' className={half}>
      <p className={label}>Lab</p>
      <Slider {...args} defaultValue={[20, 80]} data-testid='slider-range-with-input'>
        <SliderInput index={0} />
        <SliderControl>
          <SliderThumb index={0} />
          <SliderThumb index={1} />
        </SliderControl>
        <SliderInput index={1} />
      </Slider>
    </div>
    {/* DS: RangeWithInput (from components/Slider/Slider.stories.tsx) with {...toDs(args)} */}
    <div data-testid='ds' className={half}>
      <p className={label}>DS</p>
      <DS.Slider {...toDs(args)} defaultValue={[20, 80]} data-testid='slider-range-with-input'>
        <DS.SliderInput index={0} />
        <DS.SliderControl>
          <DS.SliderThumb index={0} />
          <DS.SliderThumb index={1} />
        </DS.SliderControl>
        <DS.SliderInput index={1} />
      </DS.Slider>
    </div>
  </DS.VStack>
);

export const Disabled: Story = args => (
  <DS.VStack gap={32}>
    <div data-testid='lab' className={half}>
      <p className={label}>Lab</p>
      <Slider {...args} disabled>
        <SliderControl>
          <SliderThumb aria-label='Value' />
        </SliderControl>
      </Slider>
    </div>
    {/* DS: Disabled (from components/Slider/Slider.stories.tsx) with {...toDs(args)} */}
    <div data-testid='ds' className={half}>
      <p className={label}>DS</p>
      <DS.Slider {...toDs(args)} disabled>
        <DS.SliderControl>
          <DS.SliderThumb aria-label='Value' />
        </DS.SliderControl>
      </DS.Slider>
    </div>
  </DS.VStack>
);

export const InField: Story = args => (
  <DS.VStack gap={32}>
    <div data-testid='lab' className={half}>
      <p className={label}>Lab</p>
      <Field>
        <FieldLabel>Risk threshold</FieldLabel>
        <Slider {...args}>
          <SliderControl>
            <SliderThumb />
          </SliderControl>
        </Slider>
        <FieldDescription>Approximate — fine-tune the exact value later.</FieldDescription>
      </Field>
    </div>
    {/* DS: InField (from components/Slider/Slider.stories.tsx) with {...toDs(args)} */}
    <div data-testid='ds' className={half}>
      <p className={label}>DS</p>
      <DS.Field>
        <DS.FieldLabel>Risk threshold</DS.FieldLabel>
        <DS.Slider {...toDs(args)}>
          <DS.SliderControl>
            <DS.SliderThumb />
          </DS.SliderControl>
        </DS.Slider>
        <DS.FieldDescription>Approximate — fine-tune the exact value later.</DS.FieldDescription>
      </DS.Field>
    </div>
  </DS.VStack>
);

export const FieldWithError: Story = args => (
  <DS.VStack gap={32}>
    <div data-testid='lab' className={half}>
      <p className={label}>Lab</p>
      <Field invalid>
        <FieldLabel>Risk threshold</FieldLabel>
        <Slider {...args}>
          <SliderControl>
            <SliderThumb />
          </SliderControl>
        </Slider>
        <FieldError>Enter a value between 0 and 100.</FieldError>
      </Field>
    </div>
    {/* DS: FieldWithError (from components/Slider/Slider.stories.tsx) with {...toDs(args)} */}
    <div data-testid='ds' className={half}>
      <p className={label}>DS</p>
      <DS.Field invalid>
        <DS.FieldLabel>Risk threshold</DS.FieldLabel>
        <DS.Slider {...toDs(args)}>
          <DS.SliderControl>
            <DS.SliderThumb />
          </DS.SliderControl>
        </DS.Slider>
        <DS.FieldError>Enter a value between 0 and 100.</DS.FieldError>
      </DS.Field>
    </div>
  </DS.VStack>
);

export const FieldWithValue: Story = args => {
  const [value, setValue] = useState([40]);
  // DS: FieldWithValue (from components/Slider/Slider.stories.tsx) with {...toDs(args)}
  const [dsValue, setDsValue] = useState([40]);
  return (
    <DS.VStack gap={32}>
      <div data-testid='lab' className={half}>
        <p className={label}>Lab</p>
        <Field>
          <div className='flex w-full items-center justify-between'>
            <FieldLabel>Risk threshold</FieldLabel>
            <span className='text-sm font-medium text-text-primary tabular-nums'>{value[0]}</span>
          </div>
          <Slider {...args} value={value} onValueChange={setValue}>
            <SliderControl>
              <SliderThumb />
            </SliderControl>
          </Slider>
        </Field>
      </div>
      <div data-testid='ds' className={half}>
        <p className={label}>DS</p>
        <DS.Field>
          <div className='flex w-full items-center justify-between'>
            <DS.FieldLabel>Risk threshold</DS.FieldLabel>
            <span className='text-sm font-medium text-text-primary tabular-nums'>{dsValue[0]}</span>
          </div>
          <DS.Slider {...toDs(args)} value={dsValue} onValueChange={setDsValue}>
            <DS.SliderControl>
              <DS.SliderThumb />
            </DS.SliderControl>
          </DS.Slider>
        </DS.Field>
      </div>
    </DS.VStack>
  );
};

export const RangeFieldWithValue: Story = args => {
  const [value, setValue] = useState([20, 80]);
  // DS: RangeFieldWithValue (from components/Slider/Slider.stories.tsx) with {...toDs(args)}
  const [dsValue, setDsValue] = useState([20, 80]);
  return (
    <DS.VStack gap={32}>
      <div data-testid='lab' className={half}>
        <p className={label}>Lab</p>
        <Field>
          <div className='flex w-full items-center justify-between'>
            <FieldLabel>Risk range</FieldLabel>
            <span className='text-sm font-medium text-text-primary tabular-nums'>
              {value.join(', ')}
            </span>
          </div>
          <Slider {...args} value={value} onValueChange={setValue}>
            <SliderControl>
              <SliderThumb index={0} />
              <SliderThumb index={1} />
            </SliderControl>
          </Slider>
        </Field>
      </div>
      <div data-testid='ds' className={half}>
        <p className={label}>DS</p>
        <DS.Field>
          <div className='flex w-full items-center justify-between'>
            <DS.FieldLabel>Risk range</DS.FieldLabel>
            <span className='text-sm font-medium text-text-primary tabular-nums'>
              {dsValue.join(', ')}
            </span>
          </div>
          <DS.Slider {...toDs(args)} value={dsValue} onValueChange={setDsValue}>
            <DS.SliderControl>
              <DS.SliderThumb index={0} />
              <DS.SliderThumb index={1} />
            </DS.SliderControl>
          </DS.Slider>
        </DS.Field>
      </div>
    </DS.VStack>
  );
};

export const WithValueReadout: Story = args => (
  <DS.VStack gap={32}>
    <div data-testid='lab' className={half}>
      <p className={label}>Lab</p>
      <Slider {...args} defaultValue={[60]}>
        <SliderControl>
          <SliderThumb aria-label='Volume' />
        </SliderControl>
        <SliderValue className='w-32 shrink-0 text-right font-medium' />
      </Slider>
    </div>
    {/* DS: WithValueReadout (from components/Slider/Slider.stories.tsx) with {...toDs(args)} */}
    <div data-testid='ds' className={half}>
      <p className={label}>DS</p>
      <DS.Slider {...toDs(args)} defaultValue={[60]}>
        <DS.SliderControl>
          <DS.SliderThumb aria-label='Volume' />
        </DS.SliderControl>
        <DS.SliderValue className='w-32 shrink-0 text-right font-medium' />
      </DS.Slider>
    </div>
  </DS.VStack>
);
