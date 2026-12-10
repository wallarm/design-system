import { type FC, type FormEvent, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { groupChecked, toggleAll } from '@wallarm-org/behaviors';
import * as ArkStories from '../../../components/Checkbox/Checkbox.stories';
import { HStack, VStack } from '../../../components/Stack';
import { Info } from '../../../icons';
import { Field, FieldDescription, FieldLabel } from '../Field';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';
import {
  Checkbox,
  type CheckboxCheckedChangeDetails,
  type CheckboxCheckedState,
  CheckboxDescription,
  CheckboxGroup,
  CheckboxIndicator,
  CheckboxLabel,
} from './index';

const DESCRIPTION = [
  'The lab Checkbox and CheckboxGroup (behaviors `checkbox` / `checkboxGroup` primitives) above, today’s Ark `Checkbox` story below, in the same state.',
  'Look is the same recipe; differences: `ref` and every prop but `className`/`style`/`data-testid` land on the native `<input>` (the interactive node), the input is described by `CheckboxDescription`, and `onCheckedChange(checked, details)` / `onValueChange(value, details)` can veto with `details.cancel()`.',
  '`FormField` uses the lab `Field`: with a direct CheckboxGroup child it is a `<fieldset>`, as Ark’s, and each checkbox keeps its own input id. A lone Checkbox in a Field takes the control id, describedby, `invalid`, `required` and `readOnly` (R66), but its label part keeps its own id (Ark gives it `field::<id>::label`, a duplicate next to a `FieldLabel`), and the input also takes `aria-errormessage`.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Checkbox',
  component: Checkbox,
  subcomponents: { CheckboxGroup, CheckboxIndicator, CheckboxLabel, CheckboxDescription },
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof Checkbox>;

export default meta;

type Story = StoryFn<typeof meta>;

// The Ark stories, rendered as components next to the lab version.
const Ark = ArkStories as unknown as Record<Exclude<keyof typeof ArkStories, 'default'>, FC>;

const label = 'text-xs text-text-secondary mb-8';
const terms = 'By clicking this checkbox, you agree to the terms and conditions.';
const FRAMEWORKS = ['react', 'solid', 'vue', 'svelte'];
const NAMES: Record<string, string> = {
  react: 'React',
  solid: 'Solid',
  vue: 'Vue',
  svelte: 'Svelte',
  angular: 'Angular',
};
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
      <Checkbox data-testid='checkbox'>
        <CheckboxIndicator />
        <CheckboxLabel>Accept terms and conditions</CheckboxLabel>
      </Checkbox>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.Basic />
    </div>
  </VStack>
);

export const Checked: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Checkbox checked data-testid='checkbox'>
        <CheckboxIndicator />
        <CheckboxLabel>Accept terms and conditions</CheckboxLabel>
      </Checkbox>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.Checked />
    </div>
  </VStack>
);

export const Indeterminate: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Checkbox checked='indeterminate' data-testid='checkbox'>
        <CheckboxIndicator />
        <CheckboxLabel>Accept terms and conditions</CheckboxLabel>
      </Checkbox>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.Indeterminate />
    </div>
  </VStack>
);

export const Disabled: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack>
        <Checkbox disabled data-testid='checkbox-unchecked'>
          <CheckboxIndicator />
          <CheckboxLabel>Accept terms and conditions</CheckboxLabel>
        </Checkbox>
        <Checkbox checked disabled data-testid='checkbox-checked'>
          <CheckboxIndicator />
          <CheckboxLabel>Accept terms and conditions</CheckboxLabel>
        </Checkbox>
        <Checkbox checked='indeterminate' disabled data-testid='checkbox-indeterminate'>
          <CheckboxIndicator />
          <CheckboxLabel>Accept terms and conditions</CheckboxLabel>
        </Checkbox>
      </VStack>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.Disabled />
    </div>
  </VStack>
);

export const WithDescription: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Checkbox data-testid='checkbox'>
        <CheckboxIndicator />
        <CheckboxLabel>
          Accept terms and conditions
          {info}
        </CheckboxLabel>
        <CheckboxDescription>{terms}</CheckboxDescription>
      </Checkbox>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.WithDescription />
    </div>
  </VStack>
);

export const Group: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <CheckboxGroup name='framework' defaultValue={['vue']} data-testid='group'>
        {FRAMEWORKS.map(framework => (
          <Checkbox key={framework} value={framework}>
            <CheckboxIndicator />
            <CheckboxLabel>{NAMES[framework]}</CheckboxLabel>
          </Checkbox>
        ))}
      </CheckboxGroup>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.Group />
    </div>
  </VStack>
);

export const Card: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <CheckboxGroup
        variant='card'
        name='framework'
        defaultValue={['vue', 'angular']}
        data-testid='group'
      >
        {[...FRAMEWORKS, 'angular'].map(framework => (
          <Checkbox
            key={framework}
            value={framework}
            disabled={framework === 'svelte' || framework === 'angular'}
          >
            <CheckboxIndicator />
            <CheckboxLabel>
              {NAMES[framework]}
              {framework === 'solid' && info}
            </CheckboxLabel>
            <CheckboxDescription>{terms}</CheckboxDescription>
          </Checkbox>
        ))}
      </CheckboxGroup>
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
        <Field>
          <FieldLabel>Label {info}</FieldLabel>
          <FieldDescription>This is an input description.</FieldDescription>
          <CheckboxGroup name='framework' defaultValue={['vue']} data-testid='group'>
            {FRAMEWORKS.map(framework => (
              <Checkbox key={framework} value={framework}>
                <CheckboxIndicator />
                <CheckboxLabel>{NAMES[framework]}</CheckboxLabel>
              </Checkbox>
            ))}
          </CheckboxGroup>
        </Field>
        <Field>
          <FieldLabel>Label {info}</FieldLabel>
          <FieldDescription>This is an input description.</FieldDescription>
          <CheckboxGroup
            variant='card'
            name='framework'
            defaultValue={['vue']}
            data-testid='group-card'
          >
            {FRAMEWORKS.map(framework => (
              <Checkbox key={framework} value={framework}>
                <CheckboxIndicator />
                <CheckboxLabel>{NAMES[framework]}</CheckboxLabel>
              </Checkbox>
            ))}
          </CheckboxGroup>
        </Field>
      </HStack>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.FormField />
    </div>
  </VStack>
);

/** Lab only: a parent "select all" over a controlled group (`groupChecked` / `toggleAll`). */
export const SelectAll: Story = () => {
  const [value, setValue] = useState<string[]>(['vue']);
  const handleAllChange = () => setValue(toggleAll(FRAMEWORKS, value));
  const handleValueChange = (next: string[]) => setValue(next);
  return (
    <VStack gap={8} data-testid='lab'>
      <Checkbox
        checked={groupChecked(FRAMEWORKS, value)}
        onCheckedChange={handleAllChange}
        data-testid='checkbox-all'
      >
        <CheckboxIndicator />
        <CheckboxLabel>All frameworks</CheckboxLabel>
      </Checkbox>
      <CheckboxGroup value={value} onValueChange={handleValueChange} data-testid='group'>
        {FRAMEWORKS.map(framework => (
          <Checkbox key={framework} value={framework}>
            <CheckboxIndicator />
            <CheckboxLabel>{NAMES[framework]}</CheckboxLabel>
          </Checkbox>
        ))}
      </CheckboxGroup>
    </VStack>
  );
};

/** Lab only: a form with a vetoed change (unchecking needs a confirm), submit and reset. */
export const FormAndVeto: Story = () => {
  const [submitted, setSubmitted] = useState('');
  const handleCheckedChange = (
    checked: CheckboxCheckedState,
    details: CheckboxCheckedChangeDetails,
  ) => {
    if (!checked && !window.confirm('Unsubscribe?')) details.cancel();
  };
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(
      [...new FormData(event.currentTarget)].map(([name, value]) => `${name}=${value}`).join('&'),
    );
  };
  return (
    <form data-testid='form' onSubmit={handleSubmit} className='flex flex-col gap-8'>
      <Checkbox name='tos' required data-testid='checkbox-tos'>
        <CheckboxIndicator />
        <CheckboxLabel>Accept terms and conditions (required)</CheckboxLabel>
      </Checkbox>
      <Checkbox
        name='news'
        value='weekly'
        defaultChecked
        onCheckedChange={handleCheckedChange}
        data-testid='checkbox-news'
      >
        <CheckboxIndicator />
        <CheckboxLabel>Weekly news</CheckboxLabel>
        <CheckboxDescription>
          Unchecking asks first; Reset brings the default back.
        </CheckboxDescription>
      </Checkbox>
      <HStack gap={8}>
        <button type='submit' data-testid='submit'>
          Submit
        </button>
        <button type='reset' data-testid='reset'>
          Reset
        </button>
      </HStack>
      <output data-testid='submitted'>{submitted || 'Not submitted'}</output>
    </form>
  );
};
