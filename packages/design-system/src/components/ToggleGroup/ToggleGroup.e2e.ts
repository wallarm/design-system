import { expect, test } from '@playwright/test';
import { createStoryHelper } from '@wallarm-org/playwright-config/storybook';

const storyNames = [
  'Basic',
  'Variants',
  'Sizes',
  'Spaced',
  'Vertical',
  'Full Width',
  'Disabled',
  'Icon Only',
];
const story = createStoryHelper('actions-togglegroup', storyNames);

test.describe('Component: ToggleGroup', () => {
  test.describe('Visual', () => {
    for (const name of storyNames) {
      test(`Should render ${name.toLowerCase()} correctly`, async ({ page }) => {
        await story.goto(page, name);
        await expect(page).toHaveScreenshot();
      });
    }
    test('Should render the middle focus ring correctly', async ({ page }) => {
      await story.goto(page, 'Basic');
      await page.keyboard.press('Tab');
      await expect(page.getByTestId('toggle-group--item').first()).toBeFocused();
      await expect(page.getByTestId('toggle-group--item').first()).toHaveAttribute('tabindex', '0');
      await page.keyboard.press('ArrowRight');
      await expect(page.getByTestId('toggle-group--item').nth(1)).toBeFocused();
      await expect(page).toHaveScreenshot();
    });
  });
  test.describe('Interactions', () => {
    test('Should toggle independently when clicked', async ({ page }) => {
      await story.goto(page, 'Basic');
      const items = page.getByTestId('toggle-group--item');
      await items.first().click();
      await expect(items.first()).toHaveAttribute('aria-pressed', 'true');
      await expect(items.nth(1)).toHaveAttribute('aria-pressed', 'true');
      await items.first().click();
      await expect(items.first()).toHaveAttribute('aria-pressed', 'false');
    });
    test('Should show a tooltip when an icon is hovered', async ({ page }) => {
      await story.goto(page, 'Icon Only');
      // TooltipTrigger owns the shared button's test id through asChild.
      await page.getByTestId('toggle-group--trigger').first().hover();
      await expect(page.getByRole('tooltip')).toHaveText('Search');
    });
  });
  test.describe('Accessibility', () => {
    test('Should be navigable via arrow and Space keys', async ({ page }) => {
      await story.goto(page, 'Basic');
      await expect(page.getByRole('group', { name: 'Search options' })).toBeVisible();
      await page.keyboard.press('Tab');
      const items = page.getByTestId('toggle-group--item');
      await expect(items.first()).toBeFocused();
      await expect(items.first()).toHaveAttribute('tabindex', '0');
      await page.keyboard.press('End');
      await expect(items.last()).toBeFocused();
      await page.keyboard.press('Space');
      await expect(items.last()).toHaveAttribute('aria-pressed', 'true');
      await page.keyboard.press('Tab');
      await expect(items.last()).not.toBeFocused();
    });
  });
});
