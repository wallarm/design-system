import type { FC } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { Field, FieldDescription, FieldLabel } from '../../components/Field';
import * as ArkStories from '../../components/Radio/Radio.stories';
import { HStack, VStack } from '../../components/Stack';
import { Tooltip, TooltipContent, TooltipTrigger } from '../../components/Tooltip';
import { Info } from '../../icons';
import {
  RadioGroup,
  RadioGroupDescription,
  RadioGroupIndicator,
  RadioGroupItem,
  RadioGroupLabel,
} from './index';

const DESCRIPTION = [
  'The lab RadioGroup (behaviors `radioGroup` primitive) above, today’s Ark `Radio` story below, in the same state.',
  'Look is the same recipe; differences: one tab stop (the checked radio, else the first enabled one) and arrows on both axes that check the radio they reach and wrap, instead of the browser’s native radio keys; `ref` and every prop but `className`/`style`/`data-testid` land on the native `<input>` (the interactive node); the input is described by `RadioGroupDescription`; `onValueChange(value, details)` can veto with `details.cancel()`.',
].join(' ');

const meta = {
  title: 'Behaviors Lab/Components/RadioGroup',
  component: RadioGroup,
  subcomponents: { RadioGroupItem, RadioGroupIndicator, RadioGroupLabel, RadioGroupDescription },
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof RadioGroup>;

export default meta;

type Story = StoryFn<typeof meta>;

// The Ark stories, rendered as components next to the lab version.
const Ark = ArkStories as unknown as Record<Exclude<keyof typeof ArkStories, 'default'>, FC>;

const label = 'text-xs text-text-secondary mb-8';
const terms = 'By selected this value, you agree to the terms and conditions.';
const info = (
  <Tooltip>
    <TooltipTrigger>
      <Info />
    </TooltipTrigger>
    <TooltipContent>Additional information</TooltipContent>
  </Tooltip>
);

export const Basic: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <RadioGroup name='framework-lab' defaultValue='svelte' data-testid='radio-group'>
        <RadioGroupItem value='react' data-testid='radio-react'>
          <RadioGroupIndicator />
          <RadioGroupLabel>React</RadioGroupLabel>
          <RadioGroupDescription>{terms}</RadioGroupDescription>
        </RadioGroupItem>
        <RadioGroupItem value='solid'>
          <RadioGroupIndicator />
          <RadioGroupLabel>
            Solid
            {info}
          </RadioGroupLabel>
        </RadioGroupItem>
        <RadioGroupItem value='vue' disabled>
          <RadioGroupIndicator />
          <RadioGroupLabel>Vue</RadioGroupLabel>
        </RadioGroupItem>
        <RadioGroupItem value='svelte'>
          <RadioGroupIndicator />
          <RadioGroupLabel>Svelte</RadioGroupLabel>
        </RadioGroupItem>
      </RadioGroup>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.Basic />
    </div>
  </VStack>
);

export const Card: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <RadioGroup variant='card' name='framework-lab' defaultValue='vue' data-testid='radio-group'>
        <RadioGroupItem value='react'>
          <RadioGroupIndicator />
          <RadioGroupLabel>React</RadioGroupLabel>
          <RadioGroupDescription>{terms}</RadioGroupDescription>
        </RadioGroupItem>
        <RadioGroupItem value='solid'>
          <RadioGroupIndicator />
          <RadioGroupLabel>
            Solid
            {info}
          </RadioGroupLabel>
        </RadioGroupItem>
        <RadioGroupItem value='vue' disabled>
          <RadioGroupIndicator />
          <RadioGroupLabel>Vue</RadioGroupLabel>
          <RadioGroupDescription>{terms}</RadioGroupDescription>
        </RadioGroupItem>
        <RadioGroupItem value='svelte'>
          <RadioGroupIndicator />
          <RadioGroupLabel>Svelte</RadioGroupLabel>
        </RadioGroupItem>
      </RadioGroup>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.Card />
    </div>
  </VStack>
);

export const FormField: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack align='start' gap={40}>
        {(['default', 'card'] as const).map(variant => (
          <Field key={variant}>
            <FieldLabel>
              Label
              {info}
            </FieldLabel>
            <FieldDescription>This is an input description.</FieldDescription>
            <RadioGroup
              variant={variant}
              name={`framework-lab-${variant}`}
              defaultValue='svelte'
              data-testid={`radio-group-${variant}`}
            >
              <RadioGroupItem value='react'>
                <RadioGroupIndicator />
                <RadioGroupLabel>React</RadioGroupLabel>
                <RadioGroupDescription>{terms}</RadioGroupDescription>
              </RadioGroupItem>
              <RadioGroupItem value='solid'>
                <RadioGroupIndicator />
                <RadioGroupLabel>Solid</RadioGroupLabel>
              </RadioGroupItem>
              <RadioGroupItem value='vue' disabled>
                <RadioGroupIndicator />
                <RadioGroupLabel>Vue</RadioGroupLabel>
              </RadioGroupItem>
              <RadioGroupItem value='svelte'>
                <RadioGroupIndicator />
                <RadioGroupLabel>Svelte</RadioGroupLabel>
              </RadioGroupItem>
            </RadioGroup>
          </Field>
        ))}
      </HStack>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.FormField />
    </div>
  </VStack>
);
