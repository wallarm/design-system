// The scenarios of components/FilterInput/__tests__/FilterInputEditing.e2e.ts on the lab stories,
// under the same titles (R364). DS skips that whole describe (its TODO); here every scenario runs.
// Changed from DS, which the skipped spec never caught up with:
// - The error scenarios read `error` as the segment it names ('value', 'attribute'), not `true`: the
//   DS `ChipErrorSegment` the expression carries.
// - The multi-select scenario uses Blocking Status / 'in' (IN) / Monitoring, Blocked: the DS
//   Default story's fields have no Status with Registered, nor an 'is one of' operator. It commits
//   the values with an outside click (blur), as FilterInputValueSubmenu.e2e.ts does: Escape discards
//   the chip being built, in DS too.
// A chip segment is clicked with `press`: the button stays down a frame, as under a person's (or
// Playwright's) mouse. An open menu dismisses the frame after pointerdown, as in Ark, so a press and
// release in one task would land the click before the dismissal (DS in jsdom does the same).
import { describe, expect, it } from '@rstest/core';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';

import { defined, ofType } from '../../testing/dom';
import { renderStory } from '../../testing/labStory';
import * as Stories from './stories/FilterInputComposition.stories';

const field = () => screen.getByTestId('filter-input');
const input = () => within(field()).getByRole('combobox');
const fieldMenu = () => screen.queryByTestId('filter-input--field-menu');
const chips = () => screen.queryAllByTestId('filter-input--condition-chip');
const chipWith = (text: string) => {
  const chip = chips().find(el => el.textContent?.includes(text));
  if (!chip) throw new Error(`no chip with "${text}"`);
  return chip;
};
const segment = (chip: HTMLElement, name: 'attribute' | 'operator' | 'value') =>
  within(chip).getByTestId(`filter-input--condition-chip--${name}`);
/** The input of the segment being edited. */
const segmentInput = () =>
  waitFor(() => {
    const found = screen
      .getAllByTestId(/^filter-input--condition-chip--(attribute|operator|value)$/)
      .flatMap(el => [...el.querySelectorAll('input')]);
    if (found.length !== 1) throw new Error(`${found.length} segment inputs`);
    return ofType(found[0], HTMLInputElement, 'the segment input');
  });
const expression = (): unknown =>
  JSON.parse(screen.getByTestId('expression-debug').textContent ?? '');

/** The first menu item, or the first one with `text`, once it is there. */
const menuItem = (text?: string) =>
  waitFor(() => {
    const item = screen
      .getAllByRole('menuitem')
      .find(el => text === undefined || el.textContent?.includes(text));
    if (!item) throw new Error(`no menu item "${text}"`);
    return item;
  });

/** Clicks a menu item and waits for its menu to hand over (the item leaves). */
const pick = async (user: UserEvent, text?: string) => {
  const item = await menuItem(text);
  await user.click(item);
  await waitFor(() => expect(item).not.toBeInTheDocument());
};

const frame = () => act(() => new Promise(resolve => requestAnimationFrame(resolve)));

/** A click whose button stays down a frame, as a person's does. */
const press = async (user: UserEvent, target: HTMLElement) => {
  await user.pointer({ keys: '[MouseLeft>]', target });
  await frame();
  await user.pointer({ keys: '[/MouseLeft]', target });
};

const setup = (story: unknown = Stories.Simple) => {
  const user = userEvent.setup();
  renderStory(story);
  return user;
};

const createChipWithSelection = async (user: UserEvent, fieldText: string, valueText: string) => {
  await user.click(input());
  await pick(user, fieldText);
  await pick(user);
  await pick(user, valueText);
  await waitFor(() => expect(chips()[0]).toBeVisible());
};

const createMultiSelectChip = async (
  user: UserEvent,
  fieldText: string,
  operatorText: string,
  valueTexts: string[],
) => {
  await user.click(input());
  await pick(user, fieldText);
  await pick(user, operatorText);
  for (const text of valueTexts) await user.click(await menuItem(text));
  await press(user, document.body);
  await waitFor(() => expect(chips()[0]).toBeVisible());
};

/**
 * Clicks a chip's attribute and types `text` into it, as Playwright's `fill`: once the edit has
 * settled. The segment selects its text a second frame into the edit (DS's double rAF), which a key
 * typed before it would be overwritten by.
 */
const typeAttribute = async (user: UserEvent, chip: HTMLElement, text: string) => {
  await press(user, segment(chip, 'attribute'));
  const edit = await segmentInput();
  await waitFor(() => expect(edit).toHaveFocus());
  await frame();
  await frame();
  await user.clear(edit);
  await user.type(edit, text, { skipClick: true });
};

describe('Interactions', () => {
  it('Should change attribute when selecting from dropdown during edit', async () => {
    const user = setup();
    await createChipWithSelection(user, 'Status', 'Active');
    const chip = chipWith('Status');
    expect(chip).toBeVisible();

    await press(user, segment(chip, 'attribute'));
    await waitFor(() => expect(fieldMenu()).toBeVisible());
    await user.click(await menuItem('Priority'));

    await waitFor(() => expect(chipWith('Priority')).toBeVisible());
    // It stays on the chip as is: no operator menu follows.
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
  });

  it('Should mark chip as error when attribute changed to incompatible field', async () => {
    const user = setup();
    await createChipWithSelection(user, 'Status', 'Active');
    const chip = chipWith('Status');
    expect(chip).toBeVisible();

    await press(user, segment(chip, 'attribute'));
    await waitFor(() => expect(fieldMenu()).toBeVisible());
    // "Active" is not a Priority value.
    await user.click(await menuItem('Priority'));

    await waitFor(() => expect(expression()).toMatchObject({ error: 'value' }));
  });

  it('Should mark chip as error when custom unknown attribute is typed', async () => {
    const user = setup();
    await createChipWithSelection(user, 'Status', 'Active');
    await typeAttribute(user, chipWith('Status'), 'UnknownField');
    await user.keyboard('{Enter}');

    await waitFor(() => expect(chipWith('UnknownField')).toBeVisible());
    expect(expression()).toMatchObject({ error: 'attribute' });
  });

  it('Should open field dropdown when clicking attribute of error chip', async () => {
    const user = setup();
    await createChipWithSelection(user, 'Status', 'Active');
    await typeAttribute(user, chipWith('Status'), 'BadField');
    await user.keyboard('{Enter}');

    await waitFor(() => expect(chipWith('BadField')).toBeVisible());
    await press(user, segment(chipWith('BadField'), 'attribute'));
    await waitFor(() => expect(fieldMenu()).toBeVisible());

    await user.click(await menuItem('Status'));
    await waitFor(() => expect(chipWith('Status')).toBeVisible());
  });

  it('Should not auto-highlight first dropdown item when focus is on input', async () => {
    const user = setup();
    await user.click(input());
    const menu = defined(fieldMenu(), 'the field menu');
    expect(menu).toBeVisible();
    const highlighted = () =>
      within(menu)
        .getAllByRole('menuitem')
        .filter(item => item.hasAttribute('data-highlighted'));

    expect(highlighted()).toHaveLength(0);
    await user.keyboard('{ArrowDown}');
    expect(highlighted()).toHaveLength(1);
  });

  it('Should show all multi-select options in original order during editing', async () => {
    const user = setup(Stories.Default);
    await createMultiSelectChip(user, 'Blocking Status', 'IN', ['Monitoring', 'Blocked']);

    await press(user, segment(defined(chips()[0], 'a chip'), 'value'));
    await menuItem();
    // All three options show, not filtered by the committed text, in config order.
    expect(screen.getAllByRole('menuitem').map(item => item.textContent)).toEqual([
      'Monitoring',
      'Blocked',
      'Partially Blocked',
    ]);
  });
});

describe('Accessibility', () => {
  it('Should commit attribute edit via Enter key', async () => {
    const user = setup();
    await createChipWithSelection(user, 'Status', 'Active');
    await typeAttribute(user, chipWith('Status'), 'Priority');
    await user.keyboard('{Enter}');

    await waitFor(() => expect(chipWith('Priority')).toBeVisible());
  });

  it('Should cancel attribute edit via Escape key', async () => {
    const user = setup();
    await createChipWithSelection(user, 'Status', 'Active');
    const chip = chipWith('Status');
    await typeAttribute(user, chip, 'Priority');
    await user.keyboard('{Escape}');

    await waitFor(() => expect(chip).toHaveTextContent('Status'));
  });
});
