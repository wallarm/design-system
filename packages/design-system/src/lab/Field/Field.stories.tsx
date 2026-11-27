import type { FC } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import * as DsFieldStories from '../../components/Field/Field.stories';
import { VStack } from '../../components/Stack';
import { Info } from '../../icons';
import { Checkbox, CheckboxDescription, CheckboxIndicator, CheckboxLabel } from '../Checkbox';
import { Input } from '../Input';
import { RadioGroup, RadioGroupIndicator, RadioGroupItem, RadioGroupLabel } from '../RadioGroup';
import {
  createListCollection,
  Select,
  SelectButton,
  SelectContent,
  SelectOption,
  SelectOptionText,
  SelectPositioner,
} from '../Select';
import { Switch, SwitchDescription, SwitchIndicator, SwitchLabel } from '../Switch';
import { Textarea } from '../Textarea';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';
import {
  Field,
  FieldAction,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldIndicator,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from './index';

const DESCRIPTION = [
  'The lab Field (behaviors `field` / `fieldSet` primitives) with lab controls above, the DS `Field` story (Ark) below, in the same state. `Basic` and `NumberInputs` hold a `NumberInput` and come with it.',
  'Same DOM as Ark (R55): ids `field::<id>`, `::label`, `::helper-text`, `::error-text` and the control id `<id>`; the control’s `aria-describedby` is the description while it is mounted, `aria-errormessage` the error while it is mounted and the field is invalid; native `required` / `disabled` / `readOnly` and `data-invalid` / `data-required` / `data-readonly`. Ark’s `data-scope` / `data-part` are not rendered (no DS selector reads them).',
  'Every lab control reads the Field (Ark’s DS reads it only from Input, Textarea, Slider, Select, Checkbox and Switch): a lab control is the Field’s control part and its own defined props win, key by key (R56); any other element inside, a native `<input>` too, is found and wired, and keeps its own attributes (R54).',
  'Ark bugs not copied: `disabled={undefined}` erases the Field’s value (DS Select in a disabled Field stays enabled, R56); a control with its own `id` leaves `FieldLabel htmlFor` dangling (the lab label follows the id, R57); a fieldset-mode Field’s `aria-labelledby` names a legend id no element has, and `required` / `readOnly` leak onto the `<fieldset>` (R59); the Checkbox and Switch label parts take `field::<id>::label`, so with a `FieldLabel` the id exists twice (R66); the Select trigger has no description, so `FieldDescription` and `FieldError` are never heard on it (the lab trigger takes both, R65); the Select search input takes the Field’s control id, the hidden select’s too (the lab fences it, R64); `FieldIndicator` throws outside a Field (the lab renders `(Optional)`) and `FieldAction` has no `type`, so it submits its form (the lab sets `type="button"`, R61).',
  'Differences that are not bugs: a RadioGroup or a wrapped CheckboxGroup in a `div` Field is named by the `FieldLabel` (Ark’s `radio-group:<id>:label` names nothing there); the Checkbox and Switch inputs take `aria-errormessage`; a CheckboxLabel or SwitchLabel, when mounted, names the input instead of the FieldLabel, and a CheckboxDescription / SwitchDescription replaces the FieldDescription; the Select trigger leaves `aria-invalid` / `aria-required` out when false, and the Checkbox and Switch inputs `aria-invalid` (Ark renders `"false"`; assistive tech hears the same). DS quirks kept for look: the dead `data-[invalid=true]` class, `FieldTitle`’s `data-slot="field-label"`, no `aria-hidden` on `FieldIndicator`, Input and Textarea’s `aria-invalid` / `aria-disabled` as `"true"` / `"false"` (R61).',
].join(' ');

const meta = {
  title: 'Behaviors Lab/Components/Field',
  component: Field,
  subcomponents: {
    FieldAction,
    FieldDescription,
    FieldError,
    FieldGroup,
    FieldIndicator,
    FieldLabel,
    FieldLegend,
    FieldSet,
  },
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof Field>;

export default meta;

type Story = StoryFn<typeof meta>;

// The DS stories, rendered as components next to the lab version.
const DsStories = DsFieldStories as unknown as Record<
  Exclude<keyof typeof DsFieldStories, 'default'>,
  FC
>;

const label = 'text-xs text-text-secondary mb-8';

// The DS Selects story's data, verbatim.
const countries = createListCollection({
  items: [
    { value: 'us', label: 'United States' },
    { value: 'uk', label: 'United Kingdom' },
    { value: 'ca', label: 'Canada' },
    { value: 'au', label: 'Australia' },
    { value: 'fr', label: 'France' },
    { value: 'de', label: 'Germany' },
    { value: 'jp', label: 'Japan' },
  ],
});
const languages = createListCollection({
  items: [
    { value: 'en', label: 'English' },
    { value: 'es', label: 'Spanish' },
    { value: 'fr', label: 'French' },
    { value: 'de', label: 'German' },
    { value: 'it', label: 'Italian' },
    { value: 'pt', label: 'Portuguese' },
    { value: 'ru', label: 'Russian' },
    { value: 'zh', label: 'Chinese' },
    { value: 'ja', label: 'Japanese' },
  ],
});
const timezones = createListCollection({
  items: [
    { value: 'utc-8', label: 'Pacific Time (UTC-8)' },
    { value: 'utc-5', label: 'Eastern Time (UTC-5)' },
    { value: 'utc', label: 'UTC' },
    { value: 'utc+1', label: 'Central European Time (UTC+1)' },
    { value: 'utc+8', label: 'China Standard Time (UTC+8)' },
    { value: 'utc+9', label: 'Japan Standard Time (UTC+9)' },
  ],
});

const SELECTS = [
  {
    key: 'country',
    title: 'Country',
    collection: countries,
    placeholder: 'Select a country',
    description: 'Your country determines available features.',
  },
  {
    key: 'language',
    title: 'Language',
    collection: languages,
    placeholder: 'Select a language',
    description: 'Choose your preferred language.',
  },
  {
    key: 'timezone',
    title: 'Timezone',
    collection: timezones,
    placeholder: 'Select a timezone',
    description: 'All times will be displayed in this timezone.',
  },
];

const SWITCHES = [
  {
    key: 'email',
    defaultChecked: true,
    title: 'Email notifications',
    description: 'Receive email alerts for important updates.',
  },
  {
    key: 'push',
    defaultChecked: false,
    title: 'Push notifications',
    description: 'Get push notifications on your device.',
  },
  {
    key: 'sms',
    defaultChecked: true,
    title: 'SMS notifications',
    description: 'Receive text messages for critical alerts.',
  },
];

const CHECKBOXES = [
  {
    key: 'terms',
    defaultChecked: true,
    title: 'I accept the terms and conditions',
    description: 'You must agree to our terms to continue.',
  },
  {
    key: 'newsletter',
    defaultChecked: false,
    title: 'Subscribe to newsletter',
    description: 'Get weekly updates and exclusive offers.',
  },
  {
    key: 'usage',
    defaultChecked: true,
    title: 'Share usage data',
    description: 'Help us improve our services.',
  },
];

const RADIOS = [
  { value: 'standard', title: 'Standard Shipping (5-7 days)' },
  { value: 'express', title: 'Express Shipping (2-3 days)' },
  { value: 'overnight', title: 'Overnight Shipping (1 day)' },
  { value: 'pickup', title: 'In-store Pickup' },
];

export const Inputs: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab' className='min-w-320'>
      <p className={label}>Lab</p>
      <FieldSet>
        <FieldGroup>
          <Field data-testid='username'>
            <FieldLabel>Username</FieldLabel>
            <Input type='text' placeholder='Max Leiter' />
            <FieldDescription>Choose a unique username for your account.</FieldDescription>
          </Field>
          <Field data-testid='password'>
            <FieldLabel>Password</FieldLabel>
            <FieldDescription>Must be at least 8 characters long.</FieldDescription>
            <Input type='password' placeholder='********' />
          </Field>
        </FieldGroup>
      </FieldSet>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DsStories.Inputs />
    </div>
  </VStack>
);

export const Textareas: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab' className='min-w-320'>
      <p className={label}>Lab</p>
      <FieldSet>
        <FieldGroup>
          <Field data-testid='feedback'>
            <FieldLabel>Feedback</FieldLabel>
            <Textarea placeholder='Your feedback helps us improve...' rows={4} />
            <FieldDescription>Share your thoughts about our service.</FieldDescription>
          </Field>
        </FieldGroup>
      </FieldSet>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DsStories.Textareas />
    </div>
  </VStack>
);

/** The lab Tooltip sits in the label, as the DS story's Ark one. */
export const Fieldset: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab' className='min-w-320'>
      <p className={label}>Lab</p>
      <FieldSet>
        <FieldLegend>Profile</FieldLegend>
        <FieldDescription>This appears on invoices and emails.</FieldDescription>

        <FieldGroup>
          <Field data-testid='full-name'>
            <FieldLabel>
              Full name
              <FieldAction>Generate new</FieldAction>
            </FieldLabel>
            <Input autoComplete='off' placeholder='Evil Rabbit' />
            <FieldDescription>This appears on invoices and emails.</FieldDescription>
          </Field>
          <Field required data-testid='username'>
            <FieldLabel>
              Username
              <FieldIndicator />
            </FieldLabel>
            <Input placeholder='@paveldurov' autoComplete='off' error />
            <FieldError>Choose another username.</FieldError>
          </Field>
          <Field data-testid='message'>
            <FieldLabel>
              Message
              <Tooltip>
                <TooltipTrigger>
                  <Info />
                </TooltipTrigger>
                <TooltipContent>Additional information</TooltipContent>
              </Tooltip>
            </FieldLabel>
            <Textarea placeholder='Your message...' />
            <FieldDescription>Enter your message.</FieldDescription>
          </Field>
        </FieldGroup>
      </FieldSet>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DsStories.Fieldset />
    </div>
  </VStack>
);

/** Each Switch input takes the Field's control id; its own label and description name it. */
export const Switches: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab' className='min-w-320'>
      <p className={label}>Lab</p>
      <FieldSet>
        <FieldLegend>Notification Settings</FieldLegend>
        <FieldDescription>Manage your notification preferences.</FieldDescription>

        <FieldGroup>
          {SWITCHES.map(item => (
            <Field key={item.key} orientation='horizontal' data-testid={`switch-${item.key}`}>
              <Switch defaultChecked={item.defaultChecked}>
                <SwitchIndicator />
                <SwitchLabel>{item.title}</SwitchLabel>
                <SwitchDescription>{item.description}</SwitchDescription>
              </Switch>
            </Field>
          ))}
        </FieldGroup>
      </FieldSet>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DsStories.Switches />
    </div>
  </VStack>
);

/** A RadioGroup in a `div` Field takes nothing but the control id (no FieldLabel here). */
export const Radios: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab' className='min-w-320'>
      <p className={label}>Lab</p>
      <FieldSet>
        <FieldLegend>Delivery Method</FieldLegend>
        <FieldDescription>Choose how you want to receive your order.</FieldDescription>

        <Field data-testid='delivery'>
          <RadioGroup name='delivery' defaultValue='standard'>
            {RADIOS.map(item => (
              <RadioGroupItem key={item.value} value={item.value}>
                <RadioGroupIndicator />
                <RadioGroupLabel>{item.title}</RadioGroupLabel>
              </RadioGroupItem>
            ))}
          </RadioGroup>

          <FieldDescription>Shipping costs will be calculated at checkout.</FieldDescription>
        </Field>
      </FieldSet>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DsStories.Radios />
    </div>
  </VStack>
);

/** Each Checkbox input takes the Field's control id; the label part keeps its own id (R66). */
export const Checkboxes: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab' className='min-w-320'>
      <p className={label}>Lab</p>
      <FieldSet>
        <FieldLegend>Terms and Preferences</FieldLegend>
        <FieldDescription>Select which terms you agree to.</FieldDescription>

        <FieldGroup>
          {CHECKBOXES.map(item => (
            <Field key={item.key} orientation='horizontal' data-testid={`checkbox-${item.key}`}>
              <Checkbox defaultChecked={item.defaultChecked}>
                <CheckboxIndicator />
                <CheckboxLabel>{item.title}</CheckboxLabel>
                <CheckboxDescription>{item.description}</CheckboxDescription>
              </Checkbox>
            </Field>
          ))}
        </FieldGroup>
      </FieldSet>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DsStories.Checkboxes />
    </div>
  </VStack>
);

/** The trigger is labelled and described by the Field; a FieldLabel click focuses it, closed. */
export const Selects: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab' className='min-w-320'>
      <p className={label}>Lab</p>
      <FieldSet>
        <FieldLegend>Regional Settings</FieldLegend>
        <FieldDescription>Configure your location and language preferences.</FieldDescription>

        <FieldGroup>
          {SELECTS.map(item => (
            <Field key={item.key} data-testid={`select-${item.key}`}>
              <FieldLabel>{item.title}</FieldLabel>
              <Select collection={item.collection}>
                <SelectButton placeholder={item.placeholder} />
                <SelectPositioner>
                  <SelectContent>
                    {item.collection.items.map(option => (
                      <SelectOption key={option.value} item={option}>
                        <SelectOptionText>{option.label}</SelectOptionText>
                      </SelectOption>
                    ))}
                  </SelectContent>
                </SelectPositioner>
              </Select>
              <FieldDescription>{item.description}</FieldDescription>
            </Field>
          ))}
        </FieldGroup>
      </FieldSet>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DsStories.Selects />
    </div>
  </VStack>
);
