import { type FC, useMemo, useRef, useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import * as DSFilterInput from '../../../../components/FilterInput';
import {
  createStatusCodeInputFilter,
  createStatusCodeNormalizer,
  createStatusCodeSuggestions,
  createStatusCodeValidator,
} from '../../../../components/FilterInput/lib/statusCode';
import type { Condition, FieldMetadata } from '../../../../components/FilterInput/types';
import { ChevronDown } from '../../../../icons';
import * as DS from '../../../../index';
import { Button } from '../../Button';
import { FilterInputFieldMenu, type FilterInputFieldMenuProps } from '../FilterInputMenu';

const DESCRIPTION = [
  'The field-picking menu `FilterInput` opens on focus, shown here on its own.',
  'It is internal — the pattern owns its open state and anchors it to the input or the chip being edited — so these stories stand it up behind a `Button` to give it something to hang off. Reach for `FilterInput`, not this.',
  'Click the trigger to open, click it again or press Escape to close.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/FilterInput/FilterInputFieldMenu',
  component: FilterInputFieldMenu,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: DESCRIPTION,
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    fields: {
      description: 'Array of available fields to display',
    },
    onSelect: {
      description: 'Callback when a field is selected',
    },
    open: {
      control: 'boolean',
      description: 'Whether the menu is open',
    },
  },
} satisfies Meta<typeof FilterInputFieldMenu>;

export default meta;

const label = 'text-xs text-text-secondary mb-8';
// Every story renders its own harness, so the meta carries no default args.

const noop = () => {
  // Stories only need the menu to close; FilterInput does the real work.
};

// Sample field metadata for stories
const sampleFields: FieldMetadata[] = [
  {
    name: 'status',
    label: 'Status',
    type: 'enum',
    description: 'Request status',
  },
  {
    name: 'severity',
    label: 'Severity',
    type: 'enum',
    description: 'Attack severity level',
  },
  {
    name: 'location',
    label: 'Location',
    type: 'string',
    description: 'Geographic location',
  },
  {
    name: 'http_status_code',
    label: 'HTTP status code',
    type: 'integer',
    description: 'HTTP response status code',
    getSuggestions: createStatusCodeSuggestions(),
    validate: createStatusCodeValidator(),
    acceptChar: createStatusCodeInputFilter(),
    normalize: createStatusCodeNormalizer(),
  },
  {
    name: 'impact',
    label: 'Impact',
    type: 'string',
    description: 'Impact level',
  },
  {
    name: 'network',
    label: 'Network',
    type: 'string',
    description: 'Network identifier',
  },
  {
    name: 'endpoint',
    label: 'Endpoint',
    type: 'string',
    description: 'API endpoint path',
  },
  {
    name: 'hostname',
    label: 'Hostname',
    type: 'string',
    description: 'Server hostname',
  },
  {
    name: 'parameter',
    label: 'Parameter',
    type: 'string',
    description: 'Request parameter name',
  },
  {
    name: 'blocking_status',
    label: 'Blocking status',
    type: 'enum',
    description: 'Blocking/monitoring status',
  },
  {
    name: 'cwe',
    label: 'CWE',
    type: 'string',
    description: 'Common Weakness Enumeration ID',
  },
];
const dsSampleFields: DS.FieldMetadata[] = [
  {
    name: 'status',
    label: 'Status',
    type: 'enum',
    description: 'Request status',
  },
  {
    name: 'severity',
    label: 'Severity',
    type: 'enum',
    description: 'Attack severity level',
  },
  {
    name: 'location',
    label: 'Location',
    type: 'string',
    description: 'Geographic location',
  },
  {
    name: 'http_status_code',
    label: 'HTTP status code',
    type: 'integer',
    description: 'HTTP response status code',
    getSuggestions: DSFilterInput.createStatusCodeSuggestions(),
    validate: DSFilterInput.createStatusCodeValidator(),
    acceptChar: DSFilterInput.createStatusCodeInputFilter(),
    normalize: DSFilterInput.createStatusCodeNormalizer(),
  },
  {
    name: 'impact',
    label: 'Impact',
    type: 'string',
    description: 'Impact level',
  },
  {
    name: 'network',
    label: 'Network',
    type: 'string',
    description: 'Network identifier',
  },
  {
    name: 'endpoint',
    label: 'Endpoint',
    type: 'string',
    description: 'API endpoint path',
  },
  {
    name: 'hostname',
    label: 'Hostname',
    type: 'string',
    description: 'Server hostname',
  },
  {
    name: 'parameter',
    label: 'Parameter',
    type: 'string',
    description: 'Request parameter name',
  },
  {
    name: 'blocking_status',
    label: 'Blocking status',
    type: 'enum',
    description: 'Blocking/monitoring status',
  },
  {
    name: 'cwe',
    label: 'CWE',
    type: 'string',
    description: 'Common Weakness Enumeration ID',
  },
];

/** The plain list — every field in the config, label first, whatever its type. */
export const Default: StoryFn = () => {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const positioning = {
    placement: 'bottom-start' as const,
    gutter: 4,
    getAnchorRect: () => triggerRef.current?.getBoundingClientRect() ?? null,
  };

  const handleTriggerClick = () => setOpen(isOpen => !isOpen);
  const handleEscape = () => setOpen(false);
  const handleSelect = () => setOpen(false);
  // DS: Default (from components/FilterInput/stories/FilterInputFieldMenu.stories.tsx)
  const [dsOpen, setDsOpen] = useState(false);
  const dsTriggerRef = useRef<HTMLButtonElement>(null);
  const dsPositioning = useMemo(
    () => ({
      placement: 'bottom-start' as const,
      gutter: 4,
      getAnchorRect: () => dsTriggerRef.current?.getBoundingClientRect() ?? null,
    }),
    [],
  );
  const handleDsTriggerClick = () => setDsOpen(isOpen => !isOpen);
  const handleDsEscape = () => setDsOpen(false);
  const handleDsSelect = () => setDsOpen(false);

  return (
    <div className='flex flex-col items-start gap-32'>
      <div data-testid='lab' className='w-full'>
        <p className={label}>Lab</p>
        <div className='flex items-center gap-16'>
          <Button
            ref={triggerRef}
            variant='outline'
            color='neutral'
            data-testid='field-menu-trigger'
            onClick={handleTriggerClick}
          >
            Add filter
            <ChevronDown />
          </Button>

          <FilterInputFieldMenu
            data-testid='field-menu'
            fields={sampleFields}
            open={open}
            onOpenChange={setOpen}
            onEscape={handleEscape}
            positioning={positioning}
            onSelect={handleSelect}
          />
        </div>
      </div>
      <div data-testid='ds' className='w-full'>
        <p className={label}>DS</p>
        <div className='flex items-center gap-16'>
          <DS.Button
            ref={dsTriggerRef}
            variant='outline'
            color='neutral'
            data-testid='field-menu-trigger'
            onClick={handleDsTriggerClick}
          >
            Add filter
            <ChevronDown />
          </DS.Button>
          <DS.FilterInputFieldMenu
            data-testid='field-menu'
            fields={dsSampleFields}
            open={dsOpen}
            onOpenChange={setDsOpen}
            onEscape={handleDsEscape}
            positioning={dsPositioning}
            onSelect={handleDsSelect}
          />
        </div>
      </div>
    </div>
  );
};

/** A short config, to check the menu does not pad itself out. */
export const FewFields: StoryFn = () => {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const positioning = {
    placement: 'bottom-start' as const,
    gutter: 4,
    getAnchorRect: () => triggerRef.current?.getBoundingClientRect() ?? null,
  };

  const handleTriggerClick = () => setOpen(isOpen => !isOpen);
  const handleEscape = () => setOpen(false);
  const handleSelect = () => setOpen(false);
  // DS: FewFields (from components/FilterInput/stories/FilterInputFieldMenu.stories.tsx)
  const [dsOpen, setDsOpen] = useState(false);
  const dsTriggerRef = useRef<HTMLButtonElement>(null);
  const dsPositioning = useMemo(
    () => ({
      placement: 'bottom-start' as const,
      gutter: 4,
      getAnchorRect: () => dsTriggerRef.current?.getBoundingClientRect() ?? null,
    }),
    [],
  );
  const handleDsTriggerClick = () => setDsOpen(isOpen => !isOpen);
  const handleDsEscape = () => setDsOpen(false);
  const handleDsSelect = () => setDsOpen(false);

  return (
    <div className='flex flex-col items-start gap-32'>
      <div data-testid='lab' className='w-full'>
        <p className={label}>Lab</p>
        <div className='flex items-center gap-16'>
          <Button
            ref={triggerRef}
            variant='outline'
            color='neutral'
            data-testid='field-menu-trigger'
            onClick={handleTriggerClick}
          >
            Add filter
            <ChevronDown />
          </Button>

          <FilterInputFieldMenu
            data-testid='field-menu'
            fields={sampleFields.slice(0, 5)}
            open={open}
            onOpenChange={setOpen}
            onEscape={handleEscape}
            positioning={positioning}
            onSelect={handleSelect}
          />
        </div>
      </div>
      <div data-testid='ds' className='w-full'>
        <p className={label}>DS</p>
        <div className='flex items-center gap-16'>
          <DS.Button
            ref={dsTriggerRef}
            variant='outline'
            color='neutral'
            data-testid='field-menu-trigger'
            onClick={handleDsTriggerClick}
          >
            Add filter
            <ChevronDown />
          </DS.Button>
          <DS.FilterInputFieldMenu
            data-testid='field-menu'
            fields={dsSampleFields.slice(0, 5)}
            open={dsOpen}
            onOpenChange={setDsOpen}
            onEscape={handleDsEscape}
            positioning={dsPositioning}
            onSelect={handleDsSelect}
          />
        </div>
      </div>
    </div>
  );
};

/**
 * `open={false}` renders nothing at all — no collapsed shell, no placeholder — so
 * this frame is deliberately empty. It is the one story with no trigger.
 */
export const Closed: StoryFn<FilterInputFieldMenuProps> = args => (
  <div className='flex flex-col items-start gap-32'>
    <div data-testid='lab' className='w-full'>
      <p className={label}>Lab</p>
      <FilterInputFieldMenu {...args} />
    </div>
    {/* DS: Closed (from components/FilterInput/stories/FilterInputFieldMenu.stories.tsx) with its own args */}
    <div data-testid='ds' className='w-full'>
      <p className={label}>DS</p>
      <DS.FilterInputFieldMenu fields={dsSampleFields} open={false} onSelect={noop} />
    </div>
  </div>
);
Closed.args = {
  fields: sampleFields,
  open: false,
  onSelect: noop,
};

/** Selection wired up, so you can watch which field the menu hands back. */
export const Interactive: StoryFn = () => {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<FieldMetadata | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const positioning = {
    placement: 'bottom-start' as const,
    gutter: 4,
    getAnchorRect: () => triggerRef.current?.getBoundingClientRect() ?? null,
  };

  const handleTriggerClick = () => setOpen(isOpen => !isOpen);
  const handleEscape = () => setOpen(false);
  const handleSelect = (field: FieldMetadata) => {
    setSelected(field);
    setOpen(false);
  };
  // DS: Interactive (from components/FilterInput/stories/FilterInputFieldMenu.stories.tsx)
  const [dsOpen, setDsOpen] = useState(false);
  const [dsSelected, setDsSelected] = useState<DS.FieldMetadata | null>(null);
  const dsTriggerRef = useRef<HTMLButtonElement>(null);
  const dsPositioning = useMemo(
    () => ({
      placement: 'bottom-start' as const,
      gutter: 4,
      getAnchorRect: () => dsTriggerRef.current?.getBoundingClientRect() ?? null,
    }),
    [],
  );
  const handleDsTriggerClick = () => setDsOpen(isOpen => !isOpen);
  const handleDsEscape = () => setDsOpen(false);
  const handleDsSelect = (field: DS.FieldMetadata) => {
    setDsSelected(field);
    setDsOpen(false);
  };

  return (
    <div className='flex flex-col items-start gap-32'>
      <div data-testid='lab' className='w-full'>
        <p className={label}>Lab</p>
        <div className='flex items-center gap-16'>
          <Button
            ref={triggerRef}
            variant='outline'
            color='neutral'
            data-testid='field-menu-trigger'
            onClick={handleTriggerClick}
          >
            Add filter
            <ChevronDown />
          </Button>
          {selected && <span className='sb-annotation'>selected: {selected.label}</span>}

          <FilterInputFieldMenu
            data-testid='field-menu'
            fields={sampleFields}
            open={open}
            onOpenChange={setOpen}
            onEscape={handleEscape}
            positioning={positioning}
            onSelect={handleSelect}
          />
        </div>
      </div>
      <div data-testid='ds' className='w-full'>
        <p className={label}>DS</p>
        <div className='flex items-center gap-16'>
          <DS.Button
            ref={dsTriggerRef}
            variant='outline'
            color='neutral'
            data-testid='field-menu-trigger'
            onClick={handleDsTriggerClick}
          >
            Add filter
            <ChevronDown />
          </DS.Button>
          {dsSelected && <span className='sb-annotation'>selected: {dsSelected.label}</span>}
          <DS.FilterInputFieldMenu
            data-testid='field-menu'
            fields={dsSampleFields}
            open={dsOpen}
            onOpenChange={setDsOpen}
            onEscape={handleDsEscape}
            positioning={dsPositioning}
            onSelect={handleDsSelect}
          />
        </div>
      </div>
    </div>
  );
};

/** Typing filters the list by label and name, case-insensitively — try “status” or “CWE”. */
export const WithSearch: StoryFn = () => {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const positioning = {
    placement: 'bottom-start' as const,
    gutter: 4,
    getAnchorRect: () => triggerRef.current?.getBoundingClientRect() ?? null,
  };

  const handleTriggerClick = () => setOpen(isOpen => !isOpen);
  const handleEscape = () => setOpen(false);
  const handleSelect = () => setOpen(false);
  // DS: WithSearch (from components/FilterInput/stories/FilterInputFieldMenu.stories.tsx)
  const [dsOpen, setDsOpen] = useState(false);
  const dsTriggerRef = useRef<HTMLButtonElement>(null);
  const dsPositioning = useMemo(
    () => ({
      placement: 'bottom-start' as const,
      gutter: 4,
      getAnchorRect: () => dsTriggerRef.current?.getBoundingClientRect() ?? null,
    }),
    [],
  );
  const handleDsTriggerClick = () => setDsOpen(isOpen => !isOpen);
  const handleDsEscape = () => setDsOpen(false);
  const handleDsSelect = () => setDsOpen(false);

  return (
    <div className='flex flex-col items-start gap-32'>
      <div data-testid='lab' className='w-full'>
        <p className={label}>Lab</p>
        <div className='flex items-center gap-16'>
          <Button
            ref={triggerRef}
            variant='outline'
            color='neutral'
            data-testid='field-menu-trigger'
            onClick={handleTriggerClick}
          >
            Add filter
            <ChevronDown />
          </Button>

          <FilterInputFieldMenu
            data-testid='field-menu'
            fields={sampleFields}
            open={open}
            onOpenChange={setOpen}
            onEscape={handleEscape}
            positioning={positioning}
            onSelect={handleSelect}
          />
        </div>
      </div>
      <div data-testid='ds' className='w-full'>
        <p className={label}>DS</p>
        <div className='flex items-center gap-16'>
          <DS.Button
            ref={dsTriggerRef}
            variant='outline'
            color='neutral'
            data-testid='field-menu-trigger'
            onClick={handleDsTriggerClick}
          >
            Add filter
            <ChevronDown />
          </DS.Button>
          <DS.FilterInputFieldMenu
            data-testid='field-menu'
            fields={dsSampleFields}
            open={dsOpen}
            onOpenChange={setDsOpen}
            onEscape={handleDsEscape}
            positioning={dsPositioning}
            onSelect={handleDsSelect}
          />
        </div>
      </div>
    </div>
  );
};

const recentConditions: Condition[] = [
  { type: 'condition', field: 'status', operator: '=', value: 'Blocked' },
  { type: 'condition', field: 'http_status_code', operator: '>', value: 400 },
  { type: 'condition', field: 'location', operator: '=', value: 'US' },
];

const dsRecentConditions: DS.Condition[] = [
  { type: 'condition', field: 'status', operator: '=', value: 'Blocked' },
  { type: 'condition', field: 'http_status_code', operator: '>', value: 400 },
  { type: 'condition', field: 'location', operator: '=', value: 'US' },
];

/**
 * `recentConditions` puts the last few filters back at the top, capped at three —
 * what keeps a fifty-field menu usable day to day. Each row replays the whole
 * condition, not just the field.
 */
export const WithRecentFields: StoryFn = () => {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const positioning = {
    placement: 'bottom-start' as const,
    gutter: 4,
    getAnchorRect: () => triggerRef.current?.getBoundingClientRect() ?? null,
  };

  const handleTriggerClick = () => setOpen(isOpen => !isOpen);
  const handleEscape = () => setOpen(false);
  const handleSelect = () => setOpen(false);
  // DS: WithRecentFields (from components/FilterInput/stories/FilterInputFieldMenu.stories.tsx)
  const [dsOpen, setDsOpen] = useState(false);
  const dsTriggerRef = useRef<HTMLButtonElement>(null);
  const dsPositioning = useMemo(
    () => ({
      placement: 'bottom-start' as const,
      gutter: 4,
      getAnchorRect: () => dsTriggerRef.current?.getBoundingClientRect() ?? null,
    }),
    [],
  );
  const handleDsTriggerClick = () => setDsOpen(isOpen => !isOpen);
  const handleDsEscape = () => setDsOpen(false);
  const handleDsSelect = () => setDsOpen(false);

  return (
    <div className='flex flex-col items-start gap-32'>
      <div data-testid='lab' className='w-full'>
        <p className={label}>Lab</p>
        <div className='flex items-center gap-16'>
          <Button
            ref={triggerRef}
            variant='outline'
            color='neutral'
            data-testid='field-menu-trigger'
            onClick={handleTriggerClick}
          >
            Add filter
            <ChevronDown />
          </Button>

          <FilterInputFieldMenu
            data-testid='field-menu'
            fields={sampleFields}
            recentConditions={recentConditions}
            open={open}
            onOpenChange={setOpen}
            onEscape={handleEscape}
            positioning={positioning}
            onSelect={handleSelect}
          />
        </div>
      </div>
      <div data-testid='ds' className='w-full'>
        <p className={label}>DS</p>
        <div className='flex items-center gap-16'>
          <DS.Button
            ref={dsTriggerRef}
            variant='outline'
            color='neutral'
            data-testid='field-menu-trigger'
            onClick={handleDsTriggerClick}
          >
            Add filter
            <ChevronDown />
          </DS.Button>
          <DS.FilterInputFieldMenu
            data-testid='field-menu'
            fields={dsSampleFields}
            recentConditions={dsRecentConditions}
            open={dsOpen}
            onOpenChange={setDsOpen}
            onEscape={handleDsEscape}
            positioning={dsPositioning}
            onSelect={handleDsSelect}
          />
        </div>
      </div>
    </div>
  );
};

/** A curated suggestions section, for the handful of fields most people reach for first. */
export const WithSuggestions: StoryFn = () => {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const positioning = {
    placement: 'bottom-start' as const,
    gutter: 4,
    getAnchorRect: () => triggerRef.current?.getBoundingClientRect() ?? null,
  };

  const handleTriggerClick = () => setOpen(isOpen => !isOpen);
  const handleEscape = () => setOpen(false);
  const handleSelect = () => setOpen(false);
  // DS: WithSuggestions (from components/FilterInput/stories/FilterInputFieldMenu.stories.tsx)
  const [dsOpen, setDsOpen] = useState(false);
  const dsTriggerRef = useRef<HTMLButtonElement>(null);
  const dsPositioning = useMemo(
    () => ({
      placement: 'bottom-start' as const,
      gutter: 4,
      getAnchorRect: () => dsTriggerRef.current?.getBoundingClientRect() ?? null,
    }),
    [],
  );
  const handleDsTriggerClick = () => setDsOpen(isOpen => !isOpen);
  const handleDsEscape = () => setDsOpen(false);
  const handleDsSelect = () => setDsOpen(false);

  return (
    <div className='flex flex-col items-start gap-32'>
      <div data-testid='lab' className='w-full'>
        <p className={label}>Lab</p>
        <div className='flex items-center gap-16'>
          <Button
            ref={triggerRef}
            variant='outline'
            color='neutral'
            data-testid='field-menu-trigger'
            onClick={handleTriggerClick}
          >
            Add filter
            <ChevronDown />
          </Button>

          <FilterInputFieldMenu
            data-testid='field-menu'
            fields={sampleFields}
            suggestedFields={sampleFields.slice(0, 3)}
            open={open}
            onOpenChange={setOpen}
            onEscape={handleEscape}
            positioning={positioning}
            onSelect={handleSelect}
          />
        </div>
      </div>
      <div data-testid='ds' className='w-full'>
        <p className={label}>DS</p>
        <div className='flex items-center gap-16'>
          <DS.Button
            ref={dsTriggerRef}
            variant='outline'
            color='neutral'
            data-testid='field-menu-trigger'
            onClick={handleDsTriggerClick}
          >
            Add filter
            <ChevronDown />
          </DS.Button>
          <DS.FilterInputFieldMenu
            data-testid='field-menu'
            fields={dsSampleFields}
            suggestedFields={dsSampleFields.slice(0, 3)}
            open={dsOpen}
            onOpenChange={setDsOpen}
            onEscape={handleDsEscape}
            positioning={dsPositioning}
            onSelect={handleDsSelect}
          />
        </div>
      </div>
    </div>
  );
};

/**
 * Fields under labelled group headers, in array order, with anything left out of
 * every group falling into a trailing headerless section — here, `CWE`.
 */
export const WithGroups: StoryFn = () => {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const positioning = {
    placement: 'bottom-start' as const,
    gutter: 4,
    getAnchorRect: () => triggerRef.current?.getBoundingClientRect() ?? null,
  };

  const handleTriggerClick = () => setOpen(isOpen => !isOpen);
  const handleEscape = () => setOpen(false);
  const handleSelect = () => setOpen(false);
  // DS: WithGroups (from components/FilterInput/stories/FilterInputFieldMenu.stories.tsx)
  const [dsOpen, setDsOpen] = useState(false);
  const dsTriggerRef = useRef<HTMLButtonElement>(null);
  const dsPositioning = useMemo(
    () => ({
      placement: 'bottom-start' as const,
      gutter: 4,
      getAnchorRect: () => dsTriggerRef.current?.getBoundingClientRect() ?? null,
    }),
    [],
  );
  const handleDsTriggerClick = () => setDsOpen(isOpen => !isOpen);
  const handleDsEscape = () => setDsOpen(false);
  const handleDsSelect = () => setDsOpen(false);

  return (
    <div className='flex flex-col items-start gap-32'>
      <div data-testid='lab' className='w-full'>
        <p className={label}>Lab</p>
        <div className='flex items-center gap-16'>
          <Button
            ref={triggerRef}
            variant='outline'
            color='neutral'
            data-testid='field-menu-trigger'
            onClick={handleTriggerClick}
          >
            Add filter
            <ChevronDown />
          </Button>

          <FilterInputFieldMenu
            data-testid='field-menu'
            fields={sampleFields}
            fieldGroups={[
              { label: 'Threat classification', fields: ['status', 'severity', 'blocking_status'] },
              {
                label: 'Request features',
                fields: ['http_status_code', 'endpoint', 'hostname', 'parameter'],
              },
              { label: 'Source and identity', fields: ['location', 'network', 'impact'] },
            ]}
            open={open}
            onOpenChange={setOpen}
            onEscape={handleEscape}
            positioning={positioning}
            onSelect={handleSelect}
          />
        </div>
      </div>
      <div data-testid='ds' className='w-full'>
        <p className={label}>DS</p>
        <div className='flex items-center gap-16'>
          <DS.Button
            ref={dsTriggerRef}
            variant='outline'
            color='neutral'
            data-testid='field-menu-trigger'
            onClick={handleDsTriggerClick}
          >
            Add filter
            <ChevronDown />
          </DS.Button>
          <DS.FilterInputFieldMenu
            data-testid='field-menu'
            fields={dsSampleFields}
            fieldGroups={[
              { label: 'Threat classification', fields: ['status', 'severity', 'blocking_status'] },
              {
                label: 'Request features',
                fields: ['http_status_code', 'endpoint', 'hostname', 'parameter'],
              },
              { label: 'Source and identity', fields: ['location', 'network', 'impact'] },
            ]}
            open={dsOpen}
            onOpenChange={setDsOpen}
            onEscape={handleDsEscape}
            positioning={dsPositioning}
            onSelect={handleDsSelect}
          />
        </div>
      </div>
    </div>
  );
};

const describedFields: FieldMetadata[] = [
  {
    name: 'attack_type',
    label: 'Attack type',
    type: 'enum',
    description: 'Filter by the high-level category of the detected attack (e.g. SQLi, XSS, BOLA).',
  },
  {
    name: 'parameter',
    label: 'Parameter',
    type: 'string',
    description: 'Filter by the request parameter where the malicious payload was detected.',
    example: 'header.user-agent\npost.user[*].name',
  },
  {
    name: 'status_code',
    label: 'Status code',
    type: 'string',
    description: 'Filter by the HTTP response status code returned to the attacker.',
    example: '200, 4XX, 5XX',
  },
  {
    name: 'no_desc',
    label: 'No description field',
    type: 'string',
  },
];

const dsDescribedFields: DS.FieldMetadata[] = [
  {
    name: 'attack_type',
    label: 'Attack type',
    type: 'enum',
    description: 'Filter by the high-level category of the detected attack (e.g. SQLi, XSS, BOLA).',
  },
  {
    name: 'parameter',
    label: 'Parameter',
    type: 'string',
    description: 'Filter by the request parameter where the malicious payload was detected.',
    example: 'header.user-agent\npost.user[*].name',
  },
  {
    name: 'status_code',
    label: 'Status code',
    type: 'string',
    description: 'Filter by the HTTP response status code returned to the attacker.',
    example: '200, 4XX, 5XX',
  },
  {
    name: 'no_desc',
    label: 'No description field',
    type: 'string',
  },
];

/** Hovering or keyboard-focusing a row opens a popover beside the menu with the description and, where the value format is not obvious, an example. A row with no description opens nothing, and group headers are inert. */
export const WithDescriptions: StoryFn = () => {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const positioning = {
    placement: 'bottom-start' as const,
    gutter: 4,
    getAnchorRect: () => triggerRef.current?.getBoundingClientRect() ?? null,
  };

  const handleTriggerClick = () => setOpen(isOpen => !isOpen);
  const handleEscape = () => setOpen(false);
  const handleSelect = () => setOpen(false);
  // DS: WithDescriptions (from components/FilterInput/stories/FilterInputFieldMenu.stories.tsx)
  const [dsOpen, setDsOpen] = useState(false);
  const dsTriggerRef = useRef<HTMLButtonElement>(null);
  const dsPositioning = useMemo(
    () => ({
      placement: 'bottom-start' as const,
      gutter: 4,
      getAnchorRect: () => dsTriggerRef.current?.getBoundingClientRect() ?? null,
    }),
    [],
  );
  const handleDsTriggerClick = () => setDsOpen(isOpen => !isOpen);
  const handleDsEscape = () => setDsOpen(false);
  const handleDsSelect = () => setDsOpen(false);

  return (
    <div className='flex flex-col items-start gap-32'>
      <div data-testid='lab' className='w-full'>
        <p className={label}>Lab</p>
        <div className='flex items-center gap-16'>
          <Button
            ref={triggerRef}
            variant='outline'
            color='neutral'
            data-testid='field-menu-trigger'
            onClick={handleTriggerClick}
          >
            Add filter
            <ChevronDown />
          </Button>

          <FilterInputFieldMenu
            data-testid='field-menu'
            fields={describedFields}
            fieldGroups={[
              {
                label: 'Threat classification',
                fields: ['attack_type', 'parameter', 'status_code', 'no_desc'],
              },
            ]}
            open={open}
            onOpenChange={setOpen}
            onEscape={handleEscape}
            positioning={positioning}
            onSelect={handleSelect}
          />
        </div>
      </div>
      <div data-testid='ds' className='w-full'>
        <p className={label}>DS</p>
        <div className='flex items-center gap-16'>
          <DS.Button
            ref={dsTriggerRef}
            variant='outline'
            color='neutral'
            data-testid='field-menu-trigger'
            onClick={handleDsTriggerClick}
          >
            Add filter
            <ChevronDown />
          </DS.Button>
          <DS.FilterInputFieldMenu
            data-testid='field-menu'
            fields={dsDescribedFields}
            fieldGroups={[
              {
                label: 'Threat classification',
                fields: ['attack_type', 'parameter', 'status_code', 'no_desc'],
              },
            ]}
            open={dsOpen}
            onOpenChange={setDsOpen}
            onEscape={handleDsEscape}
            positioning={dsPositioning}
            onSelect={handleDsSelect}
          />
        </div>
      </div>
    </div>
  );
};

const manyDescribedFields: FieldMetadata[] = Array.from({ length: 20 }, (_, i) => ({
  name: `field_${i}`,
  label: `Field ${i}`,
  type: 'string',
  description: `Filter by field ${i}.`,
}));

const dsManyDescribedFields: DS.FieldMetadata[] = Array.from({ length: 20 }, (_, i) => ({
  name: `field_${i}`,
  label: `Field ${i}`,
  type: 'string',
  description: `Filter by field ${i}.`,
}));

/** A described list long enough to scroll, for checking the popover keeps up with the cursor and the keyboard. */
export const WithScrollableDescriptions: StoryFn = () => {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const positioning = {
    placement: 'bottom-start' as const,
    gutter: 4,
    getAnchorRect: () => triggerRef.current?.getBoundingClientRect() ?? null,
  };

  const handleTriggerClick = () => setOpen(isOpen => !isOpen);
  const handleEscape = () => setOpen(false);
  const handleSelect = () => setOpen(false);
  // DS: WithScrollableDescriptions (from components/FilterInput/stories/FilterInputFieldMenu.stories.tsx)
  const [dsOpen, setDsOpen] = useState(false);
  const dsTriggerRef = useRef<HTMLButtonElement>(null);
  const dsPositioning = useMemo(
    () => ({
      placement: 'bottom-start' as const,
      gutter: 4,
      getAnchorRect: () => dsTriggerRef.current?.getBoundingClientRect() ?? null,
    }),
    [],
  );
  const handleDsTriggerClick = () => setDsOpen(isOpen => !isOpen);
  const handleDsEscape = () => setDsOpen(false);
  const handleDsSelect = () => setDsOpen(false);

  return (
    <div className='flex flex-col items-start gap-32'>
      <div data-testid='lab' className='w-full'>
        <p className={label}>Lab</p>
        <div className='flex items-center gap-16'>
          <Button
            ref={triggerRef}
            variant='outline'
            color='neutral'
            data-testid='field-menu-trigger'
            onClick={handleTriggerClick}
          >
            Add filter
            <ChevronDown />
          </Button>

          <FilterInputFieldMenu
            data-testid='field-menu'
            fields={manyDescribedFields}
            open={open}
            onOpenChange={setOpen}
            onEscape={handleEscape}
            positioning={positioning}
            onSelect={handleSelect}
          />
        </div>
      </div>
      <div data-testid='ds' className='w-full'>
        <p className={label}>DS</p>
        <div className='flex items-center gap-16'>
          <DS.Button
            ref={dsTriggerRef}
            variant='outline'
            color='neutral'
            data-testid='field-menu-trigger'
            onClick={handleDsTriggerClick}
          >
            Add filter
            <ChevronDown />
          </DS.Button>
          <DS.FilterInputFieldMenu
            data-testid='field-menu'
            fields={dsManyDescribedFields}
            open={dsOpen}
            onOpenChange={setDsOpen}
            onEscape={handleDsEscape}
            positioning={dsPositioning}
            onSelect={handleDsSelect}
          />
        </div>
      </div>
    </div>
  );
};

/**
 * Both props set, and only Recent renders — the two shortcut sections are
 * mutually exclusive, so suggestions are the fallback for someone with no
 * history rather than a second row of shortcuts.
 */
export const WithRecentAndSuggestions: StoryFn = () => {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const positioning = {
    placement: 'bottom-start' as const,
    gutter: 4,
    getAnchorRect: () => triggerRef.current?.getBoundingClientRect() ?? null,
  };

  const handleTriggerClick = () => setOpen(isOpen => !isOpen);
  const handleEscape = () => setOpen(false);
  const handleSelect = () => setOpen(false);
  // DS: WithRecentAndSuggestions (from components/FilterInput/stories/FilterInputFieldMenu.stories.tsx)
  const [dsOpen, setDsOpen] = useState(false);
  const dsTriggerRef = useRef<HTMLButtonElement>(null);
  const dsPositioning = useMemo(
    () => ({
      placement: 'bottom-start' as const,
      gutter: 4,
      getAnchorRect: () => dsTriggerRef.current?.getBoundingClientRect() ?? null,
    }),
    [],
  );
  const handleDsTriggerClick = () => setDsOpen(isOpen => !isOpen);
  const handleDsEscape = () => setDsOpen(false);
  const handleDsSelect = () => setDsOpen(false);

  return (
    <div className='flex flex-col items-start gap-32'>
      <div data-testid='lab' className='w-full'>
        <p className={label}>Lab</p>
        <div className='flex items-center gap-16'>
          <Button
            ref={triggerRef}
            variant='outline'
            color='neutral'
            data-testid='field-menu-trigger'
            onClick={handleTriggerClick}
          >
            Add filter
            <ChevronDown />
          </Button>

          <FilterInputFieldMenu
            data-testid='field-menu'
            fields={sampleFields}
            recentConditions={recentConditions.slice(0, 2)}
            suggestedFields={sampleFields.slice(0, 2)}
            open={open}
            onOpenChange={setOpen}
            onEscape={handleEscape}
            positioning={positioning}
            onSelect={handleSelect}
          />
        </div>
      </div>
      <div data-testid='ds' className='w-full'>
        <p className={label}>DS</p>
        <div className='flex items-center gap-16'>
          <DS.Button
            ref={dsTriggerRef}
            variant='outline'
            color='neutral'
            data-testid='field-menu-trigger'
            onClick={handleDsTriggerClick}
          >
            Add filter
            <ChevronDown />
          </DS.Button>
          <DS.FilterInputFieldMenu
            data-testid='field-menu'
            fields={dsSampleFields}
            recentConditions={dsRecentConditions.slice(0, 2)}
            suggestedFields={dsSampleFields.slice(0, 2)}
            open={dsOpen}
            onOpenChange={setDsOpen}
            onEscape={handleDsEscape}
            positioning={dsPositioning}
            onSelect={handleDsSelect}
          />
        </div>
      </div>
    </div>
  );
};
