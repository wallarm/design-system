import { useState } from 'react';

import { type ChangeDetails, createAccordionController } from '@wallarm-org/behaviors';
import {
  AccordionContent,
  AccordionHeading,
  AccordionIndicator,
  AccordionItem,
  AccordionRoot,
  AccordionTrigger,
} from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { ChevronDown } from './icons';

const meta = {
  title: 'Behaviors/Primitives/Accordion',
  component: AccordionRoot,
} satisfies Meta<typeof AccordionRoot>;

export default meta;

// Padding goes on the box inside each panel, since the panel's own height animates from 0. Each
// story has its own sections: an open panel is a region named by its header, and the docs page
// shows every story at once.
const SHIPPING = [
  { value: 'shipping', title: 'Shipping' },
  { value: 'returns', title: 'Returns' },
  { value: 'warranty', title: 'Warranty' },
];

/** Click Returns: it opens and Shipping closes. Click Returns again: it stays open, because one section is always open. The headers are level 2: the accordion sits right under the page title. */
export const Single: StoryFn<typeof meta> = () => (
  <AccordionRoot data-testid='accordion' headingLevel={2} defaultValue={['shipping']}>
    {SHIPPING.map(section => (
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
          {section.title} details. Opening another section closes this one; this one cannot be
          closed (not collapsible).
        </AccordionContent>
      </AccordionItem>
    ))}
  </AccordionRoot>
);

const ACCOUNT = [
  { value: 'profile', title: 'Profile' },
  { value: 'security', title: 'Security' },
  { value: 'notifications', title: 'Notifications' },
];

/** All sections start closed. Click Profile to open it, then click it again: it closes and no section is open. */
export const Collapsible: StoryFn<typeof meta> = () => (
  <AccordionRoot data-testid='accordion' collapsible>
    {ACCOUNT.map(section => (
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
          {section.title} settings. Press the open header again to close it.
        </AccordionContent>
      </AccordionItem>
    ))}
  </AccordionRoot>
);

const BILLING = [
  { value: 'plan', title: 'Plan' },
  { value: 'invoices', title: 'Invoices' },
  { value: 'taxes', title: 'Taxes' },
];

/** Plan and Invoices start open. Click Taxes: it opens too, and the others stay open. */
export const Multiple: StoryFn<typeof meta> = () => (
  <AccordionRoot data-testid='accordion' multiple defaultValue={['plan', 'invoices']}>
    {BILLING.map(section => (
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
          {section.title} details. Sections open and close independently.
        </AccordionContent>
      </AccordionItem>
    ))}
  </AccordionRoot>
);

const WORKSPACE = [
  { value: 'overview', title: 'Overview' },
  { value: 'members', title: 'Members' },
  { value: 'integrations', title: 'Integrations' },
];

/** Members is disabled but stays focusable. Focus Overview and press Down Arrow: focus lands on Members; Enter or a click does nothing. Tab reaches it too. */
export const DisabledItem: StoryFn<typeof meta> = () => (
  <AccordionRoot data-testid='accordion' collapsible>
    {WORKSPACE.map(section => (
      <AccordionItem
        key={section.value}
        value={section.value}
        disabled={section.value === 'members'}
      >
        <AccordionHeading>
          <AccordionTrigger value={section.value} disabled={section.value === 'members'}>
            {section.title}
            <AccordionIndicator value={section.value} disabled={section.value === 'members'}>
              <ChevronDown />
            </AccordionIndicator>
          </AccordionTrigger>
        </AccordionHeading>
        <AccordionContent value={section.value} disabled={section.value === 'members'}>
          {section.title} details. The disabled header stays focusable.
        </AccordionContent>
      </AccordionItem>
    ))}
  </AccordionRoot>
);

const PROJECT = [
  { value: 'general', title: 'General' },
  { value: 'access', title: 'Access' },
  { value: 'archive', title: 'Archive' },
];

/** Access is disabled natively (`focusableWhenDisabled={false}`): focus General and press Down Arrow, and focus skips to Archive. Tab skips Access too. */
export const SkipDisabled: StoryFn<typeof meta> = () => (
  <AccordionRoot data-testid='accordion' collapsible focusableWhenDisabled={false}>
    {PROJECT.map(section => (
      <AccordionItem
        key={section.value}
        value={section.value}
        disabled={section.value === 'access'}
      >
        <AccordionHeading>
          <AccordionTrigger value={section.value} disabled={section.value === 'access'}>
            {section.title}
            <AccordionIndicator value={section.value} disabled={section.value === 'access'}>
              <ChevronDown />
            </AccordionIndicator>
          </AccordionTrigger>
        </AccordionHeading>
        <AccordionContent value={section.value} disabled={section.value === 'access'}>
          {section.title} details. The disabled header is out of reach.
        </AccordionContent>
      </AccordionItem>
    ))}
  </AccordionRoot>
);

const NODES = [
  { value: 'status', title: 'Status' },
  { value: 'traffic', title: 'Traffic' },
  { value: 'logs', title: 'Logs' },
];

/** `disabled` on the root disables every section: the headers keep focus, and Logs, open at first, stays open. */
export const DisabledAll: StoryFn<typeof meta> = () => (
  <AccordionRoot data-testid='accordion' disabled defaultValue={['logs']}>
    {NODES.map(section => (
      <AccordionItem key={section.value} value={section.value}>
        <AccordionHeading>
          <AccordionTrigger value={section.value}>
            {section.title}
            <AccordionIndicator value={section.value}>
              <ChevronDown />
            </AccordionIndicator>
          </AccordionTrigger>
        </AccordionHeading>
        <AccordionContent value={section.value}>{section.title} details.</AccordionContent>
      </AccordionItem>
    ))}
  </AccordionRoot>
);

const SETUP = [
  { value: 'requirements', title: 'Requirements' },
  { value: 'installation', title: 'Installation' },
  { value: 'configuration', title: 'Configuration' },
];

/** Requirements, Installation and Configuration are level 2 headings here (`aria-level="2"`). Click one to open it, and click it again to close it. */
export const HeadingLevel: StoryFn<typeof meta> = () => (
  <AccordionRoot data-testid='accordion' headingLevel={2} collapsible>
    {SETUP.map(section => (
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
          Each header has role heading with aria-level 2. The default level is 3.
        </AccordionContent>
      </AccordionItem>
    ))}
  </AccordionRoot>
);

const RULE = [
  { value: 'conditions', title: 'Conditions' },
  { value: 'actions', title: 'Actions' },
  { value: 'exceptions', title: 'Exceptions' },
];

/** Check Locked, then click Actions: `onValueChange` calls `details.cancel()`, so nothing opens and the Open line stays. Uncheck it and click Actions again: it opens. */
export const VetoChange: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<string[]>(['conditions']);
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
        {RULE.map(section => (
          <AccordionItem key={section.value} value={section.value}>
            <AccordionHeading>
              <AccordionTrigger value={section.value}>
                {section.title}
                <AccordionIndicator value={section.value}>
                  <ChevronDown />
                </AccordionIndicator>
              </AccordionTrigger>
            </AccordionHeading>
            <AccordionContent value={section.value}>{section.title} details.</AccordionContent>
          </AccordionItem>
        ))}
      </AccordionRoot>
    </>
  );
};

const REPORTS = [
  { value: 'daily', title: 'Daily' },
  { value: 'weekly', title: 'Weekly' },
  { value: 'monthly', title: 'Monthly' },
];

// Created outside the component, so it lives as long as the page and the buttons reach it.
const expandAll = createAccordionController();
const handleExpandAll = () => expandAll.openAll();
const handleCollapseAll = () => expandAll.closeAll();

/** Click Expand all: every enabled section opens (Weekly is disabled and stays closed). Collapse all closes them. Each section logs when its own animation has finished opening or closing. Closed panels leave the page; `keepMounted` keeps them (see Keep mounted). */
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
        {REPORTS.map(section => (
          <AccordionItem
            key={section.value}
            value={section.value}
            disabled={section.value === 'weekly'}
            onOpenChangeComplete={handleComplete(section.title)}
          >
            <AccordionHeading>
              <AccordionTrigger value={section.value} disabled={section.value === 'weekly'}>
                {section.title}
                <AccordionIndicator value={section.value} disabled={section.value === 'weekly'}>
                  <ChevronDown />
                </AccordionIndicator>
              </AccordionTrigger>
            </AccordionHeading>
            <AccordionContent value={section.value} disabled={section.value === 'weekly'}>
              {section.title} details.
            </AccordionContent>
          </AccordionItem>
        ))}
      </AccordionRoot>
      <p data-testid='accordion-log'>{log.join(' · ') || 'Nothing finished yet'}</p>
    </>
  );
};

const NOTES = [
  { value: 'deploys', title: 'Deploys' },
  { value: 'incidents', title: 'Incidents' },
  { value: 'follow-ups', title: 'Follow-ups' },
];

/** `keepMounted`: closed panels stay in the page, hidden, so a field in Incidents keeps what you type. Type in Incidents' field, open Deploys, then open Incidents again: the text is still there. */
export const KeepMounted: StoryFn<typeof meta> = () => (
  <AccordionRoot data-testid='accordion' keepMounted defaultValue={['incidents']}>
    {NOTES.map(section => (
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
          <label>
            {section.title} note
            <input placeholder='Type, then switch sections…' />
          </label>
        </AccordionContent>
      </AccordionItem>
    ))}
  </AccordionRoot>
);

const FAQ = [
  { value: 'delivery', title: 'Delivery', answer: 'Orders arrive within two business days.' },
  { value: 'refunds', title: 'Refunds', answer: 'Get a refund within thirty days of delivery.' },
  { value: 'repairs', title: 'Repairs', answer: 'Every device has free repairs for two years.' },
];

/** `findable`: the closed panels stay searchable. Search the page (Ctrl+F or ⌘F) for "thirty days" in Chrome: Refunds opens on the match. */
export const FindInPage: StoryFn<typeof meta> = () => (
  <AccordionRoot data-testid='accordion' findable collapsible>
    {FAQ.map(section => (
      <AccordionItem key={section.value} value={section.value}>
        <AccordionHeading>
          <AccordionTrigger value={section.value}>
            {section.title}
            <AccordionIndicator value={section.value}>
              <ChevronDown />
            </AccordionIndicator>
          </AccordionTrigger>
        </AccordionHeading>
        <AccordionContent value={section.value}>{section.answer}</AccordionContent>
      </AccordionItem>
    ))}
  </AccordionRoot>
);
