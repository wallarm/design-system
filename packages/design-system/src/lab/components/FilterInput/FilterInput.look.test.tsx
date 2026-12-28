// Look parity: every DS FilterInput story against the `lab` half of the lab story of the same name,
// both with their meta's and their own args (the lab meta's decorators left out).
import type { FC } from 'react';

import { describe, expect, it } from '@rstest/core';
import { screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { composeStories } from 'storybook-react-rsbuild';

import * as DsFilterInput from '../../../components/FilterInput/stories/FilterInput.stories';
import * as DsChip from '../../../components/FilterInput/stories/FilterInputChip.stories';
import * as DsComposition from '../../../components/FilterInput/stories/FilterInputComposition.stories';
import * as DsFieldMenu from '../../../components/FilterInput/stories/FilterInputFieldMenu.stories';
import * as DsOperatorMenu from '../../../components/FilterInput/stories/FilterInputOperatorMenu.stories';
import { defined } from '../../testing/dom';
import { labStory, storyComponent } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import { scrollAreaParity } from '../../testing/scrollAreaParity';
import * as LabFilterInput from './stories/FilterInput.stories';
import * as LabChip from './stories/FilterInputChip.stories';
import * as LabComposition from './stories/FilterInputComposition.stories';
import * as LabFieldMenu from './stories/FilterInputFieldMenu.stories';
import * as LabOperatorMenu from './stories/FilterInputOperatorMenu.stories';

/** The `args` of a story or a meta, if it has them. */
const argsOf = (value: unknown): object => {
  const args =
    (typeof value === 'object' || typeof value === 'function') && value !== null && 'args' in value
      ? value.args
      : undefined;
  return typeof args === 'object' && args !== null ? args : {};
};

/** The lab half of the story `name` of a lab stories module, with its meta's and its own args. */
const labHalf = (stories: object, name: string): FC => {
  const story: unknown = Reflect.get(stories, name);
  const args = { ...argsOf(Reflect.get(stories, 'default')), ...argsOf(story) };
  const Lab: FC = () => labStory(story, args);
  return Lab;
};

// What the lab draws another way than Ark:
// - the scroll areas are the lab ScrollArea (lab/components/ScrollArea/API.md): Zag's inline geometry as classes;
//   the root's inline `position` is `static` as a menu's own (DropdownMenu's, as the DS sets it),
//   else Zag's `relative`;
// - the lab Button carries the `button` primitive's data-slot, which the DS Button lacks (Button/API.md).
const scrollArea = scrollAreaParity();
const PARITY = {
  classAliases: scrollArea.classAliases,
  labOnlyClasses: {
    ...scrollArea.labOnlyClasses,
    'scroll-area': (el: Element) =>
      el.parentElement?.getAttribute('role') === 'menu' ? 'static' : 'relative',
  },
  ignoreAttrs: { 'scroll-area-corner': ['data-state'] },
  ignoreSlots: ['button'],
};

describe.each([
  ['FilterInput', composeStories(DsFilterInput), LabFilterInput],
  ['FilterInputChip', composeStories(DsChip), LabChip],
  ['FilterInputComposition', composeStories(DsComposition), LabComposition],
  ['FilterInputFieldMenu', composeStories(DsFieldMenu), LabFieldMenu],
  ['FilterInputOperatorMenu', composeStories(DsOperatorMenu), LabOperatorMenu],
] as const)('Look parity with components/FilterInput: %s stories', (_file, dsStories, lab) => {
  it.each(Object.keys(dsStories))('%s looks the same', async name => {
    const Ds = storyComponent(dsStories, name);
    const Lab = labHalf(lab, name);
    expect(await lookParity(<Lab />, <Ds />, PARITY)).toBe('');
  });
});

// The date menu's calendar: lab/components/Calendar/Calendar.test.tsx's PARITY (Ark's date-picker parts read as the lab
// calendar's; the slots the lab adds on DS's slot-less parts left out), which pins the calendar itself.
const CALENDAR_PARITY = {
  ignoreAttrs: { ...PARITY.ignoreAttrs, input: ['style', 'data-react-aria-pressable'] },
  aliases: {
    'date-picker': 'calendar',
    'date-picker-control': 'calendar-control',
    'date-picker-trigger': 'calendar-trigger',
    'date-picker-positioner': 'calendar-positioner',
    'date-picker-content': 'calendar-content',
    'date-picker-view': 'calendar-view',
    'date-picker-view-control': 'calendar-view-control',
    'date-picker-table': 'calendar-grid',
    'date-picker-table-header': 'calendar-weekday',
    'date-picker-table-cell': 'calendar-day',
    'date-picker-table-cell-trigger': 'calendar-day-trigger',
    'tooltip-trigger': 'calendar-arrow',
    'calendar-previous': 'calendar-arrow',
    'calendar-next': 'calendar-arrow',
    'calendar-today': 'calendar-arrow',
  },
  ignoreSlots: [
    ...PARITY.ignoreSlots,
    'date-picker-table-head',
    'date-picker-table-body',
    'date-picker-table-row',
    'calendar-week',
    'calendar-body',
    'calendar-grids',
    'calendar-footer',
    'calendar-footer-controls',
    'calendar-keyboard-hints',
    'calendar-presets',
    'calendar-preset-item',
    'calendar-input-header',
    'date-input-segment',
    'date-input-literal',
    'date-input-description',
    'date-input-hidden-input',
  ],
};

// `[&_[data-slot=x]]:y` on a lab element styles its `x` descendants, as lookParity reads Ark's
// `[&_[data-part=x]]:y`: move `y` onto them (the date menu's presets viewport takes `overscroll-none`).
const SLOT_CLASS = /^\[&_\[data-slot=([\w-]+)\]\]:(.+)$/;
const resolveSlotClasses = () => {
  // oxlint-disable-next-line wds/no-data-slot-locator -- the data-slot CSS hooks are the subject: their classes are resolved here, nothing is located for an assertion
  for (const el of document.body.querySelectorAll('[class*="[data-slot="]')) {
    // A copy: the loop removes tokens from the live list.
    for (const token of Array.from(el.classList)) {
      const [, slot, utility] = token.match(SLOT_CLASS) ?? [];
      if (!slot || !utility) continue;
      el.classList.remove(token);
      // oxlint-disable-next-line wds/no-data-slot-locator -- the elements the `[&_[data-slot=x]]` class styles, found as the CSS finds them
      for (const target of el.querySelectorAll(`[data-slot="${slot}"]`)) {
        target.classList.add(utility);
      }
    }
  }
};

// The stories rest closed; these open each menu of the Default story the way a user walks it.
describe('Look parity with components/FilterInput: Default, menus open', () => {
  const Ds = storyComponent(composeStories(DsFilterInput), 'Default');
  const Lab = labHalf(LabFilterInput, 'Default');
  const openFieldMenu = async () => {
    await userEvent.click(within(screen.getByTestId('filter-input')).getByRole('combobox'));
    await screen.findByRole('menuitem', { name: /Application ID/ });
  };
  const pickField = (label: string) => async () => {
    await openFieldMenu();
    await userEvent.click(screen.getByRole('menuitem', { name: new RegExp(label) }));
    await waitFor(() => expect(screen.queryByRole('menuitem', { name: /Attack Type/ })).toBeNull());
    await screen.findAllByRole('menuitem');
  };
  const pickFirstOperator = (label: string) => async () => {
    await pickField(label)();
    const [first] = await screen.findAllByRole('menuitem');
    await userEvent.click(defined(first, 'the first operator'));
    await waitFor(() =>
      expect(screen.queryByRole('menuitem', { name: first?.textContent ?? '' })).toBeNull(),
    );
  };

  it.each([
    ['field menu', openFieldMenu],
    ['operator menu', pickField('Application ID')],
    [
      'value menu',
      async () => {
        await pickFirstOperator('Application ID')();
        await screen.findByRole('menuitem', { name: /API Console/ });
      },
    ],
    [
      'date menu',
      async () => {
        await pickFirstOperator('Started')();
        await screen.findAllByRole('gridcell');
      },
    ],
  ] as const)('%s looks the same', async (name, open) => {
    const prepare = async () => {
      await open();
      resolveSlotClasses();
    };
    const diff = await lookParity(<Lab />, <Ds />, {
      ...PARITY,
      ...(name === 'date menu' ? CALENDAR_PARITY : {}),
      prepare,
    });
    expect(diff).toBe('');
  });
});
