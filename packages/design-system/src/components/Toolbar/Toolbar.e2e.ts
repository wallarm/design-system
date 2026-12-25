import { expect, test } from '@playwright/test';
import { createStoryHelper } from '@wallarm-org/playwright-config/storybook';
const names = ['Basic', 'Outline', 'Vertical', 'With Groups', 'With Tooltip'] satisfies Array<
  'Basic' | 'Outline' | 'Vertical' | 'With Groups' | 'With Tooltip'
>;
const story = createStoryHelper('actions-toolbar', [...names, 'With Menu', 'Disabled Item']);
test.describe('Component: Toolbar', () => {
  test.describe('Visual', () => {
    for (const name of names) {
      test(`Should render ${name} correctly`, async ({ page }) => {
        await story.goto(page, name);
        if (name === 'With Groups') await page.getByTestId('toolbar--button').nth(1).focus();
        if (name === 'With Tooltip') {
          await page.getByTestId('toolbar--button').first().focus();
          await expect(page.getByRole('tooltip')).toBeVisible();
        }
        await expect(page).toHaveScreenshot();
      });
    }
  });
  test.describe('Interactions', () => {
    test('Should wrap arrows and remember the last focused item on reentry', async ({ page }) => {
      await story.goto(page, 'Basic');
      const buttons = page.getByTestId('toolbar--button');
      await buttons.first().focus();
      await page.keyboard.press('ArrowLeft');
      await expect(buttons.last()).toBeFocused();
      await page.keyboard.press('Home');
      await expect(buttons.first()).toBeFocused();
      await page.keyboard.press('End');
      await expect(buttons.last()).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(buttons.last()).not.toBeFocused();
      await page.keyboard.press('Shift+Tab');
      await expect(buttons.last()).toBeFocused();
    });
    test('Should skip a disabled button', async ({ page }) => {
      await story.goto(page, 'Disabled Item');
      const buttons = page.getByTestId('toolbar--button');
      await buttons.first().focus();
      await page.keyboard.press('ArrowRight');
      await expect(buttons.last()).toBeFocused();
    });
    test('Should return focus when the menu closes', async ({ page }) => {
      await story.goto(page, 'With Menu');
      await page.getByTestId('more').focus();
      await page.keyboard.press('ArrowDown');
      await expect(page.getByRole('menu')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByTestId('more')).toBeFocused();
    });
  });
  test.describe('Accessibility', () => {
    test('Should expose a named toolbar with one tab stop', async ({ page }) => {
      await story.goto(page, 'Basic');
      await expect(page.getByRole('toolbar', { name: 'Document actions' })).toBeVisible();
      await expect(page.getByTestId('toolbar').locator('[tabindex="0"]')).toHaveCount(1);
    });
  });
});
