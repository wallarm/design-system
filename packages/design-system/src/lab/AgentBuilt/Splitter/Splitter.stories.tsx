import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { Splitter, SplitterPanel, SplitterSeparator } from './index';

const meta = {
  title: 'Behaviors/Lab/Agent-built/Splitter',
  component: Splitter,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Two panels with a draggable divider (the APG window splitter). An agent with no prior context built it from the shipped `@wallarm-org/behaviors` docs and the DS recipes, on a primitive of its own. `value` is the first panel’s size in percent; drag the divider, or focus it and use the arrows, Home and End. `onValueChange(value, details)` reports each change.',
      },
    },
  },
} satisfies Meta<typeof Splitter>;

export default meta;

/** Use to let people resize a navigation pane against the main content, such as a rule list beside its details. */
export const Basic: StoryFn<typeof meta> = () => {
  const [size, setSize] = useState(30);
  const handleValueChange = (value: number) => setSize(value);
  return (
    <div className='flex flex-col gap-8'>
      <div className='h-240 rounded-8 border border-border-primary'>
        <Splitter
          aria-label='Rules layout'
          value={size}
          min={20}
          max={60}
          onValueChange={handleValueChange}
          data-testid='splitter'
        >
          <SplitterPanel value='primary' className='p-12 text-sm'>
            <ul className='flex flex-col gap-4'>
              <li>Block SQL injection</li>
              <li>Rate limit /login</li>
              <li>Mask credit cards</li>
            </ul>
          </SplitterPanel>
          <SplitterSeparator aria-label='Resize rule list' />
          <SplitterPanel value='secondary' className='p-12 text-sm text-text-secondary'>
            Block SQL injection: applies to every API host in the Production tenant.
          </SplitterPanel>
        </Splitter>
      </div>
      <p className='text-sm text-text-secondary' data-testid='splitter--size'>
        Rule list: {size}%
      </p>
    </div>
  );
};

/** `orientation='vertical'` stacks the panels; ArrowUp and ArrowDown move the divider. */
export const Vertical: StoryFn<typeof meta> = () => (
  <div className='h-320 rounded-8 border border-border-primary'>
    <Splitter
      aria-label='Editor layout'
      orientation='vertical'
      defaultValue={60}
      data-testid='splitter'
    >
      <SplitterPanel value='primary' className='p-12 text-sm'>
        Request body
      </SplitterPanel>
      <SplitterSeparator aria-label='Resize request body' />
      <SplitterPanel value='secondary' className='p-12 text-sm text-text-secondary'>
        Response
      </SplitterPanel>
    </Splitter>
  </div>
);

/** `step` sets how far an arrow key moves the divider; `min` and `max` bound it. */
export const StepAndBounds: StoryFn<typeof meta> = () => (
  <div className='h-200 rounded-8 border border-border-primary'>
    <Splitter
      aria-label='Columns'
      defaultValue={50}
      min={25}
      max={75}
      step={5}
      data-testid='splitter'
    >
      <SplitterPanel value='primary' className='p-12 text-sm'>
        25% to 75%, 5% per key
      </SplitterPanel>
      <SplitterSeparator aria-label='Resize columns' />
      <SplitterPanel value='secondary' className='p-12 text-sm text-text-secondary'>
        Details
      </SplitterPanel>
    </Splitter>
  </div>
);

/** In right to left, the first panel sits on the right and ArrowLeft grows it. */
export const RightToLeft: StoryFn<typeof meta> = () => (
  <div dir='rtl' className='h-200 rounded-8 border border-border-primary'>
    <Splitter aria-label='Columns' defaultValue={35} data-testid='splitter'>
      <SplitterPanel value='primary' className='p-12 text-sm'>
        Navigation
      </SplitterPanel>
      <SplitterSeparator aria-label='Resize navigation' />
      <SplitterPanel value='secondary' className='p-12 text-sm text-text-secondary'>
        Content
      </SplitterPanel>
    </Splitter>
  </div>
);
