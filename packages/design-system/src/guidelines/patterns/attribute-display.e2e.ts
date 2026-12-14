import { expect, test } from '@playwright/test';
import { createStoryHelper } from '@wallarm-org/playwright-config/storybook';

const attributeDisplayStory = createStoryHelper('patterns-attribute-display', [
  'Default',
  'People',
  'Empty Values',
  'Catalog',
  'Statuses',
  'Formats',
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

    test('Should render the catalog table correctly', async ({ page }) => {
      await attributeDisplayStory.goto(page, 'Catalog');
      await expect(page.getByTestId('catalog-table--container--row')).toHaveCount(8);
      await expect(page).toHaveScreenshot();
    });

    test('Should render the status vocabulary correctly', async ({ page }) => {
      await attributeDisplayStory.goto(page, 'Statuses');
      await expect(page.getByTestId('statuses-table--container--row')).toHaveCount(16);
      await expect(page).toHaveScreenshot();
    });

    test('Should render the formats table correctly', async ({ page }) => {
      await attributeDisplayStory.goto(page, 'Formats');
      await expect(page.getByTestId('formats-table--container--row')).toHaveCount(10);
      await expect(page).toHaveScreenshot();
    });
  });
});
