import { expect, test } from '@playwright/test';
import { createStoryHelper } from '@wallarm-org/playwright-config/storybook';
const story = createStoryHelper('layout-scroller', [
  'Basic',
  'No Overflow',
  'On Surface',
  'Plain Content',
  'Selected Item',
]);
test.describe('Component: Scroller', () => {
  test.describe('Visual', () => {
    for (const position of ['start', 'middle', 'end']) {
      test(`Should render the ${position} edge correctly`, async ({ page }) => {
        await story.goto(page, 'Basic');
        await page.getByTestId('scroller--viewport').evaluate((element, position) => {
          element.scrollTo({
            left: position === 'start' ? 0 : position === 'end' ? element.scrollWidth : 200,
            behavior: 'instant',
          });
        }, position);
        await expect(page).toHaveScreenshot();
      });
    }
    test('Should render fitting content correctly', async ({ page }) => {
      await story.goto(page, 'No Overflow');
      await expect(page).toHaveScreenshot();
    });
    test('Should render a dark surface correctly', async ({ page }) => {
      await story.goto(page, 'On Surface');
      await page.locator('html').evaluate(element => element.setAttribute('data-theme', 'dark'));
      await expect(page).toHaveScreenshot();
    });
  });
  test.describe('Interactions', () => {
    test('Should page without moving focus and hide Next at the end', async ({ page }) => {
      await story.goto(page, 'Basic');
      await page.getByTestId('item-0').focus();
      await page.getByTestId('scroller--next').click();
      await expect(page.getByTestId('item-0')).toBeFocused();
      await expect(page.getByTestId('scroller--previous')).toBeVisible();
      await page
        .getByTestId('scroller--viewport')
        .evaluate(element => element.scrollTo({ left: element.scrollWidth, behavior: 'instant' }));
      await expect(page.getByTestId('scroller--next')).toBeHidden();
    });
    test('Should reveal an initial selection', async ({ page }) => {
      await story.goto(page, 'Selected Item');
      await expect
        .poll(() => page.getByTestId('scroller--viewport').evaluate(element => element.scrollLeft))
        .toBeGreaterThan(0);
    });
  });
  test.describe('Accessibility', () => {
    test('Should keep focused items outside active fades via Tab', async ({ page }) => {
      await story.goto(page, 'Basic');
      await page.getByTestId('item-0').focus();
      for (let i = 0; i < 10; i++) await page.keyboard.press('Tab');
      await expect(page.getByTestId('item-10')).toBeFocused();
      await expect
        .poll(() =>
          page.getByTestId('item-10').evaluate(item => {
            const viewport = item.closest('[data-testid="scroller--viewport"]');
            if (!viewport) return false;
            const box = viewport.getBoundingClientRect();
            const target = item.getBoundingClientRect();
            const padding = Number.parseFloat(getComputedStyle(viewport).scrollPaddingInlineEnd);
            return target.left >= box.left && target.right <= box.right - padding + 1;
          }),
        )
        .toBe(true);
    });
    test('Should make plain content focusable via Tab', async ({ page }) => {
      await story.goto(page, 'Plain Content');
      await page.keyboard.press('Tab');
      await expect(page.getByTestId('scroller--viewport')).toBeFocused();
    });
  });
});
