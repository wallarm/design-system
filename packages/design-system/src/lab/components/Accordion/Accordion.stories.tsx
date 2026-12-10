import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { Button } from '../../../components/Button';
import { NumericBadge } from '../../../components/NumericBadge';
import { VStack } from '../../../components/Stack';
import { Text } from '../../../components/Text';
import * as DS from '../../../index';
import {
  Accordion,
  AccordionActions,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  type AccordionValueChangeDetails,
} from './index';

const DESCRIPTION = [
  'The lab Accordion (behaviors `accordion` primitive) above, today’s Ark `Accordion` story below, in the same state.',
  'Look and behavior are the same (keys, clicks, focus, the open and close animations). What differs is ARIA and API only: each header button sits in a `role="heading"` (level 3, `headingLevel` changes it), the open header that can’t collapse is `aria-disabled` (it still ignores the click, as in Ark), and the open item is `value: string | null` (or `string[]` with `multiple`) with `onValueChange(value, details)`, which can veto with `details.cancel()`.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Accordion',
  component: Accordion,
  subcomponents: { AccordionItem, AccordionTrigger, AccordionActions, AccordionContent },
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof Accordion>;

export default meta;

type Story = StoryFn<typeof meta>;

const label = 'text-xs text-text-secondary mb-8';

const sampleText =
  'The accordion component delivers large amounts of content in a small space through progressive disclosure. The user gets key details about the underlying content and can choose to expand that content within the constraints of the accordion.';
const longTitleText =
  'A really long title that should truncate gracefully without breaking the layout';

export const Primary: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab' className='w-440'>
      <p className={label}>Lab</p>
      <Accordion variant='primary' data-testid='accordion-primary'>
        <AccordionItem value='1'>
          <AccordionTrigger>Title</AccordionTrigger>
          <AccordionContent>
            <Text>{sampleText}</Text>
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value='2'>
          <AccordionTrigger>Title</AccordionTrigger>
          <AccordionContent>
            <Text>{sampleText}</Text>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
    {/* DS: Primary (from components/Accordion/Accordion.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='w-440'>
        <DS.Accordion variant='primary' data-testid='accordion-primary'>
          <DS.AccordionItem value='1'>
            <DS.AccordionTrigger>Title</DS.AccordionTrigger>
            <DS.AccordionContent>
              <DS.Text>{sampleText}</DS.Text>
            </DS.AccordionContent>
          </DS.AccordionItem>
          <DS.AccordionItem value='2'>
            <DS.AccordionTrigger>Title</DS.AccordionTrigger>
            <DS.AccordionContent>
              <DS.Text>{sampleText}</DS.Text>
            </DS.AccordionContent>
          </DS.AccordionItem>
        </DS.Accordion>
      </div>
    </div>
  </DS.VStack>
);

export const Secondary: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab' className='w-440'>
      <p className={label}>Lab</p>
      <Accordion variant='secondary' data-testid='accordion-secondary'>
        <AccordionItem value='1'>
          <AccordionTrigger>Title</AccordionTrigger>
          <AccordionContent>
            <Text>{sampleText}</Text>
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value='2'>
          <AccordionTrigger>Title</AccordionTrigger>
          <AccordionContent>
            <Text>{sampleText}</Text>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
    {/* DS: Secondary (from components/Accordion/Accordion.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='w-440'>
        <DS.Accordion variant='secondary' data-testid='accordion-secondary'>
          <DS.AccordionItem value='1'>
            <DS.AccordionTrigger>Title</DS.AccordionTrigger>
            <DS.AccordionContent>
              <DS.Text>{sampleText}</DS.Text>
            </DS.AccordionContent>
          </DS.AccordionItem>
          <DS.AccordionItem value='2'>
            <DS.AccordionTrigger>Title</DS.AccordionTrigger>
            <DS.AccordionContent>
              <DS.Text>{sampleText}</DS.Text>
            </DS.AccordionContent>
          </DS.AccordionItem>
        </DS.Accordion>
      </div>
    </div>
  </DS.VStack>
);

export const Section: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab' className='w-440'>
      <p className={label}>Lab</p>
      <Accordion variant='section' defaultValue='1' data-testid='accordion-section'>
        <AccordionItem value='1'>
          <AccordionTrigger>
            Title <NumericBadge>2</NumericBadge>
          </AccordionTrigger>
          <AccordionContent>
            <Text>{sampleText}</Text>
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value='2'>
          <AccordionTrigger>
            Title <NumericBadge>2</NumericBadge>
          </AccordionTrigger>
          <AccordionContent>
            <Text>{sampleText}</Text>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
    {/* DS: Section (from components/Accordion/Accordion.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='w-440'>
        <DS.Accordion variant='section' defaultValue={['1']} data-testid='accordion-section'>
          <DS.AccordionItem value='1'>
            <DS.AccordionTrigger>
              Title <DS.NumericBadge>2</DS.NumericBadge>
            </DS.AccordionTrigger>
            <DS.AccordionContent>
              <DS.Text>{sampleText}</DS.Text>
            </DS.AccordionContent>
          </DS.AccordionItem>
          <DS.AccordionItem value='2'>
            <DS.AccordionTrigger>
              Title <DS.NumericBadge>2</DS.NumericBadge>
            </DS.AccordionTrigger>
            <DS.AccordionContent>
              <DS.Text>{sampleText}</DS.Text>
            </DS.AccordionContent>
          </DS.AccordionItem>
        </DS.Accordion>
      </div>
    </div>
  </DS.VStack>
);

export const SectionWithActions: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab' className='w-560'>
      <p className={label}>Lab</p>
      <Accordion variant='section' defaultValue='1' data-testid='accordion-section-actions'>
        <AccordionItem value='1'>
          <AccordionTrigger>
            Title <NumericBadge>2</NumericBadge>
          </AccordionTrigger>
          <AccordionActions>
            <Button variant='ghost' size='small'>
              Delete
            </Button>
            <Button variant='outline' size='small'>
              Edit
            </Button>
          </AccordionActions>
          <AccordionContent>
            <Text>{sampleText}</Text>
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value='2'>
          <AccordionTrigger>
            Title <NumericBadge>2</NumericBadge>
          </AccordionTrigger>
          <AccordionActions>
            <Button variant='ghost' size='small'>
              Delete
            </Button>
            <Button variant='outline' size='small'>
              Edit
            </Button>
          </AccordionActions>
          <AccordionContent>
            <Text>{sampleText}</Text>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
    {/* DS: SectionWithActions (from components/Accordion/Accordion.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='w-560'>
        <DS.Accordion
          variant='section'
          defaultValue={['1']}
          data-testid='accordion-section-actions'
        >
          <DS.AccordionItem value='1'>
            <DS.AccordionTrigger>
              Title <DS.NumericBadge>2</DS.NumericBadge>
            </DS.AccordionTrigger>
            <DS.AccordionActions>
              <DS.Button variant='ghost' size='small'>
                Delete
              </DS.Button>
              <DS.Button variant='outline' size='small'>
                Edit
              </DS.Button>
            </DS.AccordionActions>
            <DS.AccordionContent>
              <DS.Text>{sampleText}</DS.Text>
            </DS.AccordionContent>
          </DS.AccordionItem>
          <DS.AccordionItem value='2'>
            <DS.AccordionTrigger>
              Title <DS.NumericBadge>2</DS.NumericBadge>
            </DS.AccordionTrigger>
            <DS.AccordionActions>
              <DS.Button variant='ghost' size='small'>
                Delete
              </DS.Button>
              <DS.Button variant='outline' size='small'>
                Edit
              </DS.Button>
            </DS.AccordionActions>
            <DS.AccordionContent>
              <DS.Text>{sampleText}</DS.Text>
            </DS.AccordionContent>
          </DS.AccordionItem>
        </DS.Accordion>
      </div>
    </div>
  </DS.VStack>
);

export const LongTitlePrimary: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab' className='w-320'>
      <p className={label}>Lab</p>
      <Accordion variant='primary' data-testid='accordion-long-title-primary'>
        <AccordionItem value='1'>
          <AccordionTrigger>{longTitleText}</AccordionTrigger>
          <AccordionContent>
            <Text>{sampleText}</Text>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
    {/* DS: LongTitlePrimary (from components/Accordion/Accordion.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='w-320'>
        <DS.Accordion variant='primary' data-testid='accordion-long-title-primary'>
          <DS.AccordionItem value='1'>
            <DS.AccordionTrigger>{longTitleText}</DS.AccordionTrigger>
            <DS.AccordionContent>
              <DS.Text>{sampleText}</DS.Text>
            </DS.AccordionContent>
          </DS.AccordionItem>
        </DS.Accordion>
      </div>
    </div>
  </DS.VStack>
);

export const LongTitleSecondary: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab' className='w-320'>
      <p className={label}>Lab</p>
      <Accordion variant='secondary' data-testid='accordion-long-title-secondary'>
        <AccordionItem value='1'>
          <AccordionTrigger>{longTitleText}</AccordionTrigger>
          <AccordionContent>
            <Text>{sampleText}</Text>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
    {/* DS: LongTitleSecondary (from components/Accordion/Accordion.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='w-320'>
        <DS.Accordion variant='secondary' data-testid='accordion-long-title-secondary'>
          <DS.AccordionItem value='1'>
            <DS.AccordionTrigger>{longTitleText}</DS.AccordionTrigger>
            <DS.AccordionContent>
              <DS.Text>{sampleText}</DS.Text>
            </DS.AccordionContent>
          </DS.AccordionItem>
        </DS.Accordion>
      </div>
    </div>
  </DS.VStack>
);

export const Multiple: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab' className='w-440'>
      <p className={label}>Lab</p>
      <Accordion
        variant='section'
        multiple
        defaultValue={['1', '2']}
        data-testid='accordion-multiple'
      >
        <AccordionItem value='1'>
          <AccordionTrigger>Section A</AccordionTrigger>
          <AccordionContent>
            <Text>{sampleText}</Text>
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value='2'>
          <AccordionTrigger>Section B</AccordionTrigger>
          <AccordionContent>
            <Text>{sampleText}</Text>
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value='3'>
          <AccordionTrigger>Section C</AccordionTrigger>
          <AccordionContent>
            <Text>{sampleText}</Text>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
    {/* DS: Multiple (from components/Accordion/Accordion.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='w-440'>
        <DS.Accordion
          variant='section'
          multiple
          defaultValue={['1', '2']}
          data-testid='accordion-multiple'
        >
          <DS.AccordionItem value='1'>
            <DS.AccordionTrigger>Section A</DS.AccordionTrigger>
            <DS.AccordionContent>
              <DS.Text>{sampleText}</DS.Text>
            </DS.AccordionContent>
          </DS.AccordionItem>
          <DS.AccordionItem value='2'>
            <DS.AccordionTrigger>Section B</DS.AccordionTrigger>
            <DS.AccordionContent>
              <DS.Text>{sampleText}</DS.Text>
            </DS.AccordionContent>
          </DS.AccordionItem>
          <DS.AccordionItem value='3'>
            <DS.AccordionTrigger>Section C</DS.AccordionTrigger>
            <DS.AccordionContent>
              <DS.Text>{sampleText}</DS.Text>
            </DS.AccordionContent>
          </DS.AccordionItem>
        </DS.Accordion>
      </div>
    </div>
  </DS.VStack>
);

export const Disabled: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab' className='w-440'>
      <p className={label}>Lab</p>
      <Accordion variant='primary' data-testid='accordion-disabled'>
        <AccordionItem value='1'>
          <AccordionTrigger>Available</AccordionTrigger>
          <AccordionContent>
            <Text>{sampleText}</Text>
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value='2' disabled>
          <AccordionTrigger>Disabled item</AccordionTrigger>
          <AccordionContent>
            <Text>{sampleText}</Text>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
    {/* DS: Disabled (from components/Accordion/Accordion.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='w-440'>
        <DS.Accordion variant='primary' data-testid='accordion-disabled'>
          <DS.AccordionItem value='1'>
            <DS.AccordionTrigger>Available</DS.AccordionTrigger>
            <DS.AccordionContent>
              <DS.Text>{sampleText}</DS.Text>
            </DS.AccordionContent>
          </DS.AccordionItem>
          <DS.AccordionItem value='2' disabled>
            <DS.AccordionTrigger>Disabled item</DS.AccordionTrigger>
            <DS.AccordionContent>
              <DS.Text>{sampleText}</DS.Text>
            </DS.AccordionContent>
          </DS.AccordionItem>
        </DS.Accordion>
      </div>
    </div>
  </DS.VStack>
);

/** Lab only: a controlled single accordion whose change can be vetoed, and `headingLevel={2}`. */
export const VetoChange: Story = () => {
  const [value, setValue] = useState<string | null>('1');
  const [locked, setLocked] = useState(false);

  const handleLockedChange = () => setLocked(current => !current);
  const handleValueChange = (next: string | null, details: AccordionValueChangeDetails) => {
    if (locked) details.cancel();
    else setValue(next);
  };

  return (
    <div data-testid='lab' className='w-440'>
      <p className={label}>Lab — open: {value ?? 'none'}</p>
      <label className='flex gap-8 mb-8 text-sm'>
        <input
          type='checkbox'
          checked={locked}
          onChange={handleLockedChange}
          data-testid='accordion-locked'
        />
        Unsaved changes (cancel every change)
      </label>
      <Accordion
        variant='section'
        headingLevel={2}
        value={value}
        onValueChange={handleValueChange}
        data-testid='accordion-veto'
      >
        <AccordionItem value='1'>
          <AccordionTrigger>Section A</AccordionTrigger>
          <AccordionContent>
            <Text>{sampleText}</Text>
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value='2'>
          <AccordionTrigger>Section B</AccordionTrigger>
          <AccordionContent>
            <Text>{sampleText}</Text>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
};
