import { type ChangeEvent, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { Button } from '../../../../components/Button';
import { HStack, VStack } from '../../../../components/Stack';
import { Text } from '../../../../components/Text';
import { TestIdProvider } from '../../../../utils/testId';
import { FilterInputDateValueMenu } from './index';

const DESCRIPTION = [
  'The lab FilterInput date value menu (lab-internal, the first piece of the FilterInput twin): the lab DropdownMenu with an inline lab Calendar, presets, the input header, Reset and Apply.',
  'Its DS counterpart has no story of its own: compare with `Inputs/FilterInput/Composition` → Default, field `Last Seen`, operator `is` or `between`.',
  'Named: the typed text or chip date only starts the view (OB-F1 fix), preset keys answer only with focus in the calendar (OB-F3 fix), presets resolve at the press (OB-F2 fix).',
].join(' ');

const meta = {
  title: 'Behaviors Lab/Components/FilterInputDateValueMenu',
  component: FilterInputDateValueMenu,
  parameters: {
    layout: 'padded',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof FilterInputDateValueMenu>;

export default meta;

type Story = StoryFn<typeof meta>;

const SINGLE_CHIP = '2026-03-15';
const RANGE_CHIP: [string, string] = ['2026-03-10', '2026-03-20'];

// The chip's inline-edit text (`filterText`): a date typed here moves the view.
const textClass =
  'h-32 w-160 rounded-8 border border-border-primary px-8 text-sm text-text-primary bg-bg-surface-1';

/** `is`: one date. The menu starts closed; Open shows it on the chip's month. */
export const Single: Story = () => {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(SINGLE_CHIP);
  const [text, setText] = useState('');
  const handleText = (event: ChangeEvent<HTMLInputElement>) => setText(event.target.value);
  const handleOpen = () => setOpen(true);
  const handleClose = () => setOpen(false);
  const handleSelect = (next: string) => {
    setValue(next);
    setOpen(false);
  };
  return (
    <VStack gap={12} align='start'>
      <HStack gap={12} align='center'>
        <Button
          data-testid='open'
          variant='outline'
          color='neutral'
          size='small'
          onClick={handleOpen}
        >
          Open
        </Button>
        <Text size='sm' data-testid='value'>
          {value}
        </Text>
        <input
          data-testid='text'
          aria-label='Date text'
          className={textClass}
          value={text}
          onChange={handleText}
        />
      </HStack>
      <TestIdProvider value='menu'>
        <FilterInputDateValueMenu
          open={open}
          onOpenChange={setOpen}
          onEscape={handleClose}
          onSelect={handleSelect}
          initialValue={value}
          filterText={text}
        />
      </TestIdProvider>
    </VStack>
  );
};

/** `between`: two dates, two months. */
export const Range: Story = () => {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState<[string, string]>(RANGE_CHIP);
  const [text, setText] = useState('');
  const handleText = (event: ChangeEvent<HTMLInputElement>) => setText(event.target.value);
  const handleOpen = () => setOpen(true);
  const handleClose = () => setOpen(false);
  const handleSelect = () => undefined;
  const handleRangeSelect = (from: string, to: string) => {
    setValue([from, to]);
    setOpen(false);
  };
  return (
    <VStack gap={12} align='start'>
      <HStack gap={12} align='center'>
        <Button
          data-testid='open'
          variant='outline'
          color='neutral'
          size='small'
          onClick={handleOpen}
        >
          Open
        </Button>
        <Text size='sm' data-testid='value'>
          {value.join(' – ')}
        </Text>
        <input
          data-testid='text'
          aria-label='Date text'
          className={textClass}
          value={text}
          onChange={handleText}
        />
      </HStack>
      <TestIdProvider value='menu'>
        <FilterInputDateValueMenu
          open={open}
          onOpenChange={setOpen}
          onEscape={handleClose}
          onSelect={handleSelect}
          onRangeSelect={handleRangeSelect}
          range
          initialRangeValue={value}
          filterText={text}
        />
      </TestIdProvider>
    </VStack>
  );
};
