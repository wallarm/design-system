import { expect, test } from '@playwright/test';
import { createStoryHelper } from '@wallarm-org/playwright-config/storybook';

const attributeDisplayStory = createStoryHelper('patterns-attribute-display', [
  'Default',
  'People',
  'Empty Values',
] as const);

test.describe('Pattern: Attribute display', () => {
  test.describe('Visual', () => {
    test('Should render the security table correctly', async ({ page }) => {
      await attributeDisplayStory.goto(page, 'Default');
      await expect(page.getByTestId('attacks-table--container--row')).toHaveCount(4);
      await expect(page).toHaveScreenshot();
    });

    test('Should render the people table correctly', async ({ page }) => {
      await attributeDisplayStory.goto(page, 'People');
      await expect(page.getByTestId('members-table--container--row')).toHaveCount(3);
      await expect(page).toHaveScreenshot();
    });

    test('Should render empty values correctly', async ({ page }) => {
      await attributeDisplayStory.goto(page, 'Empty Values');
      await expect(page.getByTestId('credentials-table--container--row')).toHaveCount(3);
      await expect(page).toHaveScreenshot();
    });
  });
});
