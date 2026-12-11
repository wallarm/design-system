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
import { ChevronDown } from './icons';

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

// One section: the header row with its chevron, and the panel. Padding goes on the box inside the
// panel, since the panel's own height animates from 0.
const renderSection = (section: (typeof SECTIONS)[number], text: string, disabled = false) => (
  <AccordionItem key={section.value} value={section.value} disabled={disabled}>
    <AccordionHeading>
      <AccordionTrigger value={section.value} disabled={disabled}>
        {section.title}
        <AccordionIndicator value={section.value} disabled={disabled}>
          <ChevronDown />
        </AccordionIndicator>
      </AccordionTrigger>
    </AccordionHeading>
    <AccordionContent value={section.value} disabled={disabled}>
      <div>{text}</div>
    </AccordionContent>
  </AccordionItem>
);

/** Click Returns: it opens and Shipping closes. Click Returns again: it stays open, because one section is always open. */
export const Single: StoryFn<typeof meta> = () => (
  <AccordionRoot data-testid='accordion' defaultValue={['a']}>
    {SECTIONS.map(section =>
      renderSection(
        section,
        `${section.title} details. Opening another section closes this one; this one cannot be closed (not collapsible).`,
      ),
    )}
  </AccordionRoot>
);

/** All sections start closed. Click Shipping to open it, then click it again: it closes and no section is open. */
export const Collapsible: StoryFn<typeof meta> = () => (
  <AccordionRoot data-testid='accordion' collapsible>
    {SECTIONS.map(section =>
      renderSection(section, `${section.title} details. Press the open header again to close it.`),
    )}
  </AccordionRoot>
);

/** Shipping and Returns start open. Click Warranty: it opens too, and the others stay open. */
export const Multiple: StoryFn<typeof meta> = () => (
  <AccordionRoot data-testid='accordion' multiple defaultValue={['a', 'b']}>
    {SECTIONS.map(section =>
      renderSection(section, `${section.title} details. Sections open and close independently.`),
    )}
  </AccordionRoot>
);

/** Returns is disabled but stays focusable. Focus Shipping and press Down Arrow: focus lands on Returns; Enter or a click does nothing. Tab reaches it too. */
export const DisabledItem: StoryFn<typeof meta> = () => (
  <AccordionRoot data-testid='accordion' collapsible>
    {SECTIONS.map(section =>
      renderSection(
        section,
        `${section.title} details. The disabled header stays focusable.`,
        section.value === 'b',
      ),
    )}
  </AccordionRoot>
);

/** Returns is disabled natively (`focusableWhenDisabled={false}`): focus Shipping and press Down Arrow, and focus skips to Warranty. Tab skips Returns too. */
export const SkipDisabled: StoryFn<typeof meta> = () => (
  <AccordionRoot data-testid='accordion' collapsible focusableWhenDisabled={false}>
    {SECTIONS.map(section =>
      renderSection(
        section,
        `${section.title} details. The disabled header is out of reach.`,
        section.value === 'b',
      ),
    )}
  </AccordionRoot>
);

/** `disabled` on the root disables every section: the headers keep focus, and Warranty, open at first, stays open. */
export const DisabledAll: StoryFn<typeof meta> = () => (
  <AccordionRoot data-testid='accordion' disabled defaultValue={['c']}>
    {SECTIONS.map(section => renderSection(section, `${section.title} details.`))}
  </AccordionRoot>
);

/** Shipping, Returns and Warranty are level 2 headings here (`aria-level="2"`). Click one to open it, and click it again to close it. */
export const HeadingLevel: StoryFn<typeof meta> = () => (
  <AccordionRoot data-testid='accordion' headingLevel={2} collapsible>
    {SECTIONS.map(section =>
      renderSection(
        section,
        'Each header has role heading with aria-level 2. The default level is 3.',
      ),
    )}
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
    <>
      <label>
        <input
          type='checkbox'
          checked={locked}
          onChange={handleLockedChange}
          data-testid='accordion-locked'
        />
        Locked (cancel every change)
      </label>
      <p data-testid='accordion-value'>Open: {value.join(', ') || 'none'}</p>
      <AccordionRoot
        data-testid='accordion'
        multiple
        value={value}
        onValueChange={handleValueChange}
      >
        {SECTIONS.map(section => renderSection(section, `${section.title} details.`))}
      </AccordionRoot>
    </>
  );
};

// Created outside the component, so it lives as long as the page and the buttons reach it.
const expandAll = createAccordionController();
const handleExpandAll = () => expandAll.openAll();
const handleCollapseAll = () => expandAll.closeAll();

/** Click Expand all: every enabled section opens (Returns is disabled and stays closed). Collapse all closes them. Each section logs when its own animation has finished opening or closing. Closed panels leave the page; `keepMounted` keeps them (see Keep mounted). */
export const ExpandAll: StoryFn<typeof meta> = () => {
  const [log, setLog] = useState<string[]>([]);
  const handleComplete = (title: string) => (open: boolean) =>
    setLog(lines => [...lines, `${title} ${open ? 'opened' : 'closed'}`]);

  return (
    <>
      <div>
        <button type='button' onClick={handleExpandAll} data-testid='expand-all'>
          Expand all
        </button>
        <button type='button' onClick={handleCollapseAll} data-testid='collapse-all'>
          Collapse all
        </button>
      </div>
      <AccordionRoot data-testid='accordion' multiple controller={expandAll}>
        {SECTIONS.map(section => (
          <AccordionItem
            key={section.value}
            value={section.value}
            disabled={section.value === 'b'}
            onOpenChangeComplete={handleComplete(section.title)}
          >
            <AccordionHeading>
              <AccordionTrigger value={section.value} disabled={section.value === 'b'}>
                {section.title}
                <AccordionIndicator value={section.value} disabled={section.value === 'b'}>
                  <ChevronDown />
                </AccordionIndicator>
              </AccordionTrigger>
            </AccordionHeading>
            <AccordionContent value={section.value} disabled={section.value === 'b'}>
              <div>{section.title} details.</div>
            </AccordionContent>
          </AccordionItem>
        ))}
      </AccordionRoot>
      <p data-testid='accordion-log'>{log.join(' · ') || 'Nothing finished yet'}</p>
    </>
  );
};

/** `keepMounted`: closed panels stay in the page, hidden, so a field in Returns keeps what you type. Type in Returns' field, open Shipping, then open Returns again: the text is still there. */
export const KeepMounted: StoryFn<typeof meta> = () => (
  <AccordionRoot data-testid='accordion' keepMounted defaultValue={['b']}>
    {SECTIONS.map(section => (
      <AccordionItem key={section.value} value={section.value}>
        <AccordionHeading>
          <AccordionTrigger value={section.value}>
            {section.title}
            <AccordionIndicator value={section.value}>
              <ChevronDown />
            </AccordionIndicator>
          </AccordionTrigger>
        </AccordionHeading>
        <AccordionContent value={section.value}>
          <div>
            <label>
              {section.title} note
              <input placeholder='Type, then switch sections…' />
            </label>
          </div>
        </AccordionContent>
      </AccordionItem>
    ))}
  </AccordionRoot>
);

const ANSWERS = [
  'Orders ship within two business days.',
  'Return any item within thirty days of delivery.',
  'Every device has a two-year warranty.',
];

/** `findable`: the closed panels stay searchable. Search the page (Ctrl+F or ⌘F) for "thirty days" in Chrome: Returns opens on the match. */
export const FindInPage: StoryFn<typeof meta> = () => (
  <AccordionRoot data-testid='accordion' findable collapsible>
    {SECTIONS.map((section, index) => renderSection(section, ANSWERS[index] ?? ''))}
  </AccordionRoot>
);
