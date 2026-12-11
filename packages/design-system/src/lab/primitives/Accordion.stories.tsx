import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { type ChangeDetails, createAccordionController } from '@wallarm-org/behaviors';
import {
  AccordionContent,
  AccordionHeading,
  AccordionIndicator,
  AccordionItem,
  AccordionRoot,
  AccordionTrigger,
} from '@wallarm-org/behaviors/react';
import { ChevronDown, ChevronRight } from '../../icons';
import {
  accordionContentInnerRecipe,
  accordionContentRecipe,
  accordionIndicatorRecipe,
  accordionTriggerRecipe,
  accordionTriggerTitleRecipe,
  buttonBaseRecipe,
  buttonRecipe,
  cn,
} from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/Accordion',
  component: AccordionRoot,
} satisfies Meta<typeof AccordionRoot>;

export default meta;

const SECTIONS = [
  { value: 'a', title: 'Shipping' },
  { value: 'b', title: 'Returns' },
  { value: 'c', title: 'Warranty' },
];

// The DS Accordion look, from its recipes. The section item keeps its own classes: the DS uses
// physical `pl`/`pr`, and these are logical sides for right to left.
const root = 'flex w-440 flex-col';
const trigger = accordionTriggerRecipe({ variant: 'primary' });
const secondaryTrigger = accordionTriggerRecipe({ variant: 'secondary' });
// The recipe styles a native `disabled`; a disabled trigger keeps focus, so it is `aria-disabled`.
const disabledTrigger = cn(
  trigger,
  'aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:hover:bg-transparent',
);
const sectionItem = cn(
  'grid w-full grid-cols-[minmax(0,1fr)_auto] items-center',
  'border-b-1 border-border-primary py-8 ps-16 pe-8 last:border-b-0',
);
const sectionHeading = 'col-start-1 row-start-1 min-w-0';
const sectionTrigger = accordionTriggerRecipe({ variant: 'section' });
const title = cn(accordionTriggerTitleRecipe({ variant: 'primary' }), 'text-start');
const indicator = accordionIndicatorRecipe({ variant: 'primary' });
const secondaryIndicator = accordionIndicatorRecipe({ variant: 'secondary' });
const sectionIndicator = accordionIndicatorRecipe({ variant: 'section' });
// `!`: the recipe's `data-[state=…]:animate-…` outranks a plain `motion-reduce:animate-none`.
const content = cn(accordionContentRecipe({ variant: 'primary' }), 'motion-reduce:animate-none!');
const sectionContent = cn(
  accordionContentRecipe({ variant: 'section' }),
  'motion-reduce:animate-none!',
);
// Padding goes on an inner box: the panel's own height animates from 0.
const body = cn(accordionContentInnerRecipe(), 'font-sans-display');
const note = 'text-sm text-text-secondary';

/** Click Returns: it opens and Shipping closes. Click Returns again: it stays open, because one section is always open. */
export const Single: StoryFn<typeof meta> = () => (
  <AccordionRoot data-testid='accordion' defaultValue={['a']} className={root}>
    {SECTIONS.map(section => (
      <AccordionItem key={section.value} value={section.value}>
        <AccordionHeading>
          <AccordionTrigger value={section.value} className={trigger}>
            <AccordionIndicator value={section.value} className={indicator}>
              <ChevronRight />
            </AccordionIndicator>
            <span className={title}>{section.title}</span>
          </AccordionTrigger>
        </AccordionHeading>
        <AccordionContent value={section.value} className={content}>
          <div className={body}>
            {section.title} details. Opening another section closes this one; this one cannot be
            closed (not collapsible).
          </div>
        </AccordionContent>
      </AccordionItem>
    ))}
  </AccordionRoot>
);

/** All sections start closed. Click Shipping to open it, then click it again: it closes and no section is open. */
export const Collapsible: StoryFn<typeof meta> = () => (
  <AccordionRoot data-testid='accordion' collapsible className={root}>
    {SECTIONS.map(section => (
      <AccordionItem key={section.value} value={section.value}>
        <AccordionHeading>
          <AccordionTrigger value={section.value} className={trigger}>
            <AccordionIndicator value={section.value} className={indicator}>
              <ChevronRight />
            </AccordionIndicator>
            <span className={title}>{section.title}</span>
          </AccordionTrigger>
        </AccordionHeading>
        <AccordionContent value={section.value} className={content}>
          <div className={body}>
            {section.title} details. Press the open header again to close it.
          </div>
        </AccordionContent>
      </AccordionItem>
    ))}
  </AccordionRoot>
);

/** Shipping and Returns start open, in the DS section look. Click Warranty: it opens too, and the others stay open. */
export const Multiple: StoryFn<typeof meta> = () => (
  <AccordionRoot data-testid='accordion' multiple defaultValue={['a', 'b']} className={root}>
    {SECTIONS.map(section => (
      <AccordionItem key={section.value} value={section.value} className={sectionItem}>
        <AccordionHeading className={sectionHeading}>
          <AccordionTrigger value={section.value} className={sectionTrigger}>
            <span className={title}>{section.title}</span>
            <AccordionIndicator value={section.value} className={sectionIndicator}>
              <ChevronDown />
            </AccordionIndicator>
          </AccordionTrigger>
        </AccordionHeading>
        <AccordionContent value={section.value} className={sectionContent}>
          <div className={body}>
            {section.title} details. Sections open and close independently.
          </div>
        </AccordionContent>
      </AccordionItem>
    ))}
  </AccordionRoot>
);

/** Returns is disabled but stays focusable. Focus Shipping and press Down Arrow: focus lands on Returns; Enter or a click does nothing. Tab reaches it too. */
export const DisabledItem: StoryFn<typeof meta> = () => (
  <AccordionRoot data-testid='accordion' collapsible className={root}>
    {SECTIONS.map(section => (
      <AccordionItem key={section.value} value={section.value} disabled={section.value === 'b'}>
        <AccordionHeading>
          <AccordionTrigger
            value={section.value}
            disabled={section.value === 'b'}
            className={disabledTrigger}
          >
            <AccordionIndicator
              value={section.value}
              disabled={section.value === 'b'}
              className={indicator}
            >
              <ChevronRight />
            </AccordionIndicator>
            <span className={title}>
              {section.title}
              {section.value === 'b' ? ' (disabled)' : ''}
            </span>
          </AccordionTrigger>
        </AccordionHeading>
        <AccordionContent
          value={section.value}
          disabled={section.value === 'b'}
          className={content}
        >
          <div className={body}>{section.title} details. The disabled header stays focusable.</div>
        </AccordionContent>
      </AccordionItem>
    ))}
  </AccordionRoot>
);

/** Shipping, Returns and Warranty are level 2 headings here (`aria-level="2"`), in the DS secondary look. Click one to open it, and click it again to close it. */
export const HeadingLevel: StoryFn<typeof meta> = () => (
  <AccordionRoot data-testid='accordion' headingLevel={2} collapsible className={root}>
    {SECTIONS.map(section => (
      <AccordionItem key={section.value} value={section.value}>
        <AccordionHeading>
          <AccordionTrigger value={section.value} className={secondaryTrigger}>
            <AccordionIndicator value={section.value} className={secondaryIndicator}>
              <ChevronRight />
            </AccordionIndicator>
            <span className={title}>{section.title}</span>
          </AccordionTrigger>
        </AccordionHeading>
        <AccordionContent value={section.value} className={content}>
          <div className={body}>
            Each header has role heading with aria-level 2. The default level is 3.
          </div>
        </AccordionContent>
      </AccordionItem>
    ))}
  </AccordionRoot>
);

/** Check Locked, then click Returns: `onValueChange` calls `details.cancel()`, so nothing opens and the Open line stays. Uncheck it and click Returns again: it opens. */
export const VetoChange: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<string[]>(['a']);
  const [locked, setLocked] = useState(false);

  const handleLockedChange = () => setLocked(current => !current);
  const handleValueChange = (next: string[], details: ChangeDetails) => {
    if (locked) details.cancel();
    else setValue(next);
  };

  return (
    <AccordionRoot
      data-testid='accordion'
      multiple
      value={value}
      onValueChange={handleValueChange}
      className={root}
    >
      <label className={cn(note, 'flex items-center gap-8 px-12 pb-4')}>
        <input
          type='checkbox'
          checked={locked}
          onChange={handleLockedChange}
          data-testid='accordion-locked'
        />
        Locked (cancel every change)
      </label>
      <p className={cn(note, 'px-12 pb-8')} data-testid='accordion-value'>
        Open: {value.join(', ') || 'none'}
      </p>
      {SECTIONS.map(section => (
        <AccordionItem key={section.value} value={section.value}>
          <AccordionHeading>
            <AccordionTrigger value={section.value} className={trigger}>
              <AccordionIndicator value={section.value} className={indicator}>
                <ChevronRight />
              </AccordionIndicator>
              <span className={title}>{section.title}</span>
            </AccordionTrigger>
          </AccordionHeading>
          <AccordionContent value={section.value} className={content}>
            <div className={body}>{section.title} details.</div>
          </AccordionContent>
        </AccordionItem>
      ))}
    </AccordionRoot>
  );
};

const outlineButton = cn(
  buttonBaseRecipe({ size: 'small', fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
// Created outside the component, so it lives as long as the page and the buttons reach it.
const expandAll = createAccordionController();
const handleExpandAll = () => expandAll.openAll();
const handleCollapseAll = () => expandAll.closeAll();

/** Click Expand all: every enabled section opens (Returns is disabled and stays closed). Collapse all closes them. Each section logs when its own animation has finished opening or closing. Closed panels leave the page; `keepMounted` on the root would keep them, hidden. */
export const ExpandAll: StoryFn<typeof meta> = () => {
  const [log, setLog] = useState<string[]>([]);
  const handleComplete = (title: string) => (open: boolean) =>
    setLog(lines => [...lines, `${title} ${open ? 'opened' : 'closed'}`]);

  return (
    <div className='flex w-440 flex-col gap-8'>
      <div className='flex gap-8'>
        <button
          type='button'
          className={outlineButton}
          onClick={handleExpandAll}
          data-testid='expand-all'
        >
          Expand all
        </button>
        <button
          type='button'
          className={outlineButton}
          onClick={handleCollapseAll}
          data-testid='collapse-all'
        >
          Collapse all
        </button>
      </div>
      <AccordionRoot data-testid='accordion' multiple controller={expandAll} className={root}>
        {SECTIONS.map(section => (
          <AccordionItem
            key={section.value}
            value={section.value}
            disabled={section.value === 'b'}
            onOpenChangeComplete={handleComplete(section.title)}
          >
            <AccordionHeading>
              <AccordionTrigger
                value={section.value}
                disabled={section.value === 'b'}
                className={disabledTrigger}
              >
                <AccordionIndicator value={section.value} className={indicator}>
                  <ChevronRight />
                </AccordionIndicator>
                <span className={title}>{section.title}</span>
              </AccordionTrigger>
            </AccordionHeading>
            <AccordionContent value={section.value} className={content}>
              <div className={body}>{section.title} details.</div>
            </AccordionContent>
          </AccordionItem>
        ))}
      </AccordionRoot>
      <p className={note} data-testid='accordion-log'>
        {log.join(' · ') || 'Nothing finished yet'}
      </p>
    </div>
  );
};
