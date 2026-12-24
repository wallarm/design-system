import * as React from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { fn } from 'storybook/test';

import * as DSFilterInputFilterInputField from '../../../../components/FilterInput/FilterInputField';
import { MockFilterInputProvider as DsMockFilterInputProvider } from '../../../../components/FilterInput/stories/mockFilterInputContext';
import * as DS from '../../../../index';
import {
  FilterInputChip,
  type FilterInputChipProps,
  FilterInputConnectorChip,
} from '../FilterInputField';
import { MockFilterInputProvider } from './mockFilterInputContext';

const onRemove = fn().mockName('onRemove');
const onRemoveShouldNotFire = fn().mockName('onRemoveShouldNotFire');

const DESCRIPTION = [
  'The chip `FilterInput` renders for each committed condition — attribute, operator, value — exported for rare custom builds.',
  'The pattern creates, edits and removes these itself, so reach for `FilterInput` rather than assembling chips by hand; these stories exist to check the chip states.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/FilterInput/FilterInputChip',
  component: FilterInputChip,
  parameters: {
    docs: {
      description: {
        component: DESCRIPTION,
      },
    },
  },
  tags: ['autodocs'],
  args: {
    'data-testid': 'filter-input-chip',
  },
  argTypes: {
    attribute: {
      control: 'text',
      description: 'The attribute name',
    },
    operator: {
      control: 'text',
      description: 'The operator',
    },
    value: {
      control: 'text',
      description: 'The value',
    },
    invalidSegment: {
      control: 'boolean',
      description: 'Whether the chip has a validation error',
    },
  },
} satisfies Meta<typeof FilterInputChip>;

export default meta;

const label = 'text-xs text-text-secondary mb-8';
const noop = () => undefined;

const Template: StoryFn<typeof FilterInputChip> = (args: FilterInputChipProps) => (
  <FilterInputChip {...args} />
);

/** The three segments a chip is made of; inside `FilterInput` each one is separately clickable, which is how a committed filter gets edited. */
export const Default = Template.bind({});
Default.args = {
  attribute: 'Attribute',
  operator: 'operator',
  value: 'Value',
  invalidSegment: false,
};

/** `invalidSegment` (DS `error`) reddens the chip for a value that was rejected. It is presentational only — the expression underneath is unchanged. */
export const WithError = Template.bind({});
WithError.args = {
  attribute: 'Attribute',
  operator: 'operator',
  value: 'Value',
  invalidSegment: true,
};

/** Long text in both segments. The chip caps at 320px; segments size to their content, with the attribute capped at 180px and the value guaranteed 60px minimum. When space is tight, the attribute shrinks first (since the value is what the filter matches on), both truncating with ellipsis rather than one segment collapsing to zero. */
export const WithLongText = Template.bind({});
WithLongText.args = {
  attribute: 'Very Long Attribute Name That Should Truncate',
  operator: 'is',
  value: 'Very Long Value That Should Also Truncate With Ellipsis',
  invalidSegment: false,
  valueMaxWidth: 180,
};

/** A field with its own `valueMaxWidth` (here 500px) lifts the chip's blanket cap and lets the value segment run wide, truncating with an ellipsis only past that width — for long freeform values like parameter-path expressions (AS-1064). The full value is preserved for matching. */
export const WithValueMaxWidth = Template.bind({});
WithValueMaxWidth.args = {
  attribute: 'Parameter',
  operator: 'is',
  value: 'post.user[*].profile.settings.notification.preferences.email.frequency',
  valueMaxWidth: 500,
  invalidSegment: false,
};

/** The same chip carrying real content, which is where the segment widths actually get tested. */
export const RealisticExample = Template.bind({});
RealisticExample.args = {
  attribute: 'IP Address',
  operator: 'is',
  value: '192.168.1.1',
  invalidSegment: false,
};

/** The AND connector is itself a chip, clickable to change the join. Standalone it reads `FilterInput` context, so the story wraps it in a no-op provider. */
export const AndOperator: StoryFn = () => {
  // DS: AndOperator (from components/FilterInput/stories/FilterInputChip.stories.tsx)
  const handleDsChange = () => undefined;

  return (
    <div className='flex flex-col items-start gap-32'>
      <div data-testid='lab' className='w-full'>
        <p className={label}>Lab</p>
        <MockFilterInputProvider>
          <FilterInputConnectorChip variant='and' chipId='c-1' onChange={noop} />
        </MockFilterInputProvider>
      </div>
      <div data-testid='ds' className='w-full'>
        <p className={label}>DS</p>
        <DsMockFilterInputProvider>
          <DSFilterInputFilterInputField.FilterInputConnectorChip
            variant='and'
            chipId='c-1'
            onChange={handleDsChange}
          />
        </DsMockFilterInputProvider>
      </div>
    </div>
  );
};

/** The OR connector, same shape — which is why AND/OR needs no separate control. */
export const OrOperator: StoryFn = () => {
  // DS: OrOperator (from components/FilterInput/stories/FilterInputChip.stories.tsx)
  const handleDsChange = () => undefined;

  return (
    <div className='flex flex-col items-start gap-32'>
      <div data-testid='lab' className='w-full'>
        <p className={label}>Lab</p>
        <MockFilterInputProvider>
          <FilterInputConnectorChip variant='or' chipId='c-1' onChange={noop} />
        </MockFilterInputProvider>
      </div>
      <div data-testid='ds' className='w-full'>
        <p className={label}>DS</p>
        <DsMockFilterInputProvider>
          <DSFilterInputFilterInputField.FilterInputConnectorChip
            variant='or'
            chipId='c-1'
            onChange={handleDsChange}
          />
        </DsMockFilterInputProvider>
      </div>
    </div>
  );
};

/** Two conditions and the connector between them: what the input assembles as each chip commits. */
export const CombinedWithAnd: StoryFn = () => {
  // DS: CombinedWithAnd (from components/FilterInput/stories/FilterInputChip.stories.tsx)
  const handleDsChange = () => undefined;

  return (
    <div className='flex flex-col items-start gap-32'>
      <div data-testid='lab' className='w-full'>
        <p className={label}>Lab</p>
        <MockFilterInputProvider>
          <div className='flex items-center gap-4'>
            <FilterInputChip attribute='IP Address' operator='is' value='192.168.1.1' />
            <FilterInputConnectorChip variant='and' chipId='c-1' onChange={noop} />
            <FilterInputChip attribute='Country' operator='is' value='US' />
          </div>
        </MockFilterInputProvider>
      </div>
      <div data-testid='ds' className='w-full'>
        <p className={label}>DS</p>
        <DsMockFilterInputProvider>
          <div className='flex items-center gap-4'>
            <DS.FilterInputChip attribute='IP Address' operator='is' value='192.168.1.1' />
            <DSFilterInputFilterInputField.FilterInputConnectorChip
              variant='and'
              chipId='c-1'
              onChange={handleDsChange}
            />
            <DS.FilterInputChip attribute='Country' operator='is' value='US' />
          </div>
        </DsMockFilterInputProvider>
      </div>
    </div>
  );
};

/** The same pair joined by OR, where the connector is the only difference between two very different queries. */
export const CombinedWithOr: StoryFn = () => {
  // DS: CombinedWithOr (from components/FilterInput/stories/FilterInputChip.stories.tsx)
  const handleDsChange = () => undefined;

  return (
    <div className='flex flex-col items-start gap-32'>
      <div data-testid='lab' className='w-full'>
        <p className={label}>Lab</p>
        <MockFilterInputProvider>
          <div className='flex items-center gap-4'>
            <FilterInputChip attribute='Status' operator='is' value='Active' />
            <FilterInputConnectorChip variant='or' chipId='c-1' onChange={noop} />
            <FilterInputChip attribute='Status' operator='is' value='Pending' />
          </div>
        </MockFilterInputProvider>
      </div>
      <div data-testid='ds' className='w-full'>
        <p className={label}>DS</p>
        <DsMockFilterInputProvider>
          <div className='flex items-center gap-4'>
            <DS.FilterInputChip attribute='Status' operator='is' value='Active' />
            <DSFilterInputFilterInputField.FilterInputConnectorChip
              variant='or'
              chipId='c-1'
              onChange={handleDsChange}
            />
            <DS.FilterInputChip attribute='Status' operator='is' value='Pending' />
          </div>
        </DsMockFilterInputProvider>
      </div>
    </div>
  );
};

/** `onRemove` reveals the remove button on hover, so a resting filter row stays quiet. */
export const WithDeleteButton = Template.bind({});
WithDeleteButton.args = {
  attribute: 'IP Address',
  operator: 'is',
  value: '192.168.1.1',
  invalidSegment: false,
  onRemove,
};

/** Error plus remove — a rejected chip has to stay removable, since dropping it is usually the fastest fix. */
export const ErrorWithDelete = Template.bind({});
ErrorWithDelete.args = {
  attribute: 'Invalid Field',
  operator: 'is',
  value: 'Invalid Value',
  invalidSegment: true,
  onRemove,
};

/** Removing chips one at a time, with the connectors closing up behind them. */
export const InteractiveDeleteExample: StoryFn = () => {
  const [chips, setChips] = React.useState([
    { id: 1, attribute: 'IP Address', operator: 'is', value: '192.168.1.1' },
    { id: 2, attribute: 'Country', operator: 'is', value: 'US' },
    { id: 3, attribute: 'Status', operator: 'is', value: 'Active' },
  ]);
  const handleRemove = (id: number) => () => setChips(chips.filter(c => c.id !== id));
  // DS: InteractiveDeleteExample (from components/FilterInput/stories/FilterInputChip.stories.tsx)
  const [dsChips, setDsChips] = React.useState([
    { id: 1, attribute: 'IP Address', operator: 'is', value: '192.168.1.1' },
    { id: 2, attribute: 'Country', operator: 'is', value: 'US' },
    { id: 3, attribute: 'Status', operator: 'is', value: 'Active' },
  ]);

  return (
    <div className='flex flex-col items-start gap-32'>
      <div data-testid='lab' className='w-full'>
        <p className={label}>Lab</p>
        <MockFilterInputProvider>
          <div className='flex flex-wrap items-center gap-4'>
            {chips.map((chip, index) => (
              <React.Fragment key={chip.id}>
                {index > 0 && (
                  <FilterInputConnectorChip
                    variant='and'
                    chipId={`connector-${chip.id}`}
                    onChange={noop}
                  />
                )}
                <FilterInputChip
                  data-testid='filter-input-chip'
                  attribute={chip.attribute}
                  operator={chip.operator}
                  value={chip.value}
                  onRemove={handleRemove(chip.id)}
                />
              </React.Fragment>
            ))}
            {chips.length === 0 && (
              <p className='text-sm text-text-secondary'>All filters removed</p>
            )}
          </div>
        </MockFilterInputProvider>
      </div>
      <div data-testid='ds' className='w-full'>
        <p className={label}>DS</p>
        <DsMockFilterInputProvider>
          <div className='flex flex-wrap items-center gap-4'>
            {dsChips.map((chip, index) => (
              <React.Fragment key={chip.id}>
                {index > 0 && (
                  <DSFilterInputFilterInputField.FilterInputConnectorChip
                    variant='and'
                    chipId={`connector-${chip.id}`}
                    onChange={() => undefined}
                  />
                )}
                <DS.FilterInputChip
                  data-testid='filter-input-chip'
                  attribute={chip.attribute}
                  operator={chip.operator}
                  value={chip.value}
                  onRemove={() => setDsChips(dsChips.filter(c => c.id !== chip.id))}
                />
              </React.Fragment>
            ))}
            {dsChips.length === 0 && (
              <p className='text-sm text-text-secondary'>All filters removed</p>
            )}
          </div>
        </DsMockFilterInputProvider>
      </div>
    </div>
  );
};

// ============================================================================
// Disabled Chip Variants
// ============================================================================

/** `disabled` locks a chip: dimmed, no click, no remove, for a condition the surrounding page owns. */
export const Disabled = Template.bind({});
Disabled.args = {
  attribute: 'IP Address',
  operator: 'is',
  value: '34.74.73.20',
  disabled: true,
};

/** `disabled` wins over `onRemove` — no remove button appears, so a locked chip cannot be dropped by accident. */
export const DisabledWithOnRemove = Template.bind({});
DisabledWithOnRemove.args = {
  attribute: 'Host',
  operator: 'is',
  value: 'api.example.com',
  disabled: true,
  onRemove: onRemoveShouldNotFire,
};

/** Locked and editable chips in one row, which is what a drill-down actually looks like. */
export const DisabledAndInteractiveMix: StoryFn = () => {
  // DS: DisabledAndInteractiveMix (from components/FilterInput/stories/FilterInputChip.stories.tsx)
  const handleDsRemove = () => undefined;
  const handleDsChange = () => undefined;

  return (
    <div className='flex flex-col items-start gap-32'>
      <div data-testid='lab' className='w-full'>
        <p className={label}>Lab</p>
        <MockFilterInputProvider>
          <div className='flex items-center gap-4'>
            <FilterInputChip
              attribute='IP Address'
              operator='is'
              value='34.74.73.20'
              disabled
              onRemove={noop}
            />
            <FilterInputConnectorChip variant='and' chipId='c-1' onChange={noop} />
            <FilterInputChip attribute='Country' operator='is' value='US' onRemove={onRemove} />
          </div>
        </MockFilterInputProvider>
      </div>
      <div data-testid='ds' className='w-full'>
        <p className={label}>DS</p>
        <DsMockFilterInputProvider>
          <div className='flex items-center gap-4'>
            <DS.FilterInputChip
              attribute='IP Address'
              operator='is'
              value='34.74.73.20'
              disabled
              onRemove={handleDsRemove}
            />
            <DSFilterInputFilterInputField.FilterInputConnectorChip
              variant='and'
              chipId='c-1'
              onChange={handleDsChange}
            />
            <DS.FilterInputChip attribute='Country' operator='is' value='US' onRemove={onRemove} />
          </div>
        </DsMockFilterInputProvider>
      </div>
    </div>
  );
};

// ============================================================================
// Connector Variants
// ============================================================================

// ============================================================================
// Building Chip Variants
// ============================================================================

/** `building` is the half-made chip shown while a condition is being composed — attribute chosen, operator next. */
export const BuildingAttributeOnly: StoryFn = () => (
  <div className='flex flex-col items-start gap-32'>
    <div data-testid='lab' className='w-full'>
      <p className={label}>Lab</p>
      <FilterInputChip building attribute='IP Address' />
    </div>
    {/* DS: BuildingAttributeOnly (from components/FilterInput/stories/FilterInputChip.stories.tsx) */}
    <div data-testid='ds' className='w-full'>
      <p className={label}>DS</p>
      <DS.FilterInputChip building attribute='IP Address' />
    </div>
  </div>
);

/** One step on, waiting for a value. */
export const BuildingWithOperator: StoryFn = () => (
  <div className='flex flex-col items-start gap-32'>
    <div data-testid='lab' className='w-full'>
      <p className={label}>Lab</p>
      <FilterInputChip building attribute='IP Address' operator='is' />
    </div>
    {/* DS: BuildingWithOperator (from components/FilterInput/stories/FilterInputChip.stories.tsx) */}
    <div data-testid='ds' className='w-full'>
      <p className={label}>DS</p>
      <DS.FilterInputChip building attribute='IP Address' operator='is' />
    </div>
  </div>
);

/** All three segments filled, at the point where the chip commits and stops building. */
export const BuildingComplete: StoryFn = () => (
  <div className='flex flex-col items-start gap-32'>
    <div data-testid='lab' className='w-full'>
      <p className={label}>Lab</p>
      <FilterInputChip building attribute='IP Address' operator='is' value='192.168.1.1' />
    </div>
    {/* DS: BuildingComplete (from components/FilterInput/stories/FilterInputChip.stories.tsx) */}
    <div data-testid='ds' className='w-full'>
      <p className={label}>DS</p>
      <DS.FilterInputChip building attribute='IP Address' operator='is' value='192.168.1.1' />
    </div>
  </div>
);

// ============================================================================
// All States Showcase
// ============================================================================

/** Every chip state in one frame — the quickest way to check a visual change has not shifted one of them. */
export const AllStatesShowcase: StoryFn = () => {
  // DS: AllStatesShowcase (from components/FilterInput/stories/FilterInputChip.stories.tsx)
  const handleDsRemove = () => undefined;
  const handleDsRemove2 = () => undefined;
  const handleDsRemove3 = () => undefined;
  const handleDsChange = () => undefined;
  const handleDsChange2 = () => undefined;

  return (
    <div className='flex flex-col items-start gap-32'>
      <div data-testid='lab' className='w-full'>
        <p className={label}>Lab</p>
        <MockFilterInputProvider>
          <div className='flex flex-col gap-4'>
            {/* Chip variants */}
            <div>
              <p className='sb-annotation mb-2'>default</p>
              <div className='flex flex-wrap items-center gap-2'>
                <FilterInputChip attribute='Attribute' operator='operator' value='Value' />
                <FilterInputChip
                  attribute='Attribute'
                  operator='operator'
                  value='Value'
                  invalidSegment
                />
                <FilterInputChip
                  attribute='Attribute'
                  operator='operator'
                  value='Value'
                  onRemove={noop}
                />
                <FilterInputChip
                  attribute='Attribute'
                  operator='operator'
                  value='Value'
                  invalidSegment
                  onRemove={noop}
                />
              </div>
            </div>

            {/* Disabled chip variants */}
            <div>
              <p className='sb-annotation mb-2'>disabled</p>
              <div className='flex flex-wrap items-center gap-2'>
                <FilterInputChip
                  attribute='IP Address'
                  operator='is'
                  value='34.74.73.20'
                  disabled
                />
                <FilterInputChip
                  attribute='Host'
                  operator='is'
                  value='api.example.com'
                  disabled
                  onRemove={noop}
                />
              </div>
            </div>

            {/* Building chip variants */}
            <div>
              <p className='sb-annotation mb-2'>building</p>
              <div className='flex flex-wrap items-center gap-2'>
                <FilterInputChip building attribute='IP Address' />
                <FilterInputChip building attribute='IP Address' operator='is' />
                <FilterInputChip
                  building
                  attribute='IP Address'
                  operator='is'
                  value='192.168.1.1'
                />
              </div>
            </div>

            {/* Connector variants */}
            <div>
              <p className='sb-annotation mb-2'>connectors</p>
              <div className='flex flex-wrap items-center gap-2'>
                <FilterInputConnectorChip variant='and' chipId='c-1' onChange={noop} />
                <FilterInputConnectorChip variant='or' chipId='c-2' onChange={noop} />
              </div>
            </div>
          </div>
        </MockFilterInputProvider>
      </div>
      <div data-testid='ds' className='w-full'>
        <p className={label}>DS</p>
        <DsMockFilterInputProvider>
          <div className='flex flex-col gap-4'>
            {/* Chip variants */}
            <div>
              <p className='sb-annotation mb-2'>default</p>
              <div className='flex flex-wrap items-center gap-2'>
                <DS.FilterInputChip attribute='Attribute' operator='operator' value='Value' />
                <DS.FilterInputChip attribute='Attribute' operator='operator' value='Value' error />
                <DS.FilterInputChip
                  attribute='Attribute'
                  operator='operator'
                  value='Value'
                  onRemove={handleDsRemove}
                />
                <DS.FilterInputChip
                  attribute='Attribute'
                  operator='operator'
                  value='Value'
                  error
                  onRemove={handleDsRemove2}
                />
              </div>
            </div>
            {/* Disabled chip variants */}
            <div>
              <p className='sb-annotation mb-2'>disabled</p>
              <div className='flex flex-wrap items-center gap-2'>
                <DS.FilterInputChip
                  attribute='IP Address'
                  operator='is'
                  value='34.74.73.20'
                  disabled
                />
                <DS.FilterInputChip
                  attribute='Host'
                  operator='is'
                  value='api.example.com'
                  disabled
                  onRemove={handleDsRemove3}
                />
              </div>
            </div>
            {/* Building chip variants */}
            <div>
              <p className='sb-annotation mb-2'>building</p>
              <div className='flex flex-wrap items-center gap-2'>
                <DS.FilterInputChip building attribute='IP Address' />
                <DS.FilterInputChip building attribute='IP Address' operator='is' />
                <DS.FilterInputChip
                  building
                  attribute='IP Address'
                  operator='is'
                  value='192.168.1.1'
                />
              </div>
            </div>
            {/* Connector variants */}
            <div>
              <p className='sb-annotation mb-2'>connectors</p>
              <div className='flex flex-wrap items-center gap-2'>
                <DSFilterInputFilterInputField.FilterInputConnectorChip
                  variant='and'
                  chipId='c-1'
                  onChange={handleDsChange}
                />
                <DSFilterInputFilterInputField.FilterInputConnectorChip
                  variant='or'
                  chipId='c-2'
                  onChange={handleDsChange2}
                />
              </div>
            </div>
          </div>
        </DsMockFilterInputProvider>
      </div>
    </div>
  );
};

/** A paired chip carries two triplets separated by a semicolon, for a field whose value means nothing without its key. */
export const Paired: StoryFn<typeof meta> = () => {
  // DS: Paired (from components/FilterInput/stories/FilterInputChip.stories.tsx)
  const handleDsRemove = () => undefined;

  return (
    <div className='flex flex-col items-start gap-32'>
      <div data-testid='lab' className='w-full'>
        <p className={label}>Lab</p>
        <FilterInputChip
          attribute='Context Param'
          operator='is'
          value='xxx'
          pair={{ attribute: 'Value', operator: 'is', value: 'yyy' }}
          onRemove={noop}
        />
      </div>
      <div data-testid='ds' className='w-full'>
        <p className={label}>DS</p>
        <DS.FilterInputChip
          attribute='Context Param'
          operator='is'
          value='xxx'
          pair={{ attribute: 'Value', operator: 'is', value: 'yyy' }}
          onRemove={handleDsRemove}
        />
      </div>
    </div>
  );
};

/** The error lands on the half that is wrong — here the required second value — rather than reddening the whole chip. */
export const PairedWithError: StoryFn<typeof meta> = () => {
  // DS: PairedWithError (from components/FilterInput/stories/FilterInputChip.stories.tsx)
  const handleDsRemove = () => undefined;

  return (
    <div className='flex flex-col items-start gap-32'>
      <div data-testid='lab' className='w-full'>
        <p className={label}>Lab</p>
        <FilterInputChip
          attribute='Context Param'
          operator='is'
          value='xxx'
          pair={{ attribute: 'Value', operator: 'is', value: 'yyy', error: 'value' }}
          onRemove={noop}
        />
      </div>
      <div data-testid='ds' className='w-full'>
        <p className={label}>DS</p>
        <DS.FilterInputChip
          attribute='Context Param'
          operator='is'
          value='xxx'
          pair={{ attribute: 'Value', operator: 'is', value: 'yyy', error: 'value' }}
          onRemove={handleDsRemove}
        />
      </div>
    </div>
  );
};

/** The same cap, 380px across two triplets. The base value is held to 90px so it cannot hide its partner, but every other segment keeps its full width, so the second value is the one that gives way. */
export const PairedWithLongText: StoryFn<typeof meta> = () => {
  // DS: PairedWithLongText (from components/FilterInput/stories/FilterInputChip.stories.tsx)
  const handleDsRemove = () => undefined;

  return (
    <div className='flex flex-col items-start gap-32'>
      <div data-testid='lab' className='w-full'>
        <p className={label}>Lab</p>
        <FilterInputChip
          attribute='Context Param With A Long Name'
          operator='is'
          value='a-very-long-first-value-that-truncates'
          pair={{
            attribute: 'Value',
            operator: 'is',
            value: 'a-very-long-second-value-that-truncates',
          }}
          onRemove={noop}
        />
      </div>
      <div data-testid='ds' className='w-full'>
        <p className={label}>DS</p>
        <DS.FilterInputChip
          attribute='Context Param With A Long Name'
          operator='is'
          value='a-very-long-first-value-that-truncates'
          pair={{
            attribute: 'Value',
            operator: 'is',
            value: 'a-very-long-second-value-that-truncates',
          }}
          onRemove={handleDsRemove}
        />
      </div>
    </div>
  );
};
