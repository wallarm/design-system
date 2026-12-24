import { expect, test } from '@playwright/test';
import { createStoryHelper } from '@wallarm-org/playwright-config/storybook';

const story = createStoryHelper('data-display-marquee', [
  'Basic',
  'Paused',
  'Gaps',
  'Without Fade',
  'With Toggle',
  'With Links',
]);
test.describe('Component: Marquee', () => {
  test.describe('Visual', () => {
    for (const name of ['Paused', 'Gaps', 'Without Fade', 'With Toggle'] satisfies Array<
      'Paused' | 'Gaps' | 'Without Fade' | 'With Toggle'
    >) {
      test(`Should render ${name.toLowerCase()} correctly`, async ({ page }) => {
        await story.goto(page, name);
        await expect(page).toHaveScreenshot();
      });
    }
    test('Should render the dark theme correctly', async ({ page }) => {
      await story.goto(page, 'Paused');
      await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
      await expect(page).toHaveScreenshot();
    });
    test('Should render reduced motion correctly', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await story.goto(page, 'Basic');
      await expect(page).toHaveScreenshot();
    });
  });
  test.describe('Interactions', () => {
    test('Should pause on hover and resume on leave', async ({ page }) => {
      await story.goto(page, 'Basic');
      const content = page.getByTestId('marquee--content');
      await expect
        .poll(() => content.evaluate(e => e.getAnimations({ subtree: true })[0]?.playState))
        .toBe('running');
      await content.hover();
      await expect
        .poll(() => content.evaluate(e => e.getAnimations({ subtree: true })[0]?.playState))
        .toBe('paused');
      await page.mouse.move(0, 0);
      await expect
        .poll(() => content.evaluate(e => e.getAnimations({ subtree: true })[0]?.playState))
        .toBe('running');
    });
    test('Should pause and resume when toggled', async ({ page }) => {
      await story.goto(page, 'Basic');
      const toggle = page.getByTestId('marquee--toggle');
      await toggle.click();
      await expect(toggle).toHaveText('Play');
      await toggle.click();
      await expect(toggle).toHaveText('Pause');
    });
    test('Should scroll under reduced motion without animation', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await story.goto(page, 'Basic');
      const content = page.getByTestId('marquee--content');
      expect(await content.evaluate(e => e.firstElementChild?.getAnimations().length)).toBe(0);
      await content.focus();
      await page.keyboard.press('ArrowRight');
      await expect.poll(() => content.evaluate(e => e.scrollLeft)).toBeGreaterThan(0);
      await expect(page.getByTestId('marquee--toggle')).toHaveCount(0);
    });
  });
  test.describe('Accessibility', () => {
    test('Should reveal real links via keyboard focus', async ({ page }) => {
      await story.goto(page, 'With Links');
      const link = page.getByTestId('marquee--list').getByTestId('link-Monitoring');
      await link.focus();
      await expect(page.getByTestId('marquee--content')).toHaveAttribute('data-focused');
      const bounds = await page.getByTestId('marquee--content').boundingBox();
      const box = await link.boundingBox();
      expect(bounds).not.toBeNull();
      expect(box).not.toBeNull();
      if (bounds && box) {
        expect(box.x).toBeGreaterThanOrEqual(bounds.x - 1);
        expect(box.x + box.width).toBeLessThanOrEqual(bounds.x + bounds.width + 1);
      }
    });
    test('Should name the group and toggle via keyboard', async ({ page }) => {
      await story.goto(page, 'Basic');
      await expect(page.getByRole('group', { name: 'Supported integrations' })).toBeVisible();
      await page.getByTestId('marquee--toggle').focus();
      await page.keyboard.press('Enter');
      await expect(page.getByTestId('marquee--toggle')).toHaveText('Play');
    });
  });
});
