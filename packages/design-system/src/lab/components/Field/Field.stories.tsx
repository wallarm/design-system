import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Button } from '../../../components/Button';
import * as DSField from '../../../components/Field';
import { HStack, VStack } from '../../../components/Stack';
import { Info } from '../../../icons';
import * as DS from '../../../index';
import { Checkbox, CheckboxDescription, CheckboxIndicator, CheckboxLabel } from '../Checkbox';
import { Input } from '../Input';
import { NumberInput } from '../NumberInput';
import { RadioGroup, RadioGroupIndicator, RadioGroupItem, RadioGroupLabel } from '../Radio';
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
  FieldSeparator,
  FieldSet,
} from './index';

const DESCRIPTION = [
  'The lab Field (behaviors `field` / `fieldSet` primitives) with lab controls above, the DS `Field` story (Ark) below, in the same state. `Basic` and `NumberInputs` hold the lab NumberInput, whose input is the Field’s control part (R70); in an invalid Field it also names the `FieldError` (Ark’s has no `aria-errormessage`, N14). In `Basic` the Card Number’s own id is prefixed `lab-`, so the two halves hold no duplicate id.',
  'Same DOM as Ark (R55): ids `field::<id>`, `::label`, `::helper-text`, `::error-text` and the control id `<id>`; the control’s `aria-describedby` is the description while it is mounted, `aria-errormessage` the error while it is mounted and the field is invalid; native `required` / `disabled` / `readOnly` and `data-invalid` / `data-required` / `data-readonly`. Ark’s `data-scope` / `data-part` are not rendered (no DS selector reads them).',
  'Every lab control reads the Field (Ark’s DS reads it only from Input, Textarea, Slider, Select, Checkbox and Switch): a lab control is the Field’s control part and its own defined props win, key by key (R56); any other element inside, a native `<input>` too, is found and wired, and keeps its own attributes (R54).',
  'Ark bugs not copied: `disabled={undefined}` erases the Field’s value (DS Select in a disabled Field stays enabled, R56); a control with its own `id` leaves `FieldLabel htmlFor` dangling (the lab label follows the id, R57); a fieldset-mode Field’s `aria-labelledby` names a legend id no element has, and `required` / `readOnly` leak onto the `<fieldset>` (R59); the Checkbox and Switch label parts take `field::<id>::label`, so with a `FieldLabel` the id exists twice (R66); the Select trigger has no description, so `FieldDescription` and `FieldError` are never heard on it (the lab trigger takes both, R65); the Select search input takes the Field’s control id, the hidden select’s too (the lab fences it, R64); the Select’s hidden `<select>` takes the control id, so a label click opens Chrome’s native picker (the lab trigger takes it, and the label opens the list, as UI SDK’s); `FieldIndicator` throws outside a Field (the lab renders `(Optional)`) and `FieldAction` has no `type`, so it submits its form (the lab sets `type="button"`, R61).',
  'Differences that are not bugs: a RadioGroup or a wrapped CheckboxGroup in a `div` Field is named by the `FieldLabel` (Ark’s `radio-group:<id>:label` names nothing there); the Checkbox and Switch inputs take `aria-errormessage`; a CheckboxLabel or SwitchLabel, when mounted, names the input instead of the FieldLabel, and a CheckboxDescription / SwitchDescription replaces the FieldDescription; the Select trigger leaves `aria-invalid` / `aria-required` out when false, and the Checkbox and Switch inputs `aria-invalid` (Ark renders `"false"`; assistive tech hears the same). DS quirks kept for look: the dead `data-[invalid=true]` class, `FieldTitle`’s `data-slot="field-label"`, no `aria-hidden` on `FieldIndicator`, Input and Textarea’s `aria-invalid` / `aria-disabled` as `"true"` / `"false"` (R61).',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Field',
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

// The DS Basic story's month and year lists, as lab collection items.
const months = createListCollection({
  items: ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'].map(month => ({
    value: month,
    label: month,
  })),
});
const years = createListCollection({
  items: ['2025', '2026', '2027', '2028', '2029'].map(year => ({ value: year, label: year })),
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

/** The DS Basic form with lab controls: every lab control reads its Field. */
export const Basic: Story = () => {
  // DS: Basic (from components/Field/Field.stories.tsx)
  const monthsCollection = DS.createListCollection({
    items: ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'],
  });
  const yearsCollection = DS.createListCollection({
    items: ['2025', '2026', '2027', '2028', '2029'],
  });

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab' className='min-w-320'>
        <p className={label}>Lab</p>
        <form>
          <FieldGroup>
            <FieldSet>
              <FieldLegend>Payment Method</FieldLegend>

              <FieldDescription>All transactions are secure and encrypted</FieldDescription>

              <FieldGroup>
                <Field>
                  <FieldLabel>Name on Card</FieldLabel>
                  <Input placeholder='Evil Rabbit' />
                </Field>
                <Field>
                  <FieldLabel htmlFor='lab-checkout-7j9-card-number-uw1'>Card Number</FieldLabel>
                  <Input
                    id='lab-checkout-7j9-card-number-uw1'
                    placeholder='1234 5678 9012 3456'
                    required
                  />
                  <FieldDescription>Enter your 16-digit card number</FieldDescription>
                </Field>

                <HStack>
                  <Field>
                    <FieldLabel>Month</FieldLabel>
                    <Select collection={months}>
                      <SelectButton placeholder='Month' />
                      <SelectPositioner>
                        <SelectContent>
                          {months.items.map(month => (
                            <SelectOption key={month.value} item={month}>
                              <SelectOptionText>{month.label}</SelectOptionText>
                            </SelectOption>
                          ))}
                        </SelectContent>
                      </SelectPositioner>
                    </Select>
                  </Field>

                  <Field>
                    <FieldLabel>Year</FieldLabel>

                    <Select collection={years}>
                      <SelectButton placeholder='Year' />

                      <SelectPositioner>
                        <SelectContent>
                          {years.items.map(year => (
                            <SelectOption key={year.value} item={year}>
                              <SelectOptionText>{year.label}</SelectOptionText>
                            </SelectOption>
                          ))}
                        </SelectContent>
                      </SelectPositioner>
                    </Select>
                  </Field>

                  <Field>
                    <FieldLabel>CVV</FieldLabel>
                    <Input placeholder='123' required />
                  </Field>
                </HStack>

                <Field>
                  <FieldLabel>Amount</FieldLabel>
                  <NumberInput defaultValue={1000} />
                </Field>
              </FieldGroup>
            </FieldSet>

            <FieldSeparator />

            <FieldSet>
              <FieldLegend>Billing Address</FieldLegend>

              <FieldDescription>
                The billing address associated with your payment method
              </FieldDescription>

              <FieldGroup>
                <Field orientation='horizontal'>
                  <Checkbox defaultChecked>
                    <CheckboxIndicator />
                    <CheckboxLabel>Same as shipping address</CheckboxLabel>
                  </Checkbox>
                </Field>
              </FieldGroup>
            </FieldSet>

            <FieldSeparator />

            <FieldSet>
              <FieldLegend>Subscription Plan</FieldLegend>

              <FieldDescription>
                Yearly and lifetime plans offer significant savings.
              </FieldDescription>

              <Field>
                <RadioGroup defaultValue='monthly'>
                  <RadioGroupItem value='monthly'>
                    <RadioGroupIndicator />
                    <RadioGroupLabel>Monthly ($9.99/month)</RadioGroupLabel>
                  </RadioGroupItem>
                  <RadioGroupItem value='yearly'>
                    <RadioGroupIndicator />
                    <RadioGroupLabel>Yearly ($99.99/year)</RadioGroupLabel>
                  </RadioGroupItem>
                  <RadioGroupItem value='lifetime'>
                    <RadioGroupIndicator />
                    <RadioGroupLabel>Lifetime ($299.99)</RadioGroupLabel>
                  </RadioGroupItem>
                </RadioGroup>
              </Field>
            </FieldSet>

            <FieldSeparator />

            <FieldSet>
              <FieldGroup>
                <Field orientation='horizontal'>
                  <Switch>
                    <SwitchIndicator />
                    <SwitchLabel>Notice when delivered</SwitchLabel>
                  </Switch>
                </Field>
              </FieldGroup>
            </FieldSet>

            <FieldSet>
              <FieldGroup>
                <Field>
                  <FieldLabel>Comments</FieldLabel>
                  <Textarea placeholder='Add any additional comments' />
                </Field>
              </FieldGroup>
            </FieldSet>

            <Field orientation='horizontal'>
              <Button type='submit'>Submit</Button>

              <Button variant='outline' color='neutral' type='button'>
                Cancel
              </Button>
            </Field>
          </FieldGroup>
        </form>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='min-w-320'>
          <form>
            <DS.FieldGroup>
              <DS.FieldSet>
                <DS.FieldLegend>Payment Method</DS.FieldLegend>
                <DS.FieldDescription>All transactions are secure and encrypted</DS.FieldDescription>
                <DS.FieldGroup>
                  <DS.Field>
                    <DS.FieldLabel>Name on Card</DS.FieldLabel>
                    <DS.Input placeholder='Evil Rabbit' />
                  </DS.Field>
                  <DS.Field>
                    <DS.FieldLabel htmlFor='checkout-7j9-card-number-uw1'>
                      Card Number
                    </DS.FieldLabel>
                    <DS.Input
                      id='checkout-7j9-card-number-uw1'
                      placeholder='1234 5678 9012 3456'
                      required
                    />
                    <DS.FieldDescription>Enter your 16-digit card number</DS.FieldDescription>
                  </DS.Field>
                  <DS.HStack>
                    <DS.Field>
                      <DS.FieldLabel>Month</DS.FieldLabel>
                      <DS.Select collection={monthsCollection}>
                        <DS.SelectButton placeholder='Month' />
                        <DS.SelectPositioner>
                          <DS.SelectContent>
                            {monthsCollection.items.map(month => (
                              <DS.SelectOption key={month} item={month}>
                                <DS.SelectOptionText>{month}</DS.SelectOptionText>
                              </DS.SelectOption>
                            ))}
                          </DS.SelectContent>
                        </DS.SelectPositioner>
                      </DS.Select>
                    </DS.Field>
                    <DS.Field>
                      <DS.FieldLabel>Year</DS.FieldLabel>
                      <DS.Select collection={yearsCollection}>
                        <DS.SelectButton placeholder='Year' />
                        <DS.SelectPositioner>
                          <DS.SelectContent>
                            {yearsCollection.items.map(year => (
                              <DS.SelectOption key={year} item={year}>
                                <DS.SelectOptionText>{year}</DS.SelectOptionText>
                              </DS.SelectOption>
                            ))}
                          </DS.SelectContent>
                        </DS.SelectPositioner>
                      </DS.Select>
                    </DS.Field>
                    <DS.Field>
                      <DS.FieldLabel>CVV</DS.FieldLabel>
                      <DS.Input placeholder='123' required />
                    </DS.Field>
                  </DS.HStack>
                  <DS.Field>
                    <DS.FieldLabel>Amount</DS.FieldLabel>
                    <DS.NumberInput defaultValue='1000' />
                  </DS.Field>
                </DS.FieldGroup>
              </DS.FieldSet>
              <DS.FieldSeparator />
              <DS.FieldSet>
                <DS.FieldLegend>Billing Address</DS.FieldLegend>
                <DS.FieldDescription>
                  The billing address associated with your payment method
                </DS.FieldDescription>
                <DS.FieldGroup>
                  <DS.Field orientation='horizontal'>
                    <DS.Checkbox defaultChecked>
                      <DS.CheckboxIndicator />
                      <DS.CheckboxLabel>Same as shipping address</DS.CheckboxLabel>
                    </DS.Checkbox>
                  </DS.Field>
                </DS.FieldGroup>
              </DS.FieldSet>
              <DS.FieldSeparator />
              <DS.FieldSet>
                <DS.FieldLegend>Subscription Plan</DS.FieldLegend>
                <DS.FieldDescription>
                  Yearly and lifetime plans offer significant savings.
                </DS.FieldDescription>
                <DS.Field>
                  <DS.RadioGroup defaultValue='monthly'>
                    <DS.Radio value='monthly'>
                      <DS.RadioIndicator />
                      <DS.RadioLabel>Monthly ($9.99/month)</DS.RadioLabel>
                    </DS.Radio>
                    <DS.Radio value='yearly'>
                      <DS.RadioIndicator />
                      <DS.RadioLabel>Yearly ($99.99/year)</DS.RadioLabel>
                    </DS.Radio>
                    <DS.Radio value='lifetime'>
                      <DS.RadioIndicator />
                      <DS.RadioLabel>Lifetime ($299.99)</DS.RadioLabel>
                    </DS.Radio>
                  </DS.RadioGroup>
                </DS.Field>
              </DS.FieldSet>
              <DS.FieldSeparator />
              <DS.FieldSet>
                <DS.FieldGroup>
                  <DS.Field orientation='horizontal'>
                    <DS.Switch>
                      <DS.SwitchControl />
                      <DS.SwitchLabel>Notice when delivered</DS.SwitchLabel>
                    </DS.Switch>
                  </DS.Field>
                </DS.FieldGroup>
              </DS.FieldSet>
              <DS.FieldSet>
                <DS.FieldGroup>
                  <DS.Field>
                    <DS.FieldLabel>Comments</DS.FieldLabel>
                    <DS.Textarea placeholder='Add any additional comments' />
                  </DS.Field>
                </DS.FieldGroup>
              </DS.FieldSet>
              <DS.Field orientation='horizontal'>
                <DS.Button type='submit'>Submit</DS.Button>
                <DS.Button variant='outline' color='neutral' type='button'>
                  Cancel
                </DS.Button>
              </DS.Field>
            </DS.FieldGroup>
          </form>
        </div>
      </div>
    </DS.VStack>
  );
};

export const Inputs: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: Inputs (from components/Field/Field.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='min-w-320'>
        <DS.FieldSet>
          <DS.FieldGroup>
            <DS.Field>
              <DS.FieldLabel>Username</DS.FieldLabel>
              <DS.Input type='text' placeholder='Max Leiter' />
              <DS.FieldDescription>Choose a unique username for your account.</DS.FieldDescription>
            </DS.Field>
            <DS.Field>
              <DS.FieldLabel>Password</DS.FieldLabel>
              <DS.FieldDescription>Must be at least 8 characters long.</DS.FieldDescription>
              <DS.Input type='password' placeholder='********' />
            </DS.Field>
          </DS.FieldGroup>
        </DS.FieldSet>
      </div>
    </div>
  </DS.VStack>
);

export const Textareas: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: Textareas (from components/Field/Field.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='min-w-320'>
        <DS.FieldSet>
          <DS.FieldGroup>
            <DS.Field>
              <DS.FieldLabel>Feedback</DS.FieldLabel>
              <DS.Textarea placeholder='Your feedback helps us improve...' rows={4} />
              <DS.FieldDescription>Share your thoughts about our service.</DS.FieldDescription>
            </DS.Field>
          </DS.FieldGroup>
        </DS.FieldSet>
      </div>
    </div>
  </DS.VStack>
);

/** The lab Tooltip sits in the label, as the DS story's Ark one. */
export const Fieldset: Story = () => (
  <DS.VStack gap={32}>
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
            <Input placeholder='@paveldurov' autoComplete='off' invalid />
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
    {/* DS: Fieldset (from components/Field/Field.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='min-w-320'>
        <DS.FieldSet>
          <DS.FieldLegend>Profile</DS.FieldLegend>
          <DS.FieldDescription>This appears on invoices and emails.</DS.FieldDescription>
          <DS.FieldGroup>
            <DS.Field>
              <DS.FieldLabel>
                Full name
                <DSField.FieldAction>Generate new</DSField.FieldAction>
              </DS.FieldLabel>
              <DS.Input autoComplete='off' placeholder='Evil Rabbit' />
              <DS.FieldDescription>This appears on invoices and emails.</DS.FieldDescription>
            </DS.Field>
            <DS.Field required>
              <DS.FieldLabel>
                Username
                <DSField.FieldIndicator />
              </DS.FieldLabel>
              <DS.Input placeholder='@paveldurov' autoComplete='off' error />
              <DS.FieldError>Choose another username.</DS.FieldError>
            </DS.Field>
            <DS.Field>
              <DS.FieldLabel>
                Message
                <DS.Tooltip>
                  <DS.TooltipTrigger>
                    <Info />
                  </DS.TooltipTrigger>
                  <DS.TooltipContent>Additional information</DS.TooltipContent>
                </DS.Tooltip>
              </DS.FieldLabel>
              <DS.Textarea placeholder='Your message...' />
              <DS.FieldDescription>Enter your message.</DS.FieldDescription>
            </DS.Field>
          </DS.FieldGroup>
        </DS.FieldSet>
      </div>
    </div>
  </DS.VStack>
);

/** Each Switch input takes the Field's control id; its own label and description name it. */
export const Switches: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: Switches (from components/Field/Field.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='min-w-320'>
        <DS.FieldSet>
          <DS.FieldLegend>Notification Settings</DS.FieldLegend>
          <DS.FieldDescription>Manage your notification preferences.</DS.FieldDescription>
          <DS.FieldGroup>
            <DS.Field orientation='horizontal'>
              <DS.Switch defaultChecked>
                <DS.SwitchControl />
                <DS.SwitchLabel>Email notifications</DS.SwitchLabel>
                <DS.SwitchDescription>
                  Receive email alerts for important updates.
                </DS.SwitchDescription>
              </DS.Switch>
            </DS.Field>
            <DS.Field orientation='horizontal'>
              <DS.Switch>
                <DS.SwitchControl />
                <DS.SwitchLabel>Push notifications</DS.SwitchLabel>
                <DS.SwitchDescription>Get push notifications on your device.</DS.SwitchDescription>
              </DS.Switch>
            </DS.Field>
            <DS.Field orientation='horizontal'>
              <DS.Switch defaultChecked>
                <DS.SwitchControl />
                <DS.SwitchLabel>SMS notifications</DS.SwitchLabel>
                <DS.SwitchDescription>
                  Receive text messages for critical alerts.
                </DS.SwitchDescription>
              </DS.Switch>
            </DS.Field>
          </DS.FieldGroup>
        </DS.FieldSet>
      </div>
    </div>
  </DS.VStack>
);

/** A RadioGroup in a `div` Field takes nothing but the control id (no FieldLabel here). */
export const Radios: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: Radios (from components/Field/Field.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='min-w-320'>
        <DS.FieldSet>
          <DS.FieldLegend>Delivery Method</DS.FieldLegend>
          <DS.FieldDescription>Choose how you want to receive your order.</DS.FieldDescription>
          <DS.Field>
            <DS.RadioGroup defaultValue='standard'>
              <DS.Radio value='standard'>
                <DS.RadioIndicator />
                <DS.RadioLabel>Standard Shipping (5-7 days)</DS.RadioLabel>
              </DS.Radio>
              <DS.Radio value='express'>
                <DS.RadioIndicator />
                <DS.RadioLabel>Express Shipping (2-3 days)</DS.RadioLabel>
              </DS.Radio>
              <DS.Radio value='overnight'>
                <DS.RadioIndicator />
                <DS.RadioLabel>Overnight Shipping (1 day)</DS.RadioLabel>
              </DS.Radio>
              <DS.Radio value='pickup'>
                <DS.RadioIndicator />
                <DS.RadioLabel>In-store Pickup</DS.RadioLabel>
              </DS.Radio>
            </DS.RadioGroup>
            <DS.FieldDescription>
              Shipping costs will be calculated at checkout.
            </DS.FieldDescription>
          </DS.Field>
        </DS.FieldSet>
      </div>
    </div>
  </DS.VStack>
);

/** Each Checkbox input takes the Field's control id; the label part keeps its own id (R66). */
export const Checkboxes: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: Checkboxes (from components/Field/Field.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='min-w-320'>
        <DS.FieldSet>
          <DS.FieldLegend>Terms and Preferences</DS.FieldLegend>
          <DS.FieldDescription>Select which terms you agree to.</DS.FieldDescription>
          <DS.FieldGroup>
            <DS.Field orientation='horizontal'>
              <DS.Checkbox defaultChecked>
                <DS.CheckboxIndicator />
                <DS.CheckboxLabel>I accept the terms and conditions</DS.CheckboxLabel>
                <DS.CheckboxDescription>
                  You must agree to our terms to continue.
                </DS.CheckboxDescription>
              </DS.Checkbox>
            </DS.Field>
            <DS.Field orientation='horizontal'>
              <DS.Checkbox>
                <DS.CheckboxIndicator />
                <DS.CheckboxLabel>Subscribe to newsletter</DS.CheckboxLabel>
                <DS.CheckboxDescription>
                  Get weekly updates and exclusive offers.
                </DS.CheckboxDescription>
              </DS.Checkbox>
            </DS.Field>
            <DS.Field orientation='horizontal'>
              <DS.Checkbox defaultChecked>
                <DS.CheckboxIndicator />
                <DS.CheckboxLabel>Share usage data</DS.CheckboxLabel>
                <DS.CheckboxDescription>Help us improve our services.</DS.CheckboxDescription>
              </DS.Checkbox>
            </DS.Field>
          </DS.FieldGroup>
        </DS.FieldSet>
      </div>
    </div>
  </DS.VStack>
);

/** The trigger is labelled and described by the Field; a FieldLabel click opens it, as UI SDK's. */
export const Selects: Story = () => {
  // DS: Selects (from components/Field/Field.stories.tsx)
  const countriesCollection = DS.createListCollection({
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
  const languagesCollection = DS.createListCollection({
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
  const timezonesCollection = DS.createListCollection({
    items: [
      { value: 'utc-8', label: 'Pacific Time (UTC-8)' },
      { value: 'utc-5', label: 'Eastern Time (UTC-5)' },
      { value: 'utc', label: 'UTC' },
      { value: 'utc+1', label: 'Central European Time (UTC+1)' },
      { value: 'utc+8', label: 'China Standard Time (UTC+8)' },
      { value: 'utc+9', label: 'Japan Standard Time (UTC+9)' },
    ],
  });

  return (
    <DS.VStack gap={32}>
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
        <div className='min-w-320'>
          <DS.FieldSet>
            <DS.FieldLegend>Regional Settings</DS.FieldLegend>
            <DS.FieldDescription>
              Configure your location and language preferences.
            </DS.FieldDescription>
            <DS.FieldGroup>
              <DS.Field>
                <DS.FieldLabel>Country</DS.FieldLabel>
                <DS.Select collection={countriesCollection}>
                  <DS.SelectButton placeholder='Select a country' />
                  <DS.SelectPositioner>
                    <DS.SelectContent>
                      {countriesCollection.items.map(country => (
                        <DS.SelectOption key={country.value} item={country}>
                          <DS.SelectOptionText>{country.label}</DS.SelectOptionText>
                        </DS.SelectOption>
                      ))}
                    </DS.SelectContent>
                  </DS.SelectPositioner>
                </DS.Select>
                <DS.FieldDescription>
                  Your country determines available features.
                </DS.FieldDescription>
              </DS.Field>
              <DS.Field>
                <DS.FieldLabel>Language</DS.FieldLabel>
                <DS.Select collection={languagesCollection}>
                  <DS.SelectButton placeholder='Select a language' />
                  <DS.SelectPositioner>
                    <DS.SelectContent>
                      {languagesCollection.items.map(language => (
                        <DS.SelectOption key={language.value} item={language}>
                          <DS.SelectOptionText>{language.label}</DS.SelectOptionText>
                        </DS.SelectOption>
                      ))}
                    </DS.SelectContent>
                  </DS.SelectPositioner>
                </DS.Select>
                <DS.FieldDescription>Choose your preferred language.</DS.FieldDescription>
              </DS.Field>
              <DS.Field>
                <DS.FieldLabel>Timezone</DS.FieldLabel>
                <DS.Select collection={timezonesCollection}>
                  <DS.SelectButton placeholder='Select a timezone' />
                  <DS.SelectPositioner>
                    <DS.SelectContent>
                      {timezonesCollection.items.map(timezone => (
                        <DS.SelectOption key={timezone.value} item={timezone}>
                          <DS.SelectOptionText>{timezone.label}</DS.SelectOptionText>
                        </DS.SelectOption>
                      ))}
                    </DS.SelectContent>
                  </DS.SelectPositioner>
                </DS.Select>
                <DS.FieldDescription>
                  All times will be displayed in this timezone.
                </DS.FieldDescription>
              </DS.Field>
            </DS.FieldGroup>
          </DS.FieldSet>
        </div>
      </div>
    </DS.VStack>
  );
};

/**
 * Each NumberInput input is its Field's control part: the label's `for`, the description and the
 * steppers' `aria-controls` name it (Ark's does too). Zag parses the DS percent field's
 * `defaultValue='10'` with the percent format, so it shows 10% (value 0.1, `defaultValue={0.1}`
 * here). Its `max={100}` means 10,000% (End goes there), while its description says 100%: a DS
 * story quirk, kept so the halves compare.
 */
export const NumberInputs: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab' className='min-w-320'>
      <p className={label}>Lab</p>
      <FieldSet>
        <FieldLegend>Product Details</FieldLegend>
        <FieldDescription>Configure your product quantity and pricing.</FieldDescription>

        <FieldGroup>
          <Field>
            <FieldLabel>Quantity</FieldLabel>
            <NumberInput defaultValue={1} min={1} max={100} />
            <FieldDescription>Choose between 1 and 100 items.</FieldDescription>
          </Field>
          <Field>
            <FieldLabel>Price per unit</FieldLabel>
            <NumberInput
              defaultValue={99.99}
              step={0.01}
              formatOptions={{ style: 'currency', currency: 'USD' }}
            />
            <FieldDescription>Set the price for each unit.</FieldDescription>
          </Field>
          <Field>
            <FieldLabel>Discount percentage</FieldLabel>
            <NumberInput
              defaultValue={0.1}
              min={0}
              max={100}
              formatOptions={{ style: 'percent' }}
            />
            <FieldDescription>Apply a discount from 0% to 100%.</FieldDescription>
          </Field>
        </FieldGroup>
      </FieldSet>
    </div>
    {/* DS: NumberInputs (from components/Field/Field.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='min-w-320'>
        <DS.FieldSet>
          <DS.FieldLegend>Product Details</DS.FieldLegend>
          <DS.FieldDescription>Configure your product quantity and pricing.</DS.FieldDescription>
          <DS.FieldGroup>
            <DS.Field>
              <DS.FieldLabel>Quantity</DS.FieldLabel>
              <DS.NumberInput defaultValue='1' min={1} max={100} />
              <DS.FieldDescription>Choose between 1 and 100 items.</DS.FieldDescription>
            </DS.Field>
            <DS.Field>
              <DS.FieldLabel>Price per unit</DS.FieldLabel>
              <DS.NumberInput
                defaultValue='99.99'
                step={0.01}
                formatOptions={{ style: 'currency', currency: 'USD' }}
              />
              <DS.FieldDescription>Set the price for each unit.</DS.FieldDescription>
            </DS.Field>
            <DS.Field>
              <DS.FieldLabel>Discount percentage</DS.FieldLabel>
              <DS.NumberInput
                defaultValue='10'
                min={0}
                max={100}
                formatOptions={{ style: 'percent' }}
              />
              <DS.FieldDescription>Apply a discount from 0% to 100%.</DS.FieldDescription>
            </DS.Field>
          </DS.FieldGroup>
        </DS.FieldSet>
      </div>
    </div>
  </DS.VStack>
);
