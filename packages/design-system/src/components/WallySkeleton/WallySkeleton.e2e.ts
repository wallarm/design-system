import { expect, test } from '@playwright/test';
import { createStoryHelper } from '@wallarm-org/playwright-config/storybook';

const story = createStoryHelper('ai-wallyskeleton', ['Default', 'Narrow', 'Handoff'] as const);

test.describe('Component: WallySkeleton', () => {
  test.describe('Visual', () => {
    test('Should render the loading panel correctly', async ({ page }) => {
      await story.goto(page, 'Default');
      await expect(page.getByTestId('wally-loading')).toHaveScreenshot();
    });

    test('Should render a narrow loading panel correctly', async ({ page }) => {
      await story.goto(page, 'Narrow');
      await expect(page.getByTestId('wally-loading')).toHaveScreenshot();
    });
  });

  test.describe('Interactions', () => {
    test('Should hold the greeting Wally footprint of 120 × 113 px', async ({ page }) => {
      await story.goto(page, 'Default');
      const box = await page.getByTestId('wally-loading--wally').boundingBox();
      expect(box && { width: box.width, height: box.height }).toEqual({ width: 120, height: 113 });
    });

    test('Should preserve the image when the next loading stage remounts', async ({ page }) => {
      await story.goto(page, 'Handoff');
      const loading = page.getByTestId('wally-loading');
      const before = await loading.screenshot({ animations: 'allow' });

      await page.getByTestId('next-stage').click();

      expect(
        await loading.evaluate(element => element.getAnimations({ subtree: true }).length),
      ).toBe(0);
      // Compare the bytes without printing a multi-megabyte buffer diff on failure.
      expect((await loading.screenshot({ animations: 'allow' })).equals(before)).toBe(true);
    });
  });

  test.describe('Accessibility', () => {
    test('Should expose a single loading status without keyboard stops', async ({ page }) => {
      await story.goto(page, 'Default');
      const loading = page.getByTestId('wally-loading');
      await expect(loading).toHaveAccessibleName('Loading Wally');
      await expect(page.getByRole('status')).toHaveCount(1);
      await expect(loading).toHaveAttribute('aria-busy', 'true');
      await page.keyboard.press('Tab');
      expect(await loading.evaluate(element => element.contains(document.activeElement))).toBe(
        false,
      );
    });

    test('Should keep visible placeholders without motion', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await story.goto(page, 'Default');
      const loading = page.getByTestId('wally-loading');
      expect(
        await loading.evaluate(element =>
          Array.from(element.querySelectorAll('*')).every(
            child => getComputedStyle(child).animationName === 'none',
          ),
        ),
      ).toBe(true);
      const first = await loading.screenshot({ animations: 'allow' });
      expect(await loading.screenshot({ animations: 'allow' })).toEqual(first);
    });
  });
});
