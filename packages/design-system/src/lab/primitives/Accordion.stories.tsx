import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  AccordionContent,
  AccordionHeading,
  AccordionIndicator,
  AccordionItem,
  AccordionRoot,
  AccordionTrigger,
} from '@wallarm-org/behaviors/react';

const meta = {
  title: 'Behaviors Lab/Primitives/Accordion',
  component: AccordionRoot,
  parameters: {
    docs: {
      description: {
        component:
          'Unstyled Accordion primitive on the behaviors kernel (APG `accordion`): header buttons inside headings, each in the tab order; Enter/Space toggle, ArrowUp/ArrowDown/Home/End move between headers (wrapping), disabled items are skipped. `onValueChange(value, details)` can veto with `details.cancel()`. A panel open at mount carries no `data-state`, so it does not animate in; a closing panel stays shown until its close animation ends (as Ark). Utility classes are only for readability.',
      },
    },
  },
} satisfies Meta<typeof AccordionRoot>;

export default meta;

const SECTIONS = [
  { value: 'a', title: 'Shipping' },
  { value: 'b', title: 'Returns' },
  { value: 'c', title: 'Warranty' },
];

const triggerClass =
  'flex w-full items-center gap-8 px-12 py-8 text-left hover:bg-states-primary-hover disabled:opacity-50 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus-primary';
const indicatorClass = 'inline-block transition-transform data-[state=open]:rotate-90';

export const Single: StoryFn<typeof meta> = () => (
  <AccordionRoot data-testid='accordion' defaultValue={['a']} className='w-320'>
    {SECTIONS.map(section => (
      <AccordionItem key={section.value} value={section.value}>
        <AccordionHeading>
          <AccordionTrigger value={section.value} className={triggerClass}>
            <AccordionIndicator value={section.value} className={indicatorClass}>
              ›
            </AccordionIndicator>
            {section.title}
          </AccordionTrigger>
        </AccordionHeading>
        <AccordionContent value={section.value} className='px-12 pb-8'>
          {section.title} details. Opening another section closes this one; this one cannot be
          closed (not collapsible).
        </AccordionContent>
      </AccordionItem>
    ))}
  </AccordionRoot>
);

export const Collapsible: StoryFn<typeof meta> = () => (
  <AccordionRoot data-testid='accordion' collapsible className='w-320'>
    {SECTIONS.map(section => (
      <AccordionItem key={section.value} value={section.value}>
        <AccordionHeading>
          <AccordionTrigger value={section.value} className={triggerClass}>
            <AccordionIndicator value={section.value} className={indicatorClass}>
              ›
            </AccordionIndicator>
            {section.title}
          </AccordionTrigger>
        </AccordionHeading>
        <AccordionContent value={section.value} className='px-12 pb-8'>
          {section.title} details. Press the open header again to close it.
        </AccordionContent>
      </AccordionItem>
    ))}
  </AccordionRoot>
);

export const Multiple: StoryFn<typeof meta> = () => (
  <AccordionRoot data-testid='accordion' multiple defaultValue={['a', 'b']} className='w-320'>
    {SECTIONS.map(section => (
      <AccordionItem key={section.value} value={section.value}>
        <AccordionHeading>
          <AccordionTrigger value={section.value} className={triggerClass}>
            <AccordionIndicator value={section.value} className={indicatorClass}>
              ›
            </AccordionIndicator>
            {section.title}
          </AccordionTrigger>
        </AccordionHeading>
        <AccordionContent value={section.value} className='px-12 pb-8'>
          {section.title} details. Sections open and close independently.
        </AccordionContent>
      </AccordionItem>
    ))}
  </AccordionRoot>
);

export const DisabledItem: StoryFn<typeof meta> = () => (
  <AccordionRoot data-testid='accordion' collapsible className='w-320'>
    {SECTIONS.map(section => (
      <AccordionItem key={section.value} value={section.value} disabled={section.value === 'b'}>
        <AccordionHeading>
          <AccordionTrigger
            value={section.value}
            disabled={section.value === 'b'}
            className={triggerClass}
          >
            <AccordionIndicator value={section.value} className={indicatorClass}>
              ›
            </AccordionIndicator>
            {section.title}
            {section.value === 'b' ? ' (disabled)' : ''}
          </AccordionTrigger>
        </AccordionHeading>
        <AccordionContent
          value={section.value}
          disabled={section.value === 'b'}
          className='px-12 pb-8'
        >
          {section.title} details. Arrow keys skip the disabled header.
        </AccordionContent>
      </AccordionItem>
    ))}
  </AccordionRoot>
);

export const HeadingLevel: StoryFn<typeof meta> = () => (
  <AccordionRoot data-testid='accordion' headingLevel={2} collapsible className='w-320'>
    {SECTIONS.map(section => (
      <AccordionItem key={section.value} value={section.value}>
        <AccordionHeading className='text-lg font-medium'>
          <AccordionTrigger value={section.value} className={triggerClass}>
            <AccordionIndicator value={section.value} className={indicatorClass}>
              ›
            </AccordionIndicator>
            {section.title}
          </AccordionTrigger>
        </AccordionHeading>
        <AccordionContent value={section.value} className='px-12 pb-8'>
          Each header is a `role="heading"` with `aria-level="2"` (the default is 3).
        </AccordionContent>
      </AccordionItem>
    ))}
  </AccordionRoot>
);

export const VetoChange: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<string[]>(['a']);
  const [locked, setLocked] = useState(false);

  const handleLockedChange = () => setLocked(current => !current);
  const handleValueChange = (next: string[], details: { cancel(): void }) => {
    if (locked) details.cancel();
    else setValue(next);
  };

  return (
    <AccordionRoot
      data-testid='accordion'
      multiple
      value={value}
      onValueChange={handleValueChange}
      className='w-320'
    >
      <label className='flex gap-8 p-12'>
        <input
          type='checkbox'
          checked={locked}
          onChange={handleLockedChange}
          data-testid='accordion-locked'
        />
        Locked (cancel every change)
      </label>
      <p className='px-12' data-testid='accordion-value'>
        Open: {value.join(', ') || 'none'}
      </p>
      {SECTIONS.map(section => (
        <AccordionItem key={section.value} value={section.value}>
          <AccordionHeading>
            <AccordionTrigger value={section.value} className={triggerClass}>
              <AccordionIndicator value={section.value} className={indicatorClass}>
                ›
              </AccordionIndicator>
              {section.title}
            </AccordionTrigger>
          </AccordionHeading>
          <AccordionContent value={section.value} className='px-12 pb-8'>
            {section.title} details.
          </AccordionContent>
        </AccordionItem>
      ))}
    </AccordionRoot>
  );
};
