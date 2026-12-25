import { expect, test } from '@playwright/test';
import { createStoryHelper } from '@wallarm-org/playwright-config/storybook';

const story = createStoryHelper('data-display-spoiler', [
  'Basic',
  'Short Content',
  'Without Fade',
  'Trigger Alignment',
  'With Focusable Content',
]);

test.describe('Component: Spoiler', () => {
  test.describe('Visual', () => {
    for (const name of [
      'Basic',
      'Short Content',
      'Without Fade',
      'Trigger Alignment',
    ] satisfies Array<'Basic' | 'Short Content' | 'Without Fade' | 'Trigger Alignment'>) {
      test(`Should render ${name.toLowerCase()} correctly`, async ({ page }) => {
        await story.goto(page, name);
        await expect(page).toHaveScreenshot();
      });
    }
    test('Should render expanded content correctly', async ({ page }) => {
      await story.goto(page, 'Basic');
      await page.getByTestId('spoiler--trigger').click();
      await expect
        .poll(() =>
          page.getByTestId('spoiler--content').evaluate(e => e.getBoundingClientRect().height),
        )
        .toBeGreaterThan(120);
      await expect(page).toHaveScreenshot();
    });
    test('Should render the dark theme correctly', async ({ page }) => {
      await story.goto(page, 'Basic');
      await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
      await expect(page).toHaveScreenshot();
    });
  });
  test.describe('Interactions', () => {
    test('Should expand and collapse when clicked', async ({ page }) => {
      await story.goto(page, 'Basic');
      const button = page.getByTestId('spoiler--trigger');
      await button.click();
      await expect(button).toHaveAttribute('aria-expanded', 'true');
      await button.click();
      await expect(page.getByTestId('spoiler--content')).toHaveJSProperty('offsetHeight', 120);
    });
    test('Should hide the trigger when content fits', async ({ page }) => {
      await story.goto(page, 'Short Content');
      await expect(page.getByTestId('spoiler--trigger')).toHaveCount(0);
    });
    test('Should keep the trigger in view when closing a scrolled page', async ({ page }) => {
      await story.goto(page, 'Basic');
      await page.setViewportSize({ width: 800, height: 240 });
      const button = page.getByTestId('spoiler--trigger');
      await button.click();
      await button.scrollIntoViewIfNeeded();
      await button.click();
      await expect(button).toBeInViewport();
    });
  });
  test.describe('Accessibility', () => {
    test('Should reveal a clipped link via keyboard', async ({ page }) => {
      await story.goto(page, 'With Focusable Content');
      await page.keyboard.press('Tab');
      await expect(page.getByTestId('spoiler')).toHaveAttribute('data-state', 'open');
    });
    test('Should toggle via Enter and Space', async ({ page }) => {
      await story.goto(page, 'Basic');
      const button = page.getByTestId('spoiler--trigger');
      await button.focus();
      await page.keyboard.press('Enter');
      await expect(button).toHaveAttribute('aria-expanded', 'true');
      await page.keyboard.press('Space');
      await expect(button).toHaveAttribute('aria-expanded', 'false');
    });
  });
});
