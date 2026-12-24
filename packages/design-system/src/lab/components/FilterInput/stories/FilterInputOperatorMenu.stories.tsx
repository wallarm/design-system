import { useMemo, useRef, useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import type { FilterOperator } from '../../../../components/FilterInput/types';
import { ChevronDown } from '../../../../icons';
import * as DS from '../../../../index';
import { Button } from '../../Button';
import { FilterInputOperatorMenu } from '../FilterInputMenu';

const DESCRIPTION = [
  'The operator menu, shown on its own — `FilterInput` opens it once a field is chosen, and that field’s `type` decides the list.',
  'The wording is house-fixed: you pass tokens like `is_null` and the menu renders the words, so operator labels stay the same everywhere.',
  'Click the trigger to open, click it again or press Escape to close.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/FilterInput/FilterInputOperatorMenu',
  component: FilterInputOperatorMenu,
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
    fieldType: {
      control: 'select',
      options: ['string', 'integer', 'float', 'date', 'boolean', 'enum'],
      description: 'The field type to determine which operators to show',
    },
    open: {
      control: 'boolean',
      description: 'Whether the menu is open',
    },
  },
} satisfies Meta<typeof FilterInputOperatorMenu>;

export default meta;

const label = 'text-xs text-text-secondary mb-8';

/** A string field: equality, substring matching, set membership, and the two presence checks. */
export const StringType: StoryFn = () => {
  const [open, setOpen] = useState(false);
  const [selectedOperator, setSelectedOperator] = useState<FilterOperator | undefined>(undefined);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const positioning = {
    placement: 'bottom-start' as const,
    gutter: 4,
    getAnchorRect: () => triggerRef.current?.getBoundingClientRect() ?? null,
  };
  const handleTriggerClick = () => setOpen(isOpen => !isOpen);
  const handleEscape = () => setOpen(false);
  const handleSelect = (operator: FilterOperator) => {
    setSelectedOperator(operator);
    setOpen(false);
  };
  // DS: StringType (from components/FilterInput/stories/FilterInputOperatorMenu.stories.tsx)
  const [dsOpen, setDsOpen] = useState(false);
  const [dsSelectedOperator, setDsSelectedOperator] = useState<DS.FilterOperator | undefined>(
    undefined,
  );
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
  const handleDsSelect = (operator: DS.FilterOperator) => {
    setDsSelectedOperator(operator);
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
            data-testid='operator-menu-trigger'
            onClick={handleTriggerClick}
          >
            string field
            <ChevronDown />
          </Button>

          {selectedOperator && <span className='sb-annotation'>selected: {selectedOperator}</span>}

          <FilterInputOperatorMenu
            fieldType='string'
            onSelect={handleSelect}
            open={open}
            onOpenChange={setOpen}
            onEscape={handleEscape}
            positioning={positioning}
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
            data-testid='operator-menu-trigger'
            onClick={handleDsTriggerClick}
          >
            string field
            <ChevronDown />
          </DS.Button>

          {dsSelectedOperator && (
            <span className='sb-annotation'>selected: {dsSelectedOperator}</span>
          )}

          <DS.FilterInputOperatorMenu
            fieldType='string'
            onSelect={handleDsSelect}
            open={dsOpen}
            onOpenChange={setDsOpen}
            onEscape={handleDsEscape}
            positioning={dsPositioning}
          />
        </div>
      </div>
    </div>
  );
};

/** Numbers add the comparison operators, which is the usual reason to reach for a query builder at all, with `in` below the rule as its own group. `between` is not here — it is date-only. */
export const IntegerType: StoryFn = () => {
  const [open, setOpen] = useState(false);
  const [selectedOperator, setSelectedOperator] = useState<FilterOperator | undefined>(undefined);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const positioning = {
    placement: 'bottom-start' as const,
    gutter: 4,
    getAnchorRect: () => triggerRef.current?.getBoundingClientRect() ?? null,
  };
  const handleTriggerClick = () => setOpen(isOpen => !isOpen);
  const handleEscape = () => setOpen(false);
  const handleSelect = (operator: FilterOperator) => {
    setSelectedOperator(operator);
    setOpen(false);
  };
  // DS: IntegerType (from components/FilterInput/stories/FilterInputOperatorMenu.stories.tsx)
  const [dsOpen, setDsOpen] = useState(false);
  const [dsSelectedOperator, setDsSelectedOperator] = useState<DS.FilterOperator | undefined>(
    undefined,
  );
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
  const handleDsSelect = (operator: DS.FilterOperator) => {
    setDsSelectedOperator(operator);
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
            data-testid='operator-menu-trigger'
            onClick={handleTriggerClick}
          >
            integer field
            <ChevronDown />
          </Button>

          {selectedOperator && <span className='sb-annotation'>selected: {selectedOperator}</span>}

          <FilterInputOperatorMenu
            fieldType='integer'
            onSelect={handleSelect}
            open={open}
            onOpenChange={setOpen}
            onEscape={handleEscape}
            positioning={positioning}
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
            data-testid='operator-menu-trigger'
            onClick={handleDsTriggerClick}
          >
            integer field
            <ChevronDown />
          </DS.Button>

          {dsSelectedOperator && (
            <span className='sb-annotation'>selected: {dsSelectedOperator}</span>
          )}

          <DS.FilterInputOperatorMenu
            fieldType='integer'
            onSelect={handleDsSelect}
            open={dsOpen}
            onOpenChange={setDsOpen}
            onEscape={handleDsEscape}
            positioning={dsPositioning}
          />
        </div>
      </div>
    </div>
  );
};

/** Same comparisons as integer, minus `in`: picking an exact float out of a list is not a real query. */
export const FloatType: StoryFn = () => {
  const [open, setOpen] = useState(false);
  const [selectedOperator, setSelectedOperator] = useState<FilterOperator | undefined>(undefined);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const positioning = {
    placement: 'bottom-start' as const,
    gutter: 4,
    getAnchorRect: () => triggerRef.current?.getBoundingClientRect() ?? null,
  };
  const handleTriggerClick = () => setOpen(isOpen => !isOpen);
  const handleEscape = () => setOpen(false);
  const handleSelect = (operator: FilterOperator) => {
    setSelectedOperator(operator);
    setOpen(false);
  };
  // DS: FloatType (from components/FilterInput/stories/FilterInputOperatorMenu.stories.tsx)
  const [dsOpen, setDsOpen] = useState(false);
  const [dsSelectedOperator, setDsSelectedOperator] = useState<DS.FilterOperator | undefined>(
    undefined,
  );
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
  const handleDsSelect = (operator: DS.FilterOperator) => {
    setDsSelectedOperator(operator);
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
            data-testid='operator-menu-trigger'
            onClick={handleTriggerClick}
          >
            float field
            <ChevronDown />
          </Button>

          {selectedOperator && <span className='sb-annotation'>selected: {selectedOperator}</span>}

          <FilterInputOperatorMenu
            fieldType='float'
            onSelect={handleSelect}
            open={open}
            onOpenChange={setOpen}
            onEscape={handleEscape}
            positioning={positioning}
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
            data-testid='operator-menu-trigger'
            onClick={handleDsTriggerClick}
          >
            float field
            <ChevronDown />
          </DS.Button>

          {dsSelectedOperator && (
            <span className='sb-annotation'>selected: {dsSelectedOperator}</span>
          )}

          <DS.FilterInputOperatorMenu
            fieldType='float'
            onSelect={handleDsSelect}
            open={dsOpen}
            onOpenChange={setDsOpen}
            onEscape={handleDsEscape}
            positioning={dsPositioning}
          />
        </div>
      </div>
    </div>
  );
};

/** Dates are the only type that offers `between`, so a time window is one condition rather than two, and the comparisons read as before and after. */
export const DateType: StoryFn = () => {
  const [open, setOpen] = useState(false);
  const [selectedOperator, setSelectedOperator] = useState<FilterOperator | undefined>(undefined);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const positioning = {
    placement: 'bottom-start' as const,
    gutter: 4,
    getAnchorRect: () => triggerRef.current?.getBoundingClientRect() ?? null,
  };
  const handleTriggerClick = () => setOpen(isOpen => !isOpen);
  const handleEscape = () => setOpen(false);
  const handleSelect = (operator: FilterOperator) => {
    setSelectedOperator(operator);
    setOpen(false);
  };
  // DS: DateType (from components/FilterInput/stories/FilterInputOperatorMenu.stories.tsx)
  const [dsOpen, setDsOpen] = useState(false);
  const [dsSelectedOperator, setDsSelectedOperator] = useState<DS.FilterOperator | undefined>(
    undefined,
  );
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
  const handleDsSelect = (operator: DS.FilterOperator) => {
    setDsSelectedOperator(operator);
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
            data-testid='operator-menu-trigger'
            onClick={handleTriggerClick}
          >
            date field
            <ChevronDown />
          </Button>

          {selectedOperator && <span className='sb-annotation'>selected: {selectedOperator}</span>}

          <FilterInputOperatorMenu
            fieldType='date'
            onSelect={handleSelect}
            open={open}
            onOpenChange={setOpen}
            onEscape={handleEscape}
            positioning={positioning}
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
            data-testid='operator-menu-trigger'
            onClick={handleDsTriggerClick}
          >
            date field
            <ChevronDown />
          </DS.Button>

          {dsSelectedOperator && (
            <span className='sb-annotation'>selected: {dsSelectedOperator}</span>
          )}

          <DS.FilterInputOperatorMenu
            fieldType='date'
            onSelect={handleDsSelect}
            open={dsOpen}
            onOpenChange={setDsOpen}
            onEscape={handleDsEscape}
            positioning={dsPositioning}
          />
        </div>
      </div>
    </div>
  );
};

/** A boolean offers is / is not and the presence checks, and nothing else is worth asking. */
export const BooleanType: StoryFn = () => {
  const [open, setOpen] = useState(false);
  const [selectedOperator, setSelectedOperator] = useState<FilterOperator | undefined>(undefined);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const positioning = {
    placement: 'bottom-start' as const,
    gutter: 4,
    getAnchorRect: () => triggerRef.current?.getBoundingClientRect() ?? null,
  };
  const handleTriggerClick = () => setOpen(isOpen => !isOpen);
  const handleEscape = () => setOpen(false);
  const handleSelect = (operator: FilterOperator) => {
    setSelectedOperator(operator);
    setOpen(false);
  };
  // DS: BooleanType (from components/FilterInput/stories/FilterInputOperatorMenu.stories.tsx)
  const [dsOpen, setDsOpen] = useState(false);
  const [dsSelectedOperator, setDsSelectedOperator] = useState<DS.FilterOperator | undefined>(
    undefined,
  );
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
  const handleDsSelect = (operator: DS.FilterOperator) => {
    setDsSelectedOperator(operator);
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
            data-testid='operator-menu-trigger'
            onClick={handleTriggerClick}
          >
            boolean field
            <ChevronDown />
          </Button>

          {selectedOperator && <span className='sb-annotation'>selected: {selectedOperator}</span>}

          <FilterInputOperatorMenu
            fieldType='boolean'
            onSelect={handleSelect}
            open={open}
            onOpenChange={setOpen}
            onEscape={handleEscape}
            positioning={positioning}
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
            data-testid='operator-menu-trigger'
            onClick={handleDsTriggerClick}
          >
            boolean field
            <ChevronDown />
          </DS.Button>

          {dsSelectedOperator && (
            <span className='sb-annotation'>selected: {dsSelectedOperator}</span>
          )}

          <DS.FilterInputOperatorMenu
            fieldType='boolean'
            onSelect={handleDsSelect}
            open={dsOpen}
            onOpenChange={setDsOpen}
            onEscape={handleDsEscape}
            positioning={dsPositioning}
          />
        </div>
      </div>
    </div>
  );
};

/** An enum trades comparison for set membership: is one of / is not one of is the operator that earns its place here. */
export const EnumType: StoryFn = () => {
  const [open, setOpen] = useState(false);
  const [selectedOperator, setSelectedOperator] = useState<FilterOperator | undefined>(undefined);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const positioning = {
    placement: 'bottom-start' as const,
    gutter: 4,
    getAnchorRect: () => triggerRef.current?.getBoundingClientRect() ?? null,
  };
  const handleTriggerClick = () => setOpen(isOpen => !isOpen);
  const handleEscape = () => setOpen(false);
  const handleSelect = (operator: FilterOperator) => {
    setSelectedOperator(operator);
    setOpen(false);
  };
  // DS: EnumType (from components/FilterInput/stories/FilterInputOperatorMenu.stories.tsx)
  const [dsOpen, setDsOpen] = useState(false);
  const [dsSelectedOperator, setDsSelectedOperator] = useState<DS.FilterOperator | undefined>(
    undefined,
  );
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
  const handleDsSelect = (operator: DS.FilterOperator) => {
    setDsSelectedOperator(operator);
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
            data-testid='operator-menu-trigger'
            onClick={handleTriggerClick}
          >
            enum field
            <ChevronDown />
          </Button>

          {selectedOperator && <span className='sb-annotation'>selected: {selectedOperator}</span>}

          <FilterInputOperatorMenu
            fieldType='enum'
            onSelect={handleSelect}
            open={open}
            onOpenChange={setOpen}
            onEscape={handleEscape}
            positioning={positioning}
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
            data-testid='operator-menu-trigger'
            onClick={handleDsTriggerClick}
          >
            enum field
            <ChevronDown />
          </DS.Button>

          {dsSelectedOperator && (
            <span className='sb-annotation'>selected: {dsSelectedOperator}</span>
          )}

          <DS.FilterInputOperatorMenu
            fieldType='enum'
            onSelect={handleDsSelect}
            open={dsOpen}
            onOpenChange={setDsOpen}
            onEscape={handleDsEscape}
            positioning={dsPositioning}
          />
        </div>
      </div>
    </div>
  );
};

/** Selection wired up, with the chosen operator echoed beside the trigger. */
export const Interactive: StoryFn = () => {
  const [open, setOpen] = useState(false);
  const [selectedOperator, setSelectedOperator] = useState<FilterOperator | undefined>(undefined);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const positioning = {
    placement: 'bottom-start' as const,
    gutter: 4,
    getAnchorRect: () => triggerRef.current?.getBoundingClientRect() ?? null,
  };
  const handleTriggerClick = () => setOpen(isOpen => !isOpen);
  const handleEscape = () => setOpen(false);
  const handleSelect = (operator: FilterOperator) => {
    setSelectedOperator(operator);
    setOpen(false);
  };
  // DS: Interactive (from components/FilterInput/stories/FilterInputOperatorMenu.stories.tsx)
  const [dsOpen, setDsOpen] = useState(false);
  const [dsSelectedOperator, setDsSelectedOperator] = useState<DS.FilterOperator | undefined>(
    undefined,
  );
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
  const handleDsSelect = (operator: DS.FilterOperator) => {
    setDsSelectedOperator(operator);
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
            data-testid='operator-menu-trigger'
            onClick={handleTriggerClick}
          >
            string field
            <ChevronDown />
          </Button>

          {selectedOperator && <span className='sb-annotation'>selected: {selectedOperator}</span>}

          <FilterInputOperatorMenu
            fieldType='string'
            onSelect={handleSelect}
            open={open}
            onOpenChange={setOpen}
            onEscape={handleEscape}
            positioning={positioning}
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
            data-testid='operator-menu-trigger'
            onClick={handleDsTriggerClick}
          >
            string field
            <ChevronDown />
          </DS.Button>

          {dsSelectedOperator && (
            <span className='sb-annotation'>selected: {dsSelectedOperator}</span>
          )}

          <DS.FilterInputOperatorMenu
            fieldType='string'
            onSelect={handleDsSelect}
            open={dsOpen}
            onOpenChange={setDsOpen}
            onEscape={handleDsEscape}
            positioning={dsPositioning}
          />
        </div>
      </div>
    </div>
  );
};

/** Arrow keys move, Enter selects, Escape closes — the menu is fully operable without a pointer once the trigger has opened it. */
export const KeyboardNavigation: StoryFn = () => {
  const [open, setOpen] = useState(false);
  const [selectedOperator, setSelectedOperator] = useState<FilterOperator | undefined>(undefined);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const positioning = {
    placement: 'bottom-start' as const,
    gutter: 4,
    getAnchorRect: () => triggerRef.current?.getBoundingClientRect() ?? null,
  };
  const handleTriggerClick = () => setOpen(isOpen => !isOpen);
  const handleEscape = () => setOpen(false);
  const handleSelect = (operator: FilterOperator) => {
    setSelectedOperator(operator);
    setOpen(false);
  };
  // DS: KeyboardNavigation (from components/FilterInput/stories/FilterInputOperatorMenu.stories.tsx)
  const [dsOpen, setDsOpen] = useState(false);
  const [dsSelectedOperator, setDsSelectedOperator] = useState<DS.FilterOperator | undefined>(
    undefined,
  );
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
  const handleDsSelect = (operator: DS.FilterOperator) => {
    setDsSelectedOperator(operator);
    setDsOpen(false);
  };

  return (
    <div className='flex flex-col items-start gap-32'>
      <div data-testid='lab' className='w-full'>
        <p className={label}>Lab</p>
        <div className='flex flex-col gap-8'>
          <p className='sb-annotation'>↑ ↓ navigate · Enter selects · Esc closes</p>
          <div className='flex items-center gap-16'>
            <Button
              ref={triggerRef}
              variant='outline'
              color='neutral'
              data-testid='operator-menu-trigger'
              onClick={handleTriggerClick}
            >
              string field
              <ChevronDown />
            </Button>

            {selectedOperator && (
              <span className='sb-annotation'>selected: {selectedOperator}</span>
            )}

            <FilterInputOperatorMenu
              fieldType='string'
              onSelect={handleSelect}
              open={open}
              onOpenChange={setOpen}
              onEscape={handleEscape}
              positioning={positioning}
            />
          </div>
        </div>
      </div>
      <div data-testid='ds' className='w-full'>
        <p className={label}>DS</p>
        <div className='flex flex-col gap-8'>
          <p className='sb-annotation'>↑ ↓ navigate · Enter selects · Esc closes</p>
          <div className='flex items-center gap-16'>
            <DS.Button
              ref={dsTriggerRef}
              variant='outline'
              color='neutral'
              data-testid='operator-menu-trigger'
              onClick={handleDsTriggerClick}
            >
              string field
              <ChevronDown />
            </DS.Button>

            {dsSelectedOperator && (
              <span className='sb-annotation'>selected: {dsSelectedOperator}</span>
            )}

            <DS.FilterInputOperatorMenu
              fieldType='string'
              onSelect={handleDsSelect}
              open={dsOpen}
              onOpenChange={setDsOpen}
              onEscape={handleDsEscape}
              positioning={dsPositioning}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
