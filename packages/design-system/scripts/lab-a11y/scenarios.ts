import type { Expect, Locator, Page } from '@playwright/test';

interface ScenarioArgs {
  page: Page;
  expect: Expect;
  /** Opens the twin's lab story of that name. */
  goto(story: string): Promise<void>;
}
type Scenario = (args: ScenarioArgs) => Promise<void>;

/**
 * Whether the element is what a press at its center hits. A tooltip takes no pointer events, which
 * `elementFromPoint` skips, so they are on for the test only.
 */
const isTopmost = (locator: Locator) =>
  locator.evaluate(async el => {
    await Promise.all(el.getAnimations().map(animation => animation.finished));
    const { pointerEvents } = (el as HTMLElement).style;
    (el as HTMLElement).style.pointerEvents = 'auto';
    const rect = el.getBoundingClientRect();
    const top = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
    (el as HTMLElement).style.pointerEvents = pointerEvents;
    return !!top && el.contains(top);
  });

const notPushedBack =
  (outer: 'dialog' | 'drawer', inner: 'dialog' | 'drawer'): Scenario =>
  async ({ page, expect, goto }) => {
    await goto(`With Nested ${inner === 'dialog' ? 'Dialog' : 'Drawer'}`);
    await page.getByRole('button', { name: `Open ${outer} with ${inner} inside` }).click();
    const content = page.getByTestId(`${outer}--content`);
    await expect(content).toBeVisible();

    await page.getByRole('button', { name: `Open ${inner}`, exact: true }).click();
    await expect(page.getByTestId(`${inner}--content`)).toBeVisible();

    await expect(content).not.toHaveAttribute('data-has-nested-same');
    const pushedBack = await content.evaluate(el => {
      const { scale, translate } = getComputedStyle(el);
      return { scale, translate };
    });
    expect(pushedBack).toEqual({ scale: 'none', translate: 'none' });
  };

const openNested = async ({ page, goto }: ScenarioArgs, outer: string, held: string) => {
  await goto(`With Nested ${held}`);
  await page
    .getByRole('button', { name: `Open ${outer} with nested ${held.toLowerCase()}` })
    .click();
  await page.getByRole('button', { name: `Open nested ${outer}` }).click();
};

const selectOnTop =
  (outer: 'dialog' | 'drawer'): Scenario =>
  async args => {
    const { page, expect } = args;
    await openNested(args, outer, 'Select');
    await page.getByTestId('nested-select--button').click();
    const content = page.getByTestId('nested-select--content');
    await expect(content).toBeVisible();
    expect(await isTopmost(content)).toBe(true);

    await page.getByRole('option', { name: 'Vue' }).click();
    await expect(content).toBeHidden();
  };

const menuOnTop =
  (outer: 'dialog' | 'drawer'): Scenario =>
  async args => {
    const { page, expect } = args;
    await openNested(args, outer, 'Select');
    await page.getByRole('button', { name: 'Open menu' }).click();
    const content = page.getByTestId('nested-dropdown--content');
    await expect(content).toBeVisible();
    expect(await isTopmost(content)).toBe(true);

    await page.getByRole('menuitem', { name: 'First action' }).click();
    await expect(content).toBeHidden();
  };

// The hidden DS copy has the same test id.
const drawerTrigger = (page: Page) => page.getByTestId('lab').getByTestId('drawer--trigger');

// The DS delays, which a fake clock steps over.
const CARD_OPEN = 600;
const CARD_CLOSE = 300;
const TOOLTIP_OPEN = 400;

/**
 * The DS e2e scenarios only a real browser can run (layout, scrolling, hit testing), on the lab
 * stories: by twin, then by DS title. `lab:a11y` runs them.
 */
export const BROWSER_SCENARIOS: Record<string, Record<string, Scenario>> = {
  Dialog: {
    'Should not push the dialog back when a drawer opens inside it': notPushedBack(
      'dialog',
      'drawer',
    ),
    'Should stack the select dropdown above a nested dialog when opened inside it':
      selectOnTop('dialog'),
    'Should stack the dropdown menu above a nested dialog when opened inside it':
      menuOnTop('dialog'),
    'Should stack the calendar above a nested dialog when opened inside it': async args => {
      const { page, expect } = args;
      await openNested(args, 'dialog', 'Calendar');
      await page.getByRole('button', { name: 'Open calendar' }).click();
      const content = page.getByTestId('nested-calendar--content');
      await expect(content).toBeVisible();

      // Most of the calendar is below the dialog: look where the two overlap.
      const dialog = await page.getByTestId('nested-dialog--content').boundingBox();
      const isOnTop = await content.evaluate(async (el, box) => {
        await Promise.all(el.getAnimations().map(animation => animation.finished));
        if (!box) return false;
        const rect = el.getBoundingClientRect();
        const left = Math.max(rect.left, box.x);
        const right = Math.min(rect.right, box.x + box.width);
        const top = Math.max(rect.top, box.y);
        const bottom = Math.min(rect.bottom, box.y + box.height);
        const hit = document.elementFromPoint((left + right) / 2, (top + bottom) / 2);
        return left < right && top < bottom && !!hit && el.contains(hit);
      }, dialog);
      expect(isOnTop).toBe(true);

      await content.locator('[aria-current=date]').click();
      await expect(content).toBeHidden();
    },
  },
  Drawer: {
    'Should not push the drawer back when a dialog opens inside it': notPushedBack(
      'drawer',
      'dialog',
    ),
    'Should stack the select dropdown above a nested drawer when opened inside it':
      selectOnTop('drawer'),
    'Should stack the dropdown menu above a nested drawer when opened inside it':
      menuOnTop('drawer'),
    'Should reflow the OverflowList when the drawer is resized wider': async ({
      page,
      expect,
      goto,
    }) => {
      await goto('Resizable With Overflow List');
      await drawerTrigger(page).click();
      await expect(page.getByTestId('drawer--content')).toBeVisible();
      const countTags = () =>
        page
          .getByTestId('tags-overflow-list')
          .getByTestId('tag')
          .filter({ hasNotText: /^\+\d+$/ })
          .count();
      const before = await countTags();
      expect(before).toBeGreaterThan(0);

      const handle = page.getByTestId('drawer--resize-handle');
      const box = await handle.boundingBox();
      if (!box) throw new Error('Resize handle not found');
      await handle.hover();
      await page.mouse.down();
      await expect(handle).toHaveAttribute('data-resizing', 'true');
      await page.mouse.move(box.x + box.width / 2 - 400, box.y + box.height / 2, { steps: 20 });
      await page.mouse.up();

      await expect.poll(countTags).toBeGreaterThan(before);
    },
    'Should truncate a long value when it is wider than the drawer body': async ({
      page,
      expect,
      goto,
    }) => {
      await goto('Long Values');
      await drawerTrigger(page).click();
      await expect(page.getByTestId('drawer--content')).toBeVisible();

      const content = await page.getByTestId('drawer--content').boundingBox();
      const value = await page.getByTestId('url-attribute--value').boundingBox();
      const input = await page.getByTestId('notes-input').boundingBox();
      if (!content || !value || !input) throw new Error('Drawer content, value or input not found');
      const drawerRight = content.x + content.width;
      expect(value.x + value.width).toBeLessThanOrEqual(drawerRight);
      expect(input.x + input.width).toBeLessThanOrEqual(drawerRight);
      expect(
        await page.getByTestId('url-text').evaluate(el => el.scrollWidth > el.clientWidth),
      ).toBe(true);
    },
    'Should be closed without scrolling the page via the close button': async ({
      page,
      expect,
      goto,
    }) => {
      await goto('Non Modal');
      const trigger = drawerTrigger(page);
      await trigger.focus();
      await page.keyboard.press('Enter');
      await expect(page.getByTestId('drawer--content')).toBeVisible();
      await page.evaluate(() => window.scrollTo(0, 800));
      const scrolled = await page.evaluate(() => window.scrollY);
      expect(scrolled).toBeGreaterThan(0);

      await page.getByTestId('drawer--close').click();

      await expect(page.getByTestId('drawer--content')).toBeHidden();
      await expect(trigger).toBeFocused();
      expect(await page.evaluate(() => window.scrollY)).toBe(scrolled);
    },
  },
  DropdownMenu: {
    'Should allow selecting text in the context-trigger area with a mouse': async ({
      page,
      expect,
      goto,
    }) => {
      await goto('Context');
      await page.getByTestId('lab').getByText('Right click here').dblclick();
      expect(await page.evaluate(() => window.getSelection()?.toString())).toMatch(/\S/);
    },
  },
  HoverCard: {
    'Should stack title tooltip above the card when long title is hovered': async ({
      page,
      expect,
      goto,
    }) => {
      await goto('Long Values');
      await page.getByTestId('lab-long-card--trigger').hover();
      await expect(page.getByTestId('lab-long-card--content')).toBeVisible();

      await page.getByTestId('lab-long-card--title').hover();
      const tooltip = page.getByTestId('lab-long-card--title--content');
      await expect(tooltip).toBeVisible();
      expect(await isTopmost(tooltip)).toBe(true);
    },
    'Should stay open when pointer moves onto a tooltip inside the card': async ({
      page,
      expect,
      goto,
    }) => {
      await goto('In Table');
      await page.clock.install();
      await page.getByTestId('lab-user-card-4--trigger').hover();
      await page.clock.runFor(CARD_OPEN);
      const card = page.getByTestId('lab-user-card-4--content');
      await expect(card).toBeVisible();

      // Step onto the card first, then rest on the title.
      await page.getByTestId('lab-user-card-4--header').hover();
      await page.clock.runFor(CARD_CLOSE);
      await page.getByTestId('lab-user-card-4--title').hover();
      await page.clock.runFor(CARD_OPEN);
      const tooltip = page.getByTestId('lab-user-card-4--title--content');
      await expect(tooltip).toBeVisible();

      // The tooltip takes no pointer events, which `force` skips the check for.
      await tooltip.hover({ force: true });
      await page.clock.runFor(CARD_CLOSE * 3);
      await expect(card).toBeVisible();
    },
    'Should show no name tooltip when truncated table name is hovered': async ({
      page,
      expect,
      goto,
    }) => {
      await goto('In Table');
      await page.clock.install();
      const trigger = page.getByTestId('lab-user-card-4--trigger');
      await trigger.hover();
      await page.clock.runFor(TOOLTIP_OPEN);
      await expect(page.getByRole('tooltip')).toHaveCount(0);
      await page.clock.runFor(CARD_OPEN - TOOLTIP_OPEN);
      await expect(page.getByTestId('lab-user-card-4--content')).toBeVisible();
      await expect(page.getByRole('tooltip')).toHaveCount(0);
      await expect(trigger).toHaveCount(1);
    },
    'Should replace trigger tooltip with card when trigger with tooltip is hovered': async ({
      page,
      expect,
      goto,
    }) => {
      await goto('With Tooltip');
      await page.clock.install();
      const trigger = page.getByTestId('lab-tooltip-card--trigger');
      const tooltip = page.getByTestId('lab-tooltip-card-tooltip--content');
      const card = page.getByTestId('lab-tooltip-card--content');

      await trigger.hover();
      await page.clock.runFor(TOOLTIP_OPEN);
      await expect(tooltip).toBeVisible();
      await expect(card).toBeHidden();

      await page.clock.runFor(CARD_OPEN - TOOLTIP_OPEN);
      await expect(card).toBeVisible();
      await expect(tooltip).toBeHidden();

      // The card sits under its trigger.
      const from = await trigger.boundingBox();
      const to = await card.boundingBox();
      if (!from || !to) throw new Error('Trigger or card not found');
      expect(to.y).toBeGreaterThan(from.y + from.height);
      expect(Math.abs(to.x - from.x)).toBeLessThan(2);

      // The tooltip stays off while the card is up.
      await page.getByTestId('lab-tooltip-card--header').hover();
      await trigger.hover();
      await page.clock.runFor(TOOLTIP_OPEN * 2);
      await expect(tooltip).toBeHidden();
      await expect(card).toBeVisible();
    },
  },
  Slider: {
    'Should jump the nearest thumb when a tick label is clicked': async ({
      page,
      expect,
      goto,
    }) => {
      await goto('Labeled');
      const lab = page.getByTestId('lab');
      const thumb = lab.getByRole('slider');
      await expect(thumb).toHaveAttribute('aria-valuenow', '50');
      await lab.getByText('High', { exact: true }).click();
      await expect(thumb).toHaveAttribute('aria-valuenow', '100');
      await expect(thumb).toHaveAttribute('aria-valuetext', 'High');
    },
  },
  Toast: {
    'Should stack the toast above open drawer and nested dialog overlays': async ({
      page,
      expect,
      goto,
    }) => {
      const toasts = page.getByText('Saved', { exact: true });
      // Polled: the toast slides in.
      const frontOnTop = async () => {
        await expect(toasts.first()).toBeVisible();
        await expect.poll(() => isTopmost(toasts.first())).toBe(true);
      };
      await goto('With Nested Overlays');
      await page.getByRole('button', { name: 'Open drawer' }).click();
      await page.getByRole('button', { name: 'Show toast from drawer' }).click();
      await frontOnTop();

      await page.getByRole('button', { name: 'Open nested dialog' }).click();
      await page.getByRole('button', { name: 'Show toast from nested dialog' }).click();
      await expect(toasts).toHaveCount(2);
      await frontOnTop();
    },
  },
  Tooltip: {
    'Should stack the tooltip above a nested dialog when hovered inside it': async ({
      page,
      expect,
      goto,
    }) => {
      await goto('With Nested Dialog');
      await page.getByRole('button', { name: 'Open dialog with nested tooltip' }).click();
      await page.getByRole('button', { name: 'Open nested dialog' }).click();
      await page.getByTestId('nested-tooltip--trigger').hover();

      const content = page.getByTestId('nested-tooltip--content');
      await expect(content).toBeVisible();
      expect(await isTopmost(content)).toBe(true);
    },
  },
};
