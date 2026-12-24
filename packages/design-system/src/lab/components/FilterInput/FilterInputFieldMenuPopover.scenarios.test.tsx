// The scenarios of components/FilterInput/__tests__/FilterInputFieldMenuPopover.e2e.ts on the lab
// stories, under the same titles (R364).
// jsdom has no layout, so the geometry scenarios stand one in (`layout`): the field menu at a fixed
// rect, its rows 32 px apart under a scroll offset, and `document.elementFromPoint` answering from
// those rows. The list scrolls by moving that offset and sending the `scroll` event its viewport
// would; the popover's place is the positioner's `--x` / `--y`.
import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { defined, ofType } from '../../testing/dom';
import { renderStory } from '../../testing/labStory';
import * as FilterInputStories from './stories/FilterInput.stories';
import * as FieldMenuStories from './stories/FilterInputFieldMenu.stories';

const MENU = { x: 100, y: 60, width: 300, height: 400 };
const ROW = 32;
const PADDING = 8;

const menu = () => screen.getByTestId('field-menu');
const popover = () => screen.queryByTestId('field-menu-popover');
const rows = () => within(menu()).getAllByRole('menuitem');

/** The stand-in layout; `scroll(px)` scrolls the list beneath a still pointer. */
const layout = () => {
  let offset = 0;
  const rowTop = (row: Element) => MENU.y + PADDING + rows().findIndex(item => item === row) * ROW;
  const native = HTMLElement.prototype.getBoundingClientRect;
  rs.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: HTMLElement,
  ) {
    if (this.getAttribute('data-testid') === 'field-menu' && this.role === 'menu') {
      return new DOMRect(MENU.x, MENU.y, MENU.width, MENU.height);
    }
    if (this.role === 'menuitem' && menu().contains(this)) {
      return new DOMRect(MENU.x + PADDING, rowTop(this) - offset, MENU.width - 2 * PADDING, ROW);
    }
    return native.call(this);
  });
  document.elementFromPoint = (x: number, y: number) => {
    if (x < MENU.x || x > MENU.x + MENU.width || y < MENU.y || y > MENU.y + MENU.height) {
      return document.body;
    }
    return (
      rows().find(row => {
        const top = rowTop(row) - offset;
        return y >= top && y < top + ROW;
      }) ?? menu()
    );
  };
  return {
    scroll: (px: number) => {
      offset += px;
      // oxlint-disable-next-line wds/no-data-slot-locator -- DropdownMenuContent gives its scroll viewport no test id; the scroll event goes to the element the browser would scroll
      const viewport = menu().querySelector('[data-slot="scroll-area-viewport"]') ?? menu();
      viewport.dispatchEvent(new Event('scroll'));
    },
  };
};

afterEach(() => {
  rs.restoreAllMocks();
  Reflect.deleteProperty(document, 'elementFromPoint');
});

/** The popover's place, as its positioner sets it. */
const placed = () => {
  const { style } = ofType(popover()?.parentElement, HTMLElement, 'the popover positioner');
  return {
    x: parseFloat(style.getPropertyValue('--x')),
    y: parseFloat(style.getPropertyValue('--y')),
  };
};

const gotoFieldMenu = async (story: unknown) => {
  const user = userEvent.setup();
  renderStory(story);
  await user.click(screen.getByTestId('field-menu-trigger'));
  expect(await screen.findByTestId('field-menu')).toBeVisible();
  return user;
};

const row = (name: RegExp) => screen.getByRole('menuitem', { name });

describe('Component: FilterInput field-menu description popover (AS-1060)', () => {
  it('shows title + description on hover of a described field', async () => {
    const user = await gotoFieldMenu(FieldMenuStories.WithDescriptions);
    await user.hover(row(/^Attack type$/));

    const panel = await screen.findByTestId('field-menu-popover');
    expect(panel).toBeVisible();
    expect(panel).toHaveTextContent('Attack type');
    expect(panel).toHaveTextContent('Filter by the high-level category of the detected attack');
  });

  it('opens the popover to the right of the field menu', async () => {
    layout();
    const user = await gotoFieldMenu(FieldMenuStories.WithDescriptions);
    await user.hover(row(/^Attack type$/));
    expect(await screen.findByTestId('field-menu-popover')).toBeVisible();

    // A ~4 px gutter from the menu's edge, not from the padding-inset row.
    await waitFor(() => {
      const gap = placed().x - (MENU.x + MENU.width);
      expect(gap).toBeGreaterThanOrEqual(2);
      expect(gap).toBeLessThanOrEqual(6);
    });
  });

  it('realigns to the newly highlighted row when moving between described fields', async () => {
    layout();
    const user = await gotoFieldMenu(FieldMenuStories.WithDescriptions);
    await user.hover(row(/^Attack type$/));
    expect(await screen.findByTestId('field-menu-popover')).toBeVisible();

    // The popover stays mounted, so its anchor must follow the new row.
    const parameter = row(/^Parameter$/);
    await user.hover(parameter);
    await waitFor(() => expect(popover()).toHaveTextContent('Filter by the request parameter'));
    // right-start aligns the popover's top to the highlighted row's top.
    await waitFor(() =>
      expect(Math.abs(placed().y - parameter.getBoundingClientRect().y)).toBeLessThan(16),
    );
  });

  it('renders the monospace example block for a non-obvious value format', async () => {
    const user = await gotoFieldMenu(FieldMenuStories.WithDescriptions);
    await user.hover(row(/^Parameter$/));

    const panel = await screen.findByTestId('field-menu-popover');
    expect(panel).toBeVisible();
    expect(panel).toHaveTextContent('post.user[*].name');
  });

  it('shows no popover for a field without a description', async () => {
    const user = await gotoFieldMenu(FieldMenuStories.WithDescriptions);
    await user.hover(row(/^No description field$/));
    expect(row(/^No description field$/)).toHaveAttribute('data-highlighted');

    expect(popover()).toBeNull();
  });

  it('does not open a popover for a group header', async () => {
    const user = await gotoFieldMenu(FieldMenuStories.WithDescriptions);
    // The header is a non-interactive label.
    await user.hover(screen.getByText('Threat classification'));

    expect(popover()).toBeNull();
  });

  it('opens the popover on keyboard focus (arrow navigation)', async () => {
    const user = await gotoFieldMenu(FieldMenuStories.WithDescriptions);
    expect(popover()).toBeNull();

    // An arrow-key highlight, not a hover, opens it too.
    await user.keyboard('{ArrowDown}');
    const panel = await screen.findByTestId('field-menu-popover');
    expect(panel).toBeVisible();
    expect(panel).toHaveTextContent('Attack type');
  });

  it('follows the row under the cursor when the list scrolls beneath it', async () => {
    const list = layout();
    const user = await gotoFieldMenu(FieldMenuStories.WithScrollableDescriptions);
    const px = MENU.x + 40;
    const py = MENU.y + MENU.height / 2;

    // A real pointer resting on a row: the last pointer the re-hit-test uses.
    const under = () => ofType(document.elementFromPoint(px, py), HTMLElement, 'the row under');
    await user.pointer({ target: under(), coords: { clientX: px, clientY: py } });
    const panel = await screen.findByTestId('field-menu-popover');
    expect(panel).toBeVisible();
    const before = panel.textContent;
    const rowBefore = under().textContent;

    for (let i = 0; i < 4; i++) list.scroll(44);

    const rowAfter = under().textContent ?? '';
    expect(rowAfter).not.toBe(rowBefore);
    await waitFor(() => expect(popover()).toHaveTextContent(rowAfter));
    expect(popover()?.textContent).not.toBe(before);
  });

  it('keyboard navigation is not hijacked by a resting pointer during scroll', async () => {
    const list = layout();
    const user = await gotoFieldMenu(FieldMenuStories.WithScrollableDescriptions);
    const px = MENU.x + 40;
    const py = MENU.y + 40;

    // Park the pointer on an upper row (Field 1), then drive the highlight down until the list
    // scrolls.
    await user.pointer({
      target: ofType(document.elementFromPoint(px, py), HTMLElement, 'the row under'),
      coords: { clientX: px, clientY: py },
    });
    expect(await screen.findByTestId('field-menu-popover')).toBeVisible();
    for (let i = 0; i < 14; i++) {
      await user.keyboard('{ArrowDown}');
      if (i >= 10) list.scroll(ROW);
    }

    // The scroll must not move the highlight to the parked pointer's row: keyboard wins.
    await waitFor(() => {
      const highlighted = rows().find(item => item.hasAttribute('data-highlighted'));
      expect(highlighted).toHaveTextContent('Field 15');
      expect(popover()).toHaveTextContent(highlighted?.textContent ?? '');
    });
    await new Promise(resolve => requestAnimationFrame(resolve));
    expect(rows().find(item => item.hasAttribute('data-highlighted'))).toHaveTextContent(
      'Field 15',
    );
  });
});

describe('Component: FilterInput chip attribute tooltip (AS-1060)', () => {
  it('shows the description in a dark tooltip on the attribute segment', async () => {
    const user = userEvent.setup();
    renderStory(FilterInputStories.WithDescribedChip);
    const chip = defined(screen.getAllByTestId('filter-input--condition-chip')[0], 'a chip');
    expect(chip).toBeVisible();
    await user.hover(within(chip).getByTestId('filter-input--condition-chip--attribute'));

    const tooltip = await screen.findByRole('tooltip', {}, { timeout: 2000 });
    expect(tooltip).toBeVisible();
    expect(tooltip).toHaveTextContent(
      'Filter by the HTTP response status code returned to the attacker.',
    );
  });

  it('does not show the tooltip when hovering the value segment', async () => {
    const user = userEvent.setup();
    renderStory(FilterInputStories.WithDescribedChip);
    const chip = defined(screen.getAllByTestId('filter-input--condition-chip')[0], 'a chip');
    expect(chip).toBeVisible();
    await user.hover(within(chip).getByTestId('filter-input--condition-chip--value'));

    // Past the tooltip's open delay.
    await new Promise(resolve => setTimeout(resolve, 800));
    expect(screen.queryByRole('tooltip')).toBeNull();
  });
});
