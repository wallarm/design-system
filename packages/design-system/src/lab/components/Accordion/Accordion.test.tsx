// Ported from components/Accordion/Accordion.test.tsx: all four scenarios (each asserts the
// trigger's user-visible attributes; none asserts Zag internals, so none is dropped). The
// interaction and accessibility scenarios of components/Accordion/Accordion.e2e.ts are ported too
// (as jsdom tests). The rest pins the lab API, look parity with every components/Accordion story,
// the pattern check and behavior the Ark version has.

import type { ReactElement, Ref } from 'react';
import { useState } from 'react';

import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it, rs } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import type { AccordionHeadingLevel, DisclosureReason } from '@wallarm-org/behaviors';
import { checkPattern } from '@wallarm-org/behaviors/testing';

import {
  Accordion as ArkAccordion,
  AccordionContent as ArkAccordionContent,
  AccordionItem as ArkAccordionItem,
  AccordionTrigger as ArkAccordionTrigger,
} from '../../../components/Accordion';
import * as ArkStories from '../../../components/Accordion/Accordion.stories';
import { Button } from '../../../components/Button';
import { NumericBadge } from '../../../components/NumericBadge';
import { Text } from '../../../components/Text';
import { captureAnalyticsClicks } from '../../../testUtils/captureAnalyticsClicks';
import { defined } from '../../testing/dom';
import { storyComponent } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import type { Equals } from '../../testing/typeEquals';
import {
  Accordion,
  AccordionActions,
  type AccordionActionsProps,
  AccordionContent,
  type AccordionContentProps,
  AccordionItem,
  type AccordionItemProps,
  type AccordionProps,
  AccordionTrigger,
  type AccordionTriggerProps,
  type AccordionValueChangeDetails,
  type AccordionValueChangeReason,
  type AccordionVariant,
} from './index';

describe('Attribute pass-through', () => {
  it('forwards data-analytics-id to the trigger <button>', () => {
    render(
      <Accordion>
        <AccordionItem value='one'>
          <AccordionTrigger data-testid='trigger' data-analytics-id='OPEN_SECTION_ONE'>
            Section one
          </AccordionTrigger>
          <AccordionContent>Body</AccordionContent>
        </AccordionItem>
      </Accordion>,
    );

    const trigger = screen.getByTestId('trigger');
    expect(trigger.tagName).toBe('BUTTON');
    expect(trigger).toHaveAttribute('data-analytics-id', 'OPEN_SECTION_ONE');
  });

  it('forwards data-analytics-props JSON payload verbatim', () => {
    const payload = JSON.stringify({ feature: 'docs', section: 'one' });

    render(
      <Accordion>
        <AccordionItem value='one'>
          <AccordionTrigger
            data-testid='trigger'
            data-analytics-id='OPEN_SECTION_ONE'
            data-analytics-props={payload}
          >
            Section one
          </AccordionTrigger>
          <AccordionContent>Body</AccordionContent>
        </AccordionItem>
      </Accordion>,
    );

    const trigger = screen.getByTestId('trigger');
    expect(trigger).toHaveAttribute('data-analytics-id', 'OPEN_SECTION_ONE');
    expect(trigger).toHaveAttribute('data-analytics-props', payload);
  });

  it('preserves data-analytics-id across open / close state transitions', async () => {
    render(
      <Accordion>
        <AccordionItem value='one'>
          <AccordionTrigger data-testid='trigger' data-analytics-id='OPEN_SECTION_ONE'>
            Section one
          </AccordionTrigger>
          <AccordionContent>Body</AccordionContent>
        </AccordionItem>
      </Accordion>,
    );

    const trigger = screen.getByTestId('trigger');
    expect(trigger).toHaveAttribute('data-analytics-id', 'OPEN_SECTION_ONE');

    await userEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(trigger).toHaveAttribute('data-analytics-id', 'OPEN_SECTION_ONE');

    await userEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).toHaveAttribute('data-analytics-id', 'OPEN_SECTION_ONE');
  });

  it('each trigger captures its own data-analytics-id via closest()', async () => {
    const captured = captureAnalyticsClicks();

    render(
      <Accordion multiple>
        <AccordionItem value='one'>
          <AccordionTrigger data-testid='trigger-one' data-analytics-id='OPEN_ONE'>
            Section one
          </AccordionTrigger>
          <AccordionContent>Body one</AccordionContent>
        </AccordionItem>
        <AccordionItem value='two'>
          <AccordionTrigger data-testid='trigger-two' data-analytics-id='OPEN_TWO'>
            Section two
          </AccordionTrigger>
          <AccordionContent>Body two</AccordionContent>
        </AccordionItem>
      </Accordion>,
    );

    await userEvent.click(screen.getByTestId('trigger-one'));
    await userEvent.click(screen.getByTestId('trigger-two'));

    expect(captured).toHaveBeenNthCalledWith(1, 'OPEN_ONE');
    expect(captured).toHaveBeenNthCalledWith(2, 'OPEN_TWO');
  });
});

describe('Props', () => {
  it('pins the public props of every part, with no third-party type', () => {
    type Single = Extract<AccordionProps, { multiple?: false }>;
    type Multiple = Extract<AccordionProps, { multiple: true }>;
    type Pins = [
      Equals<Single['value'], string | null | undefined>,
      Equals<Single['defaultValue'], string | null | undefined>,
      Equals<
        Single['onValueChange'],
        ((value: string | null, details: AccordionValueChangeDetails) => void) | undefined
      >,
      Equals<Single['collapsible'], boolean | undefined>,
      Equals<Multiple['value'], string[] | undefined>,
      Equals<Multiple['defaultValue'], string[] | undefined>,
      Equals<
        Multiple['onValueChange'],
        ((value: string[], details: AccordionValueChangeDetails) => void) | undefined
      >,
      Equals<Multiple['collapsible'], undefined>,
      Equals<AccordionValueChangeReason, DisclosureReason>,
      Equals<AccordionValueChangeDetails['reason'], AccordionValueChangeReason>,
      Equals<AccordionProps['variant'], AccordionVariant | undefined>,
      Equals<AccordionVariant, 'primary' | 'secondary' | 'section'>,
      Equals<AccordionProps['disabled'], boolean | undefined>,
      Equals<AccordionProps['headingLevel'], AccordionHeadingLevel | undefined>,
      Equals<AccordionProps['asChild'], boolean | undefined>,
      Equals<AccordionProps['data-testid'], string | undefined>,
      Equals<AccordionProps['ref'], Ref<HTMLDivElement> | undefined>,
      Equals<'onChange' extends keyof AccordionProps ? true : false, false>,
      Equals<AccordionItemProps['value'], string>,
      Equals<AccordionItemProps['disabled'], boolean | undefined>,
      Equals<AccordionItemProps['ref'], Ref<HTMLDivElement> | undefined>,
      Equals<AccordionItemProps['asChild'], boolean | undefined>,
      Equals<AccordionTriggerProps['ref'], Ref<HTMLButtonElement> | undefined>,
      Equals<AccordionTriggerProps['asChild'], boolean | undefined>,
      Equals<AccordionTriggerProps['data-testid'], string | undefined>,
      Equals<'disabled' extends keyof AccordionTriggerProps ? true : false, false>,
      Equals<AccordionContentProps['ref'], Ref<HTMLDivElement> | undefined>,
      Equals<AccordionContentProps['asChild'], boolean | undefined>,
      Equals<'value' | 'disabled' extends keyof AccordionContentProps ? true : false, false>,
      Equals<'value' extends keyof AccordionTriggerProps ? true : false, false>,
      Equals<AccordionActionsProps['ref'], Ref<HTMLDivElement> | undefined>,
    ];
    const pins: Pins = [
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
    ];
    expect(pins.every(Boolean)).toBe(true);
  });

  it('accordion-api: the unkeyed details name is gone', () => {
    // AccordionChangeDetails → AccordionValueChangeDetails
    expect(readFileSync(path.join(__dirname, 'index.ts'), 'utf8')).not.toMatch(
      /\bAccordionChangeDetails\b/,
    );
  });
});

const sampleText =
  'The accordion component delivers large amounts of content in a small space through progressive disclosure. The user gets key details about the underlying content and can choose to expand that content within the constraints of the accordion.';
const longTitleText =
  'A really long title that should truncate gracefully without breaking the layout';

const actions = (
  <AccordionActions>
    <Button variant='ghost' size='small'>
      Delete
    </Button>
    <Button variant='outline' size='small'>
      Edit
    </Button>
  </AccordionActions>
);

/** The lab case of the story `name`. */
const story = (name: string): ReactElement => defined(labStories[name], `lab story ${name}`);

/** The lab version of every components/Accordion story, through the lab API. */

const labStories: Record<string, ReactElement> = {
  Primary: (
    <Accordion variant='primary' data-testid='accordion-primary'>
      {['1', '2'].map(key => (
        <AccordionItem key={key} value={key}>
          <AccordionTrigger>Title</AccordionTrigger>
          <AccordionContent>
            <Text>{sampleText}</Text>
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  ),
  Secondary: (
    <Accordion variant='secondary' data-testid='accordion-secondary'>
      {['1', '2'].map(key => (
        <AccordionItem key={key} value={key}>
          <AccordionTrigger>Title</AccordionTrigger>
          <AccordionContent>
            <Text>{sampleText}</Text>
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  ),
  Section: (
    <Accordion variant='section' defaultValue='1' data-testid='accordion-section'>
      {['1', '2'].map(key => (
        <AccordionItem key={key} value={key}>
          <AccordionTrigger>
            Title <NumericBadge>2</NumericBadge>
          </AccordionTrigger>
          <AccordionContent>
            <Text>{sampleText}</Text>
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  ),
  SectionWithActions: (
    <Accordion variant='section' defaultValue='1' data-testid='accordion-section-actions'>
      {['1', '2'].map(key => (
        <AccordionItem key={key} value={key}>
          <AccordionTrigger>
            Title <NumericBadge>2</NumericBadge>
          </AccordionTrigger>
          {actions}
          <AccordionContent>
            <Text>{sampleText}</Text>
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  ),
  LongTitlePrimary: (
    <Accordion variant='primary' data-testid='accordion-long-title-primary'>
      <AccordionItem value='1'>
        <AccordionTrigger>{longTitleText}</AccordionTrigger>
        <AccordionContent>
          <Text>{sampleText}</Text>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
  LongTitleSecondary: (
    <Accordion variant='secondary' data-testid='accordion-long-title-secondary'>
      <AccordionItem value='1'>
        <AccordionTrigger>{longTitleText}</AccordionTrigger>
        <AccordionContent>
          <Text>{sampleText}</Text>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
  Multiple: (
    <Accordion
      variant='section'
      multiple
      defaultValue={['1', '2']}
      data-testid='accordion-multiple'
    >
      {['A', 'B', 'C'].map((name, index) => (
        <AccordionItem key={name} value={String(index + 1)}>
          <AccordionTrigger>Section {name}</AccordionTrigger>
          <AccordionContent>
            <Text>{sampleText}</Text>
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  ),
  Disabled: (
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
  ),
};

const arkStories = Object.keys(ArkStories)
  .filter(name => name !== 'default')
  .map(name => [name, storyComponent(ArkStories, name)] as const);

// The heading wrapper is lab-only (APG requires one, Ark renders none); every other slot is compared.
const LAB_ONLY = ['accordion-heading'];

describe('Look parity with components/Accordion', () => {
  it('has a lab case for every Ark story', () => {
    expect(Object.keys(labStories).sort()).toEqual(arkStories.map(([name]) => name).sort());
  });

  for (const [name, ArkStory] of arkStories) {
    it(`${name}: every slot has the classes and state attributes of the Ark story`, async () => {
      const lab = story(name);
      expect(await lookParity(lab, <ArkStory />, { ignoreSlots: LAB_ONLY })).toBe('');
    });
  }

  // lookParity sees slotted elements only; the title span and the content's padding wrapper have
  // no data-slot, so their classes are compared here, per trigger and content of every story.
  const inner = (tree: ReactElement) => {
    const { container, unmount } = render(tree);
    const looks = [
      ...container.querySelectorAll(
        // oxlint-disable-next-line wds/no-data-slot-locator -- compares the CSS slots themselves against the DS stories, which render no test ids
        '[data-slot="accordion-trigger"], [data-slot="accordion-content"]',
      ),
    ].map(part =>
      [...part.querySelectorAll('*')]
        .map(el => `${el.getAttribute('data-slot') ?? '-'} ${[...el.classList].sort().join(' ')}`)
        .join(' | '),
    );
    unmount();
    return looks;
  };
  for (const [name, ArkStory] of arkStories) {
    it(`${name}: unslotted elements inside triggers and panels have the Ark classes`, () => {
      const lab = inner(story(name));
      expect(lab.length).toBeGreaterThan(0);
      expect(lab).toEqual(inner(<ArkStory />));
    });
  }

  it('root disabled: every slot matches Ark', async () => {
    const tree = (Root: typeof Accordion | typeof ArkAccordion) => {
      const Item = Root === Accordion ? AccordionItem : ArkAccordionItem;
      const Trigger = Root === Accordion ? AccordionTrigger : ArkAccordionTrigger;
      const Content = Root === Accordion ? AccordionContent : ArkAccordionContent;
      return (
        <Root disabled>
          <Item value='1'>
            <Trigger>Title</Trigger>
            <Content>Body</Content>
          </Item>
        </Root>
      );
    };
    expect(await lookParity(tree(Accordion), tree(ArkAccordion), { ignoreSlots: LAB_ONLY })).toBe(
      '',
    );
  });

  it('after opening by click, item, trigger, indicator and panel carry the Ark state attributes', async () => {
    const look = async (tree: ReactElement) => {
      const { container, unmount } = render(tree);
      await userEvent.click(screen.getByRole('button', { name: 'Title' }));
      const attrs = [
        'accordion-item',
        'accordion-trigger',
        'accordion-indicator',
        'accordion-content',
      ].map(slot => {
        // oxlint-disable-next-line wds/no-data-slot-locator -- the DS indicator has no test id; the CSS slots are what both trees share
        const el = container.querySelector(`[data-slot="${slot}"]`);
        return `${slot} ${el?.getAttribute('data-state')} ${el?.hasAttribute('hidden')} ${el?.getAttribute('class')?.split(' ').sort().join(' ')}`;
      });
      unmount();
      return attrs;
    };
    const lab = await look(
      <Accordion variant='section'>
        <AccordionItem value='1'>
          <AccordionTrigger>Title</AccordionTrigger>
          <AccordionContent>Body</AccordionContent>
        </AccordionItem>
      </Accordion>,
    );
    const ark = await look(
      <ArkAccordion variant='section'>
        <ArkAccordionItem value='1'>
          <ArkAccordionTrigger>Title</ArkAccordionTrigger>
          <ArkAccordionContent>Body</ArkAccordionContent>
        </ArkAccordionItem>
      </ArkAccordion>,
    );
    expect(lab).toEqual(ark);
    expect(lab[3]).toMatch(/^accordion-content open false/);
  });
});

function ControlledLab({ onValueChange }: { onValueChange: (value: string | null) => void }) {
  const [value, setValue] = useState<string | null>('1');
  const handleValueChange = (next: string | null) => {
    onValueChange(next);
    setValue(next);
  };
  return (
    <Accordion value={value} onValueChange={handleValueChange} data-testid='acc'>
      {['1', '2'].map(key => (
        <AccordionItem key={key} value={key}>
          <AccordionTrigger>Title {key}</AccordionTrigger>
          <AccordionContent>Body {key}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}

const trigger = (name: string | RegExp) => screen.getByRole('button', { name });
const expanded = () =>
  screen
    .getAllByRole('button')
    .filter(el => el.getAttribute('aria-expanded') === 'true')
    .map(el => el.textContent);

describe('Behavior', () => {
  for (const [name, story] of Object.entries(labStories)) {
    it(`${name}: passes checkPattern accordion`, async () => {
      const { container } = render(story);
      await checkPattern(defined(container.firstElementChild), 'accordion', { act });
    });
  }

  it('expands an item when its trigger is clicked, collapses it on a second click (collapsible by default)', async () => {
    render(story('Primary'));
    const first = defined(screen.getAllByRole('button', { name: 'Title' })[0]);
    expect(first).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(first);
    expect(first).toHaveAttribute('aria-expanded', 'true');
    await userEvent.click(first);
    expect(first).toHaveAttribute('aria-expanded', 'false');
  });

  it('single: opening one item closes the other', async () => {
    render(story('Primary'));
    const [first, second] = screen.getAllByRole('button', { name: 'Title' });
    await userEvent.click(defined(first));
    await userEvent.click(defined(second));
    expect(first).toHaveAttribute('aria-expanded', 'false');
    expect(second).toHaveAttribute('aria-expanded', 'true');
  });

  it('keeps a panel open at mount shown until its close animation ends, as Ark', async () => {
    // jsdom has no Tailwind: this stands in for `data-[state=closed]:animate-[ds-accordion-up…]`.
    const sheet = document.createElement('style');
    sheet.textContent = '[data-state="closed"] { animation-name: ds-accordion-up; }';
    document.head.append(sheet);
    try {
      render(
        <Accordion variant='section' defaultValue='1' data-testid='acc'>
          <AccordionItem value='1'>
            <AccordionTrigger>Title</AccordionTrigger>
            <AccordionContent>Body</AccordionContent>
          </AccordionItem>
        </Accordion>,
      );
      const panel = screen.getByTestId('acc--item-1--content');
      await userEvent.click(trigger('Title'));
      expect(panel).toHaveAttribute('data-state', 'closed');
      expect(panel).not.toHaveAttribute('hidden');
      act(() => {
        panel.dispatchEvent(new Event('animationend', { bubbles: true }));
      });
      expect(panel).toHaveAttribute('hidden');
    } finally {
      sheet.remove();
    }
  });

  it('collapsible false keeps the open item open', async () => {
    render(
      <Accordion collapsible={false} defaultValue='1'>
        <AccordionItem value='1'>
          <AccordionTrigger>Title</AccordionTrigger>
          <AccordionContent>Body</AccordionContent>
        </AccordionItem>
      </Accordion>,
    );
    await userEvent.click(trigger('Title'));
    expect(trigger('Title')).toHaveAttribute('aria-expanded', 'true');
  });

  it('does not toggle when an action button is clicked', async () => {
    render(story('SectionWithActions'));
    const first = defined(screen.getAllByRole('button', { name: /Title/ })[0]);
    expect(first).toHaveAttribute('aria-expanded', 'true');
    await userEvent.click(defined(screen.getAllByRole('button', { name: 'Delete' })[0]));
    expect(first).toHaveAttribute('aria-expanded', 'true');
  });

  it('does not nest interactive elements inside the trigger button', () => {
    render(story('SectionWithActions'));
    const triggers = screen.getAllByTestId(/^accordion-section-actions--item-.+--trigger$/);
    expect(triggers).toHaveLength(2);
    for (const el of triggers) expect(el.querySelectorAll('button')).toHaveLength(0);
  });

  it('keeps a disabled item collapsed when clicked', async () => {
    const onValueChange = rs.fn();
    render(
      <Accordion onValueChange={onValueChange}>
        <AccordionItem value='1'>
          <AccordionTrigger>Available</AccordionTrigger>
        </AccordionItem>
        <AccordionItem value='2' disabled>
          <AccordionTrigger>Disabled item</AccordionTrigger>
          <AccordionContent>Body</AccordionContent>
        </AccordionItem>
      </Accordion>,
    );
    const disabled = trigger('Disabled item');
    expect(disabled).toBeDisabled();
    await userEvent.click(disabled);
    expect(disabled).toHaveAttribute('aria-expanded', 'false');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('allows several items open with multiple', async () => {
    render(story('Multiple'));
    expect(expanded()).toEqual(['Section A', 'Section B']);
    await userEvent.click(trigger('Section C'));
    await userEvent.click(trigger('Section A'));
    expect(expanded()).toEqual(['Section B', 'Section C']);
  });

  it('toggles via keyboard Enter and Space', async () => {
    render(story('Primary'));
    const first = defined(screen.getAllByRole('button', { name: 'Title' })[0]);
    act(() => first.focus());
    await userEvent.keyboard('{Enter}');
    expect(first).toHaveAttribute('aria-expanded', 'true');
    await userEvent.keyboard(' ');
    expect(first).toHaveAttribute('aria-expanded', 'false');
  });

  it('aria-controls references the content region, which is labelled by the trigger', async () => {
    render(story('Primary'));
    const first = defined(screen.getAllByRole('button', { name: 'Title' })[0]);
    await userEvent.click(first);
    const region = document.getElementById(first.getAttribute('aria-controls') ?? '');
    expect(region).toHaveAttribute('role', 'region');
    expect(region).toHaveAttribute('aria-labelledby', first.id);
  });

  it('moves focus across triggers with ArrowDown/ArrowUp/Home/End', async () => {
    render(story('Multiple'));
    act(() => trigger('Section A').focus());
    await userEvent.keyboard('{ArrowDown}');
    expect(trigger('Section B')).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    expect(trigger('Section C')).toHaveFocus();
    await userEvent.keyboard('{ArrowUp}');
    expect(trigger('Section B')).toHaveFocus();
    await userEvent.keyboard('{End}');
    expect(trigger('Section C')).toHaveFocus();
    await userEvent.keyboard('{Home}');
    expect(trigger('Section A')).toHaveFocus();
  });

  it('wraps each trigger in a heading, level 3 by default, headingLevel sets it', () => {
    const { rerender } = render(story('Primary'));
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(2);
    rerender(
      <Accordion headingLevel={2}>
        <AccordionItem value='1'>
          <AccordionTrigger>Title</AccordionTrigger>
        </AccordionItem>
      </Accordion>,
    );
    expect(screen.getByRole('heading', { level: 2 })).toContainElement(trigger('Title'));
  });

  it('single controlled: onValueChange(value, details) gets a string or null', async () => {
    const onValueChange = rs.fn();
    render(<ControlledLab onValueChange={onValueChange} />);
    await userEvent.click(trigger('Title 2'));
    expect(onValueChange).toHaveBeenLastCalledWith('2');
    expect(expanded()).toEqual(['Title 2']);
    await userEvent.click(trigger('Title 2'));
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(expanded()).toEqual([]);
  });

  it('single controlled value stays when the consumer ignores the change; details carry the reason', async () => {
    const onValueChange = rs.fn();
    render(
      <Accordion value='1' onValueChange={onValueChange}>
        <AccordionItem value='1'>
          <AccordionTrigger>One</AccordionTrigger>
        </AccordionItem>
        <AccordionItem value='2'>
          <AccordionTrigger>Two</AccordionTrigger>
        </AccordionItem>
      </Accordion>,
    );
    await userEvent.click(trigger('Two'));
    expect(onValueChange).toHaveBeenCalledWith(
      '2',
      expect.objectContaining({ reason: 'trigger-press' }),
    );
    expect(expanded()).toEqual(['One']);
  });

  it('multiple: onValueChange gets the array of open items', async () => {
    const onValueChange = rs.fn();
    render(
      <Accordion multiple defaultValue={['1']} onValueChange={onValueChange}>
        <AccordionItem value='1'>
          <AccordionTrigger>One</AccordionTrigger>
        </AccordionItem>
        <AccordionItem value='2'>
          <AccordionTrigger>Two</AccordionTrigger>
        </AccordionItem>
      </Accordion>,
    );
    await userEvent.click(trigger('Two'));
    expect(onValueChange).toHaveBeenLastCalledWith(['1', '2'], expect.anything());
  });

  it('details.cancel() vetoes the change', async () => {
    const onValueChange = (_value: string | null, details: AccordionValueChangeDetails) =>
      details.cancel();
    render(
      <Accordion defaultValue='1' onValueChange={onValueChange}>
        <AccordionItem value='1'>
          <AccordionTrigger>One</AccordionTrigger>
        </AccordionItem>
        <AccordionItem value='2'>
          <AccordionTrigger>Two</AccordionTrigger>
        </AccordionItem>
      </Accordion>,
    );
    await userEvent.click(trigger('Two'));
    await userEvent.click(trigger('One'));
    expect(expanded()).toEqual(['One']);
  });

  it('value null opens nothing; a value naming no item opens nothing and does not crash', () => {
    const { rerender } = render(
      <Accordion value={null}>
        <AccordionItem value='1'>
          <AccordionTrigger>One</AccordionTrigger>
        </AccordionItem>
      </Accordion>,
    );
    expect(expanded()).toEqual([]);
    rerender(
      <Accordion value='missing'>
        <AccordionItem value='1'>
          <AccordionTrigger>One</AccordionTrigger>
        </AccordionItem>
      </Accordion>,
    );
    expect(expanded()).toEqual([]);
  });

  it('disabled on the root disables every item; every item disabled leaves no tab stop and keys do nothing', async () => {
    const onValueChange = rs.fn();
    render(
      <>
        <Accordion disabled onValueChange={onValueChange}>
          <AccordionItem value='1'>
            <AccordionTrigger>One</AccordionTrigger>
          </AccordionItem>
          <AccordionItem value='2'>
            <AccordionTrigger>Two</AccordionTrigger>
          </AccordionItem>
        </Accordion>
        <button type='button'>After</button>
      </>,
    );
    expect(trigger('One')).toBeDisabled();
    expect(trigger('Two')).toBeDisabled();
    await userEvent.tab();
    expect(trigger('After')).toHaveFocus();
    act(() => trigger('One').focus());
    await userEvent.keyboard('{ArrowDown}{Enter} ');
    await userEvent.click(trigger('Two'));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(expanded()).toEqual([]);
  });
});

describe('Test ids and refs', () => {
  it('cascades data-testid as today, plus --heading and --indicator', () => {
    render(story('SectionWithActions'));
    const id = 'accordion-section-actions';
    expect(screen.getByTestId(id)).toHaveAttribute('data-slot', 'accordion');
    expect(screen.getByTestId(`${id}--item-1`)).toHaveAttribute('data-slot', 'accordion-item');
    expect(screen.getByTestId(`${id}--item-1--heading`)).toHaveAttribute('role', 'heading');
    expect(screen.getByTestId(`${id}--item-1--trigger`).tagName).toBe('BUTTON');
    expect(screen.getByTestId(`${id}--item-1--indicator`)).toHaveAttribute(
      'data-slot',
      'accordion-indicator',
    );
    expect(screen.getByTestId(`${id}--item-1--actions`)).toHaveAttribute(
      'data-slot',
      'accordion-actions',
    );
    expect(screen.getByTestId(`${id}--item-2--content`)).toHaveAttribute('role', 'region');
  });

  it('renders no test ids without a root data-testid', () => {
    const { container } = render(
      <Accordion defaultValue='1'>
        <AccordionItem value='1'>
          <AccordionTrigger>One</AccordionTrigger>
          {actions}
          <AccordionContent>Body</AccordionContent>
        </AccordionItem>
      </Accordion>,
    );
    expect(container.querySelectorAll('[data-testid]')).toHaveLength(0);
  });

  it('puts ref and props on the root, item, trigger button and region', () => {
    const refs = {
      root: rs.fn(),
      item: rs.fn(),
      trigger: rs.fn(),
      content: rs.fn(),
    };
    render(
      <Accordion ref={refs.root} defaultValue='1' data-x='root'>
        <AccordionItem ref={refs.item} value='1' data-x='item'>
          <AccordionTrigger ref={refs.trigger} data-x='trigger'>
            One
          </AccordionTrigger>
          <AccordionContent ref={refs.content} data-x='content'>
            Body
          </AccordionContent>
        </AccordionItem>
      </Accordion>,
    );
    expect(refs.root.mock.calls[0]?.[0]).toHaveAttribute('data-x', 'root');
    expect(refs.root.mock.calls[0]?.[0]).toHaveAttribute('data-slot', 'accordion');
    expect(refs.item.mock.calls[0]?.[0]).toHaveAttribute('data-x', 'item');
    expect(refs.trigger.mock.calls[0]?.[0]).toBe(trigger('One'));
    expect(trigger('One')).toHaveAttribute('data-x', 'trigger');
    expect(refs.content.mock.calls[0]?.[0]).toBe(screen.getByRole('region'));
    expect(screen.getByRole('region')).toHaveAttribute('data-x', 'content');
  });

  it('asChild trigger renders the consumer element as the header button', async () => {
    render(
      <Accordion>
        <AccordionItem value='1'>
          <AccordionTrigger asChild>
            <a href='#one'>One</a>
          </AccordionTrigger>
          <AccordionContent>Body</AccordionContent>
        </AccordionItem>
      </Accordion>,
    );
    const link = screen.getByText('One');
    expect(link.tagName).toBe('A');
    expect(link).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(link);
    expect(link).toHaveAttribute('aria-expanded', 'true');
  });

  it('renders no zag attributes', () => {
    const { container } = render(story('SectionWithActions'));
    expect(container.querySelectorAll('[data-scope], [data-part]')).toHaveLength(0);
  });
});
