import { expect, test } from '@playwright/test';
import { createStoryHelper } from '@wallarm-org/playwright-config/storybook';

const story = createStoryHelper('actions-actionbar', [
  'Basic',
  'With Select All',
  'Absolute Placement',
  'With More Menu',
]);
test.describe('Component: ActionBar', () => {
  test.describe('Visual', () => {
    for (const name of ['Basic', 'With Select All', 'Absolute Placement'] satisfies Array<
      'Basic' | 'With Select All' | 'Absolute Placement'
    >) {
      test(`Should render ${name} correctly`, async ({ page }) => {
        await story.goto(page, name);
        await page.getByTestId('select').click();
        await expect(page.getByTestId('bar')).toHaveAttribute('data-state', 'open');
        await expect(page).toHaveScreenshot();
      });
    }
  });
  test.describe('Interactions', () => {
    test('Should clear selection when Clear is clicked', async ({ page }) => {
      await story.goto(page, 'Basic');
      await page.getByTestId('select').click();
      await page.getByTestId('bar--selection--clear').click();
      await expect(page.getByTestId('bar')).toBeHidden();
    });
    test('Should restore focus when a menu closes', async ({ page }) => {
      await story.goto(page, 'With More Menu');
      await page.getByTestId('select').click();
      await page.getByTestId('more').click();
      await page.keyboard.press('Escape');
      await expect(page.getByTestId('more')).toBeFocused();
    });
  });
  test.describe('Accessibility', () => {
    test('Should preserve selection when Escape is pressed inside the bar', async ({ page }) => {
      await story.goto(page, 'Basic');
      await page.getByTestId('select').click();
      await page.getByTestId('bar--selection--clear').focus();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('toolbar', { name: 'Bulk actions' })).toBeVisible();
    });
  });
});
