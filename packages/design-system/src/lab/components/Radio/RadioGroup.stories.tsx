import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { HStack, VStack } from '../../../components/Stack';
import { Info } from '../../../icons';
import * as DS from '../../../index';
import { Field, FieldDescription, FieldLabel } from '../Field';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';
import {
  RadioGroup,
  RadioGroupDescription,
  RadioGroupIndicator,
  RadioGroupItem,
  RadioGroupLabel,
} from './index';

const DESCRIPTION = [
  'The lab RadioGroup (behaviors `radioGroup` primitive) above, the DS `Radio` story below, in the same state.',
  'Look and keyboard are the same (the browser’s native radio keys). Differences: `ref` and every prop but `className`/`style`/`data-testid` land on the native `<input>` (the interactive node); the input is described by `RadioGroupDescription`; `onValueChange(value, details)` can veto with `details.cancel()`.',
  '`FormField` uses the lab `Field`. In a `div` Field the group takes the control id and is named by the `FieldLabel` (Ark’s group takes nothing from it, and its `radio-group:<id>:label` names nothing); in a fieldset-mode Field it takes `disabled` and `invalid` and is named by the `FieldLegend` (R58).',
  'In FormField the Ark story gives both groups the name `framework`, so the browser unchecks the first group and Tab skips it; the lab names each group.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/RadioGroup',
  component: RadioGroup,
  subcomponents: { RadioGroupItem, RadioGroupIndicator, RadioGroupLabel, RadioGroupDescription },
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof RadioGroup>;

export default meta;

type Story = StoryFn<typeof meta>;

const label = 'text-xs text-text-secondary mb-8';
const terms = 'By selected this value, you agree to the terms and conditions.';
export const Basic: Story = () => (
  <DS.VStack gap={32}>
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
            <Tooltip>
              <TooltipTrigger>
                <Info />
              </TooltipTrigger>
              <TooltipContent>Additional information</TooltipContent>
            </Tooltip>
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
    {/* DS: Basic (from components/Radio/Radio.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.RadioGroup name='framework' defaultValue='svelte'>
        <DS.Radio value='react' data-testid='radio-react'>
          <DS.RadioIndicator />
          <DS.RadioLabel>React</DS.RadioLabel>
          <DS.RadioDescription>
            By selected this value, you agree to the terms and conditions.
          </DS.RadioDescription>
        </DS.Radio>
        <DS.Radio value='solid'>
          <DS.RadioIndicator />
          <DS.RadioLabel>
            Solid
            <DS.Tooltip>
              <DS.TooltipTrigger>
                <Info />
              </DS.TooltipTrigger>
              <DS.TooltipContent>Additional information</DS.TooltipContent>
            </DS.Tooltip>
          </DS.RadioLabel>
        </DS.Radio>
        <DS.Radio value='vue' disabled>
          <DS.RadioIndicator />
          <DS.RadioLabel>Vue</DS.RadioLabel>
        </DS.Radio>
        <DS.Radio value='svelte'>
          <DS.RadioIndicator />
          <DS.RadioLabel>Svelte</DS.RadioLabel>
        </DS.Radio>
      </DS.RadioGroup>
    </div>
  </DS.VStack>
);

export const Card: Story = () => (
  <DS.VStack gap={32}>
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
            <Tooltip>
              <TooltipTrigger>
                <Info />
              </TooltipTrigger>
              <TooltipContent>Additional information</TooltipContent>
            </Tooltip>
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
    {/* DS: Card (from components/Radio/Radio.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.RadioGroup variant='card' name='framework' defaultValue='vue'>
        <DS.Radio value='react'>
          <DS.RadioIndicator />
          <DS.RadioLabel>React</DS.RadioLabel>
          <DS.RadioDescription>
            By selected this value, you agree to the terms and conditions.
          </DS.RadioDescription>
        </DS.Radio>
        <DS.Radio value='solid'>
          <DS.RadioIndicator />
          <DS.RadioLabel>
            Solid
            <DS.Tooltip>
              <DS.TooltipTrigger>
                <Info />
              </DS.TooltipTrigger>
              <DS.TooltipContent>Additional information</DS.TooltipContent>
            </DS.Tooltip>
          </DS.RadioLabel>
        </DS.Radio>
        <DS.Radio value='vue' disabled>
          <DS.RadioIndicator />
          <DS.RadioLabel>Vue</DS.RadioLabel>
          <DS.RadioDescription>
            By selected this value, you agree to the terms and conditions.
          </DS.RadioDescription>
        </DS.Radio>
        <DS.Radio value='svelte'>
          <DS.RadioIndicator />
          <DS.RadioLabel>Svelte</DS.RadioLabel>
        </DS.Radio>
      </DS.RadioGroup>
    </div>
  </DS.VStack>
);

export const FormField: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack align='start' gap={40}>
        {(['default', 'card'] as const).map(variant => (
          <Field key={variant}>
            <FieldLabel>
              Label
              <Tooltip>
                <TooltipTrigger>
                  <Info />
                </TooltipTrigger>
                <TooltipContent>Additional information</TooltipContent>
              </Tooltip>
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
    {/* DS: FormField (from components/Radio/Radio.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HStack align='start' gap={40}>
        <DS.Field>
          <DS.FieldLabel>
            Label
            <DS.Tooltip>
              <DS.TooltipTrigger>
                <Info />
              </DS.TooltipTrigger>
              <DS.TooltipContent>Additional information</DS.TooltipContent>
            </DS.Tooltip>
          </DS.FieldLabel>
          <DS.FieldDescription>This is an input description.</DS.FieldDescription>
          <DS.RadioGroup name='framework' defaultValue='svelte'>
            <DS.Radio value='react'>
              <DS.RadioIndicator />
              <DS.RadioLabel>React</DS.RadioLabel>
              <DS.RadioDescription>
                By selected this value, you agree to the terms and conditions.
              </DS.RadioDescription>
            </DS.Radio>
            <DS.Radio value='solid'>
              <DS.RadioIndicator />
              <DS.RadioLabel>Solid</DS.RadioLabel>
            </DS.Radio>
            <DS.Radio value='vue' disabled>
              <DS.RadioIndicator />
              <DS.RadioLabel>Vue</DS.RadioLabel>
            </DS.Radio>
            <DS.Radio value='svelte'>
              <DS.RadioIndicator />
              <DS.RadioLabel>Svelte</DS.RadioLabel>
            </DS.Radio>
          </DS.RadioGroup>
        </DS.Field>
        <DS.Field>
          <DS.FieldLabel>
            Label
            <DS.Tooltip>
              <DS.TooltipTrigger>
                <Info />
              </DS.TooltipTrigger>
              <DS.TooltipContent>Additional information</DS.TooltipContent>
            </DS.Tooltip>
          </DS.FieldLabel>
          <DS.FieldDescription>This is an input description.</DS.FieldDescription>
          <DS.RadioGroup variant='card' name='framework' defaultValue='svelte'>
            <DS.Radio value='react'>
              <DS.RadioIndicator />
              <DS.RadioLabel>React</DS.RadioLabel>
              <DS.RadioDescription>
                By selected this value, you agree to the terms and conditions.
              </DS.RadioDescription>
            </DS.Radio>
            <DS.Radio value='solid'>
              <DS.RadioIndicator />
              <DS.RadioLabel>Solid</DS.RadioLabel>
            </DS.Radio>
            <DS.Radio value='vue' disabled>
              <DS.RadioIndicator />
              <DS.RadioLabel>Vue</DS.RadioLabel>
            </DS.Radio>
            <DS.Radio value='svelte'>
              <DS.RadioIndicator />
              <DS.RadioLabel>Svelte</DS.RadioLabel>
            </DS.Radio>
          </DS.RadioGroup>
        </DS.Field>
      </DS.HStack>
    </div>
  </DS.VStack>
);
