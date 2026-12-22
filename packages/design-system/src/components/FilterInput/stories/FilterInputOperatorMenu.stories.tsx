import { useMemo, useRef, useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { ChevronDown } from '../../../icons';
import { Button } from '../../Button';
import { FilterInputOperatorMenu } from '../FilterInputMenu';
import type { FilterOperator } from '../types';

const DESCRIPTION = [
  'The operator menu, shown on its own — `FilterInput` opens it once a field is chosen, and that field’s `type` decides the list.',
  'The wording is house-fixed: you pass tokens like `is_null` and the menu renders the words, so operator labels stay the same everywhere.',
  'Click the trigger to open, click it again or press Escape to close.',
].join(' ');

const meta = {
  title: 'Inputs/FilterInput/FilterInputOperatorMenu',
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

/** A string field: equality, substring matching, set membership, and the two presence checks. */
export const StringType: StoryFn = () => {
  const [open, setOpen] = useState(false);
  const [selectedOperator, setSelectedOperator] = useState<FilterOperator | undefined>(undefined);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const positioning = useMemo(
    () => ({
      placement: 'bottom-start' as const,
      gutter: 4,
      getAnchorRect: () => triggerRef.current?.getBoundingClientRect() ?? null,
    }),
    [],
  );

  const handleTriggerClick = () => setOpen(isOpen => !isOpen);
  const handleEscape = () => setOpen(false);
  const handleSelect = (operator: FilterOperator) => {
    setSelectedOperator(operator);
    setOpen(false);
  };

  return (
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
  );
};

/** Numbers add the comparison operators, which is the usual reason to reach for a query builder at all, with `in` below the rule as its own group. `between` is not here — it is date-only. */
export const IntegerType: StoryFn = () => {
  const [open, setOpen] = useState(false);
  const [selectedOperator, setSelectedOperator] = useState<FilterOperator | undefined>(undefined);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const positioning = useMemo(
    () => ({
      placement: 'bottom-start' as const,
      gutter: 4,
      getAnchorRect: () => triggerRef.current?.getBoundingClientRect() ?? null,
    }),
    [],
  );

  const handleTriggerClick = () => setOpen(isOpen => !isOpen);
  const handleEscape = () => setOpen(false);
  const handleSelect = (operator: FilterOperator) => {
    setSelectedOperator(operator);
    setOpen(false);
  };

  return (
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
  );
};

/** Same comparisons as integer, minus `in`: picking an exact float out of a list is not a real query. */
export const FloatType: StoryFn = () => {
  const [open, setOpen] = useState(false);
  const [selectedOperator, setSelectedOperator] = useState<FilterOperator | undefined>(undefined);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const positioning = useMemo(
    () => ({
      placement: 'bottom-start' as const,
      gutter: 4,
      getAnchorRect: () => triggerRef.current?.getBoundingClientRect() ?? null,
    }),
    [],
  );

  const handleTriggerClick = () => setOpen(isOpen => !isOpen);
  const handleEscape = () => setOpen(false);
  const handleSelect = (operator: FilterOperator) => {
    setSelectedOperator(operator);
    setOpen(false);
  };

  return (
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
  );
};

/** Dates are the only type that offers `between`, so a time window is one condition rather than two, and the comparisons read as before and after. */
export const DateType: StoryFn = () => {
  const [open, setOpen] = useState(false);
  const [selectedOperator, setSelectedOperator] = useState<FilterOperator | undefined>(undefined);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const positioning = useMemo(
    () => ({
      placement: 'bottom-start' as const,
      gutter: 4,
      getAnchorRect: () => triggerRef.current?.getBoundingClientRect() ?? null,
    }),
    [],
  );

  const handleTriggerClick = () => setOpen(isOpen => !isOpen);
  const handleEscape = () => setOpen(false);
  const handleSelect = (operator: FilterOperator) => {
    setSelectedOperator(operator);
    setOpen(false);
  };

  return (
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
  );
};

/** A boolean offers is / is not and the presence checks, and nothing else is worth asking. */
export const BooleanType: StoryFn = () => {
  const [open, setOpen] = useState(false);
  const [selectedOperator, setSelectedOperator] = useState<FilterOperator | undefined>(undefined);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const positioning = useMemo(
    () => ({
      placement: 'bottom-start' as const,
      gutter: 4,
      getAnchorRect: () => triggerRef.current?.getBoundingClientRect() ?? null,
    }),
    [],
  );

  const handleTriggerClick = () => setOpen(isOpen => !isOpen);
  const handleEscape = () => setOpen(false);
  const handleSelect = (operator: FilterOperator) => {
    setSelectedOperator(operator);
    setOpen(false);
  };

  return (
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
  );
};

/** An enum trades comparison for set membership: is one of / is not one of is the operator that earns its place here. */
export const EnumType: StoryFn = () => {
  const [open, setOpen] = useState(false);
  const [selectedOperator, setSelectedOperator] = useState<FilterOperator | undefined>(undefined);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const positioning = useMemo(
    () => ({
      placement: 'bottom-start' as const,
      gutter: 4,
      getAnchorRect: () => triggerRef.current?.getBoundingClientRect() ?? null,
    }),
    [],
  );

  const handleTriggerClick = () => setOpen(isOpen => !isOpen);
  const handleEscape = () => setOpen(false);
  const handleSelect = (operator: FilterOperator) => {
    setSelectedOperator(operator);
    setOpen(false);
  };

  return (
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
  );
};

/** Selection wired up, with the chosen operator echoed beside the trigger. */
export const Interactive: StoryFn = () => {
  const [open, setOpen] = useState(false);
  const [selectedOperator, setSelectedOperator] = useState<FilterOperator | undefined>(undefined);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const positioning = useMemo(
    () => ({
      placement: 'bottom-start' as const,
      gutter: 4,
      getAnchorRect: () => triggerRef.current?.getBoundingClientRect() ?? null,
    }),
    [],
  );

  const handleTriggerClick = () => setOpen(isOpen => !isOpen);
  const handleEscape = () => setOpen(false);
  const handleSelect = (operator: FilterOperator) => {
    setSelectedOperator(operator);
    setOpen(false);
  };

  return (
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
  );
};

/** Arrow keys move, Enter selects, Escape closes — the menu is fully operable without a pointer once the trigger has opened it. */
export const KeyboardNavigation: StoryFn = () => {
  const [open, setOpen] = useState(false);
  const [selectedOperator, setSelectedOperator] = useState<FilterOperator | undefined>(undefined);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const positioning = useMemo(
    () => ({
      placement: 'bottom-start' as const,
      gutter: 4,
      getAnchorRect: () => triggerRef.current?.getBoundingClientRect() ?? null,
    }),
    [],
  );

  const handleTriggerClick = () => setOpen(isOpen => !isOpen);
  const handleEscape = () => setOpen(false);
  const handleSelect = (operator: FilterOperator) => {
    setSelectedOperator(operator);
    setOpen(false);
  };

  return (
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
  );
};
