import { expect, type Page, test } from '@playwright/test';
import { createStoryHelper } from '@wallarm-org/playwright-config/storybook';

const skeletonStory = createStoryHelper('loading-skeleton', [
  'Basic',
  'Shapes',
  'Transparent',
] as const);

const getSkeletons = (page: Page) => page.getByTestId('skeleton');

test.describe('Component: Skeleton', () => {
  test.describe('Visual', () => {
    test('Should render forced colors correctly', async ({ page }) => {
      await skeletonStory.goto(page, 'Basic');
      await page.emulateMedia({ forcedColors: 'active' });
      await expect(getSkeletons(page)).toHaveCSS('animation-name', 'none');
      await expect(getSkeletons(page)).toHaveCSS('outline-style', 'solid');
      await expect(page).toHaveScreenshot();
    });

    test('Should render shapes correctly', async ({ page }) => {
      await skeletonStory.goto(page, 'Shapes');
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await expect(page).toHaveScreenshot();
    });

    test('Should render transparent and filled skeletons correctly', async ({ page }) => {
      await skeletonStory.goto(page, 'Transparent');
      await expect(getSkeletons(page)).toHaveCount(2);

      await page.emulateMedia({ reducedMotion: 'reduce' });
      await expect(page).toHaveScreenshot();
    });
  });

  test.describe('Accessibility', () => {
    test('Should be animated via the default motion preference', async ({ page }) => {
      await skeletonStory.goto(page, 'Basic');
      await expect(getSkeletons(page)).toHaveCSS('animation-name', 'ds-shimmer');
    });

    test('Should be static via the reduced-motion preference', async ({ page }) => {
      await skeletonStory.goto(page, 'Basic');
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await expect(getSkeletons(page)).toHaveCSS('animation-name', 'none');
    });
  });
});
