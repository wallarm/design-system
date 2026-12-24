import { type SubmitEvent, useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { HStack, VStack } from '../../../components/Stack';
import { Info } from '../../../icons';
import * as DS from '../../../index';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';
import {
  Switch,
  type SwitchCheckedChangeDetails,
  SwitchDescription,
  SwitchIndicator,
  SwitchLabel,
} from './index';

const DESCRIPTION = [
  'The lab Switch (behaviors `switch` primitive) above, the DS `Switch` story below, in the same state.',
  'Look is the same recipe; differences: the native `<input>` has `role="switch"`, `ref` and every prop but `className`/`style`/`data-testid` land on it (the interactive node), it is described by `SwitchDescription`, `onCheckedChange(checked, details)` can veto with `details.cancel()`, and `a11yMode` is `SwitchIndicator variant="icons"`.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Switch',
  component: Switch,
  subcomponents: { SwitchIndicator, SwitchLabel, SwitchDescription },
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof Switch>;

export default meta;

type Story = StoryFn<typeof meta>;

const label = 'text-xs text-text-secondary mb-8';
export const Basic: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Switch data-testid='switch'>
        <SwitchIndicator />
        <SwitchLabel>Enable notifications </SwitchLabel>
      </Switch>
    </div>
    {/* DS: Basic (from components/Switch/Switch.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Switch data-testid='switch'>
        <DS.SwitchControl />
        <DS.SwitchLabel>Enable notifications </DS.SwitchLabel>
      </DS.Switch>
    </div>
  </DS.VStack>
);

export const Checked: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Switch checked data-testid='switch'>
        <SwitchIndicator />
        <SwitchLabel>Enable notifications</SwitchLabel>
      </Switch>
    </div>
    {/* DS: Checked (from components/Switch/Switch.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Switch checked>
        <DS.SwitchControl />
        <DS.SwitchLabel>Enable notifications</DS.SwitchLabel>
      </DS.Switch>
    </div>
  </DS.VStack>
);

export const Disabled: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack>
        <Switch disabled data-testid='switch-off'>
          <SwitchIndicator />
          <SwitchLabel>Enable notifications</SwitchLabel>
        </Switch>
        <Switch checked disabled data-testid='switch-on'>
          <SwitchIndicator />
          <SwitchLabel>Enable notifications</SwitchLabel>
        </Switch>
      </VStack>
    </div>
    {/* DS: Disabled (from components/Switch/Switch.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack>
        <DS.Switch disabled>
          <DS.SwitchControl />
          <DS.SwitchLabel>Enable notifications</DS.SwitchLabel>
        </DS.Switch>
        <DS.Switch checked disabled>
          <DS.SwitchControl />
          <DS.SwitchLabel>Enable notifications</DS.SwitchLabel>
        </DS.Switch>
      </DS.VStack>
    </div>
  </DS.VStack>
);

export const WithDescription: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Switch data-testid='switch'>
        <SwitchIndicator />
        <SwitchLabel>Enable notifications</SwitchLabel>
        <SwitchDescription>Receive notifications about updates and new features.</SwitchDescription>
      </Switch>
    </div>
    {/* DS: WithDescription (from components/Switch/Switch.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Switch>
        <DS.SwitchControl />
        <DS.SwitchLabel>Enable notifications</DS.SwitchLabel>
        <DS.SwitchDescription>
          Receive notifications about updates and new features.
        </DS.SwitchDescription>
      </DS.Switch>
    </div>
  </DS.VStack>
);

export const Multiple: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack align='start'>
        <Switch data-testid='switch-email'>
          <SwitchIndicator />
          <SwitchLabel>
            Email notifications{' '}
            <Tooltip>
              <TooltipTrigger>
                <Info />
              </TooltipTrigger>
              <TooltipContent>Additional information</TooltipContent>
            </Tooltip>
          </SwitchLabel>
          <SwitchDescription>
            Receive email notifications about important updates.
          </SwitchDescription>
        </Switch>
        <Switch checked data-testid='switch-push'>
          <SwitchIndicator />
          <SwitchLabel>
            Push notifications{' '}
            <Tooltip>
              <TooltipTrigger>
                <Info />
              </TooltipTrigger>
              <TooltipContent>Additional information</TooltipContent>
            </Tooltip>
          </SwitchLabel>
          <SwitchDescription>Get push notifications on your mobile device.</SwitchDescription>
        </Switch>
        <Switch data-testid='switch-sms'>
          <SwitchIndicator />
          <SwitchLabel>
            SMS notifications{' '}
            <Tooltip>
              <TooltipTrigger>
                <Info />
              </TooltipTrigger>
              <TooltipContent>Additional information</TooltipContent>
            </Tooltip>
          </SwitchLabel>
          <SwitchDescription>Receive SMS notifications for critical alerts.</SwitchDescription>
        </Switch>
      </VStack>
    </div>
    {/* DS: Multiple (from components/Switch/Switch.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack align='start'>
        <DS.Switch>
          <DS.SwitchControl />
          <DS.SwitchLabel>
            Email notifications{' '}
            <DS.Tooltip>
              <DS.TooltipTrigger>
                <Info />
              </DS.TooltipTrigger>
              <DS.TooltipContent>Additional information</DS.TooltipContent>
            </DS.Tooltip>
          </DS.SwitchLabel>
          <DS.SwitchDescription>
            Receive email notifications about important updates.
          </DS.SwitchDescription>
        </DS.Switch>
        <DS.Switch checked>
          <DS.SwitchControl />
          <DS.SwitchLabel>
            Push notifications{' '}
            <DS.Tooltip>
              <DS.TooltipTrigger>
                <Info />
              </DS.TooltipTrigger>
              <DS.TooltipContent>Additional information</DS.TooltipContent>
            </DS.Tooltip>
          </DS.SwitchLabel>
          <DS.SwitchDescription>Get push notifications on your mobile device.</DS.SwitchDescription>
        </DS.Switch>
        <DS.Switch>
          <DS.SwitchControl />
          <DS.SwitchLabel>
            SMS notifications{' '}
            <DS.Tooltip>
              <DS.TooltipTrigger>
                <Info />
              </DS.TooltipTrigger>
              <DS.TooltipContent>Additional information</DS.TooltipContent>
            </DS.Tooltip>
          </DS.SwitchLabel>
          <DS.SwitchDescription>
            Receive SMS notifications for critical alerts.
          </DS.SwitchDescription>
        </DS.Switch>
      </DS.VStack>
    </div>
  </DS.VStack>
);

export const AccessibilityMode: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack>
        <Switch data-testid='switch-off'>
          <SwitchIndicator variant='icons' />
          <SwitchLabel>Enable notifications</SwitchLabel>
        </Switch>
        <Switch checked data-testid='switch-on'>
          <SwitchIndicator variant='icons' />
          <SwitchLabel>Enable notifications</SwitchLabel>
        </Switch>
      </VStack>
    </div>
    {/* DS: AccessibilityMode (from components/Switch/Switch.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack>
        <DS.Switch a11yMode>
          <DS.SwitchControl />
          <DS.SwitchLabel>Enable notifications</DS.SwitchLabel>
        </DS.Switch>
        <DS.Switch a11yMode checked>
          <DS.SwitchControl />
          <DS.SwitchLabel>Enable notifications</DS.SwitchLabel>
        </DS.Switch>
      </DS.VStack>
    </div>
  </DS.VStack>
);

/** Lab only: a form with a vetoed change (turning off needs a confirm), submit and reset. */
export const FormAndVeto: Story = () => {
  const [submitted, setSubmitted] = useState('');
  const handleCheckedChange = (checked: boolean, details: SwitchCheckedChangeDetails) => {
    if (!checked && !window.confirm('Turn off email notifications?')) details.cancel();
  };
  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(
      [...new FormData(event.currentTarget)]
        .map(([name, value]) => `${name}=${typeof value === 'string' ? value : value.name}`)
        .join('&'),
    );
  };
  return (
    <form data-testid='form' onSubmit={handleSubmit} className='flex flex-col gap-8'>
      <Switch name='push' data-testid='switch-push'>
        <SwitchIndicator />
        <SwitchLabel>Push notifications</SwitchLabel>
      </Switch>
      <Switch
        name='email'
        value='weekly'
        defaultChecked
        onCheckedChange={handleCheckedChange}
        data-testid='switch-email'
      >
        <SwitchIndicator variant='icons' />
        <SwitchLabel>Email notifications</SwitchLabel>
        <SwitchDescription>
          Turning off asks first; Reset brings the default back.
        </SwitchDescription>
      </Switch>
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
