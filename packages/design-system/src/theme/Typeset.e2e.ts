import { expect, test } from '@playwright/test';
import { createStoryHelper } from '@wallarm-org/playwright-config/storybook';

const stories = createStoryHelper('typography-typeset', [
  'Basic',
  'Compact',
  'Elements',
  'With Components',
  'Scrolling Table',
]);
const storyNames: Parameters<typeof stories.goto>[1][] = [
  'Basic',
  'Compact',
  'Elements',
  'With Components',
  'Scrolling Table',
];

test.describe('Component: Typeset', () => {
  test.describe('Visual', () => {
    for (const name of storyNames) {
      test(`Should render ${name.toLowerCase()} correctly`, async ({ page }) => {
        await stories.goto(page, name);
        await expect(page).toHaveScreenshot();
      });
    }
  });
  test.describe('Interactions', () => {
    test('Should scroll the table when an arrow key is pressed', async ({ page }) => {
      await stories.goto(page, 'Scrolling Table');
      const region = page.getByTestId('typeset-scroll');
      await region.focus();
      await page.keyboard.press('ArrowRight');
      await expect.poll(() => region.evaluate(node => node.scrollLeft)).toBeGreaterThan(0);
    });
  });
  test.describe('Accessibility', () => {
    test('Should be focusable via Tab key', async ({ page }) => {
      await stories.goto(page, 'Basic');
      await page.keyboard.press('Tab');
      const link = page.getByTestId('typeset-link');
      await expect(link).toBeFocused();
      await expect(link).not.toHaveCSS('box-shadow', 'none');
      await expect(page.getByRole('list')).toHaveCount(1);
      await expect(page.getByRole('listitem')).toHaveCount(3);
    });
    test('Should be identified via native table and region semantics', async ({ page }) => {
      await stories.goto(page, 'Scrolling Table');
      await expect(page.getByRole('region', { name: 'Endpoint inventory' })).toBeVisible();
      await expect(page.getByRole('table')).toBeVisible();
    });
  });
});
