import { expect, test } from '@playwright/test';
import { createStoryHelper } from '@wallarm-org/playwright-config/storybook';

const attributePlacementStory = createStoryHelper('patterns-attributes-outside-tables', [
  'Places',
  'Rows',
  'Edit In Place',
  'Cards',
  'Header',
] as const);

test.describe('Pattern: Attributes outside tables', () => {
  test.describe('Visual', () => {
    test('Should render one object in four places correctly', async ({ page }) => {
      await attributePlacementStory.goto(page, 'Places');
      await expect(page.getByTestId('places-table--container--row')).toHaveCount(1);
      await expect(page.getByTestId('places-card')).toBeVisible();
      await expect(page).toHaveScreenshot();
    });

    test('Should render attribute rows correctly', async ({ page }) => {
      await attributePlacementStory.goto(page, 'Rows');
      await expect(page.getByTestId('rows')).toBeVisible();
      await expect(page).toHaveScreenshot();
    });

    test('Should render editable rows correctly', async ({ page }) => {
      await attributePlacementStory.goto(page, 'Edit In Place');
      await expect(page.getByTestId('edit-in-place')).toBeVisible();
      await expect(page).toHaveScreenshot();
    });

    test('Should render cards correctly', async ({ page }) => {
      await attributePlacementStory.goto(page, 'Cards');
      await expect(page.getByTestId('cards')).toBeVisible();
      await expect(page).toHaveScreenshot();
    });

    test('Should render the page header correctly', async ({ page }) => {
      await attributePlacementStory.goto(page, 'Header');
      await expect(page.getByTestId('header')).toBeVisible();
      await expect(page).toHaveScreenshot();
    });
  });

  test.describe('Interactions', () => {
    test('Should open the editor when a value is clicked', async ({ page }) => {
      await attributePlacementStory.goto(page, 'Edit In Place');
      await page.getByText('Block scanners').click();
      await expect(page.getByRole('textbox')).toHaveValue('Block scanners');
    });
  });
});
