import { expect, test } from '@playwright/test';
import { createStoryHelper } from '@wallarm-org/playwright-config/storybook';

const story = createStoryHelper('layout-scroll-fade', [
  'Vertical',
  'Fits',
  'Horizontal',
  'Both Axes',
  'Sticky Header',
  'Inside Scroll Area',
  'Clear Zone',
  'Nested',
]);

test.describe('Component: Scroll Fade', () => {
  test.describe('Visual', () => {
    for (const position of ['start', 'middle', 'end']) {
      test(`Should render vertical fade at the ${position} correctly`, async ({ page }) => {
        await story.goto(page, 'Vertical');
        const viewport = page.getByTestId('fade');
        await viewport.evaluate((element, state) => {
          const maximum = element.scrollHeight - element.clientHeight;
          element.scrollTop = state === 'start' ? 0 : state === 'end' ? maximum : maximum / 2;
        }, position);
        await expect
          .poll(() =>
            viewport.evaluate(element => [
              getComputedStyle(element).getPropertyValue('--ds-scroll-fade-t'),
              getComputedStyle(element).getPropertyValue('--ds-scroll-fade-b'),
            ]),
          )
          .toEqual([position === 'start' ? '0px' : '36px', position === 'end' ? '0px' : '36px']);
        await expect(page).toHaveScreenshot();
      });
    }

    test('Should render content that fits correctly', async ({ page }) => {
      await story.goto(page, 'Fits');
      await expect(page).toHaveScreenshot();
    });

    test('Should render horizontal fade correctly', async ({ page }) => {
      await story.goto(page, 'Horizontal');
      await page.getByTestId('fade').evaluate(element => {
        element.scrollLeft = 200;
      });
      await expect(page).toHaveScreenshot();
    });

    test('Should render both axes correctly', async ({ page }) => {
      await story.goto(page, 'Both Axes');
      await page.getByTestId('fade').evaluate(element => {
        element.scrollTop = 200;
        element.scrollLeft = 100;
      });
      await expect(page).toHaveScreenshot();
    });

    test('Should render the sticky header inset correctly', async ({ page }) => {
      await story.goto(page, 'Sticky Header');
      await page.getByTestId('fade').evaluate(element => {
        element.scrollTop = 200;
      });
      await expect(page).toHaveScreenshot();
    });

    test('Should render fade inside ScrollArea correctly', async ({ page }) => {
      await story.goto(page, 'Inside Scroll Area');
      const viewport = page.getByTestId('area--viewport');
      await viewport.evaluate(element => {
        element.scrollTop = 200;
      });
      await expect
        .poll(() =>
          viewport.evaluate(element =>
            getComputedStyle(element).getPropertyValue('--ds-scroll-fade-t'),
          ),
        )
        .toBe('36px');
      await expect(page).toHaveScreenshot();
    });

    test('Should render the dark theme correctly', async ({ page }) => {
      await story.goto(page, 'Vertical');
      await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
      await page.getByTestId('fade').evaluate(element => {
        element.scrollTop = 200;
      });
      await expect(page).toHaveScreenshot();
    });
  });

  test.describe('Interactions', () => {
    test('Should disable the clear strip when an edge size becomes zero', async ({ page }) => {
      await story.goto(page, 'Clear Zone');
      const viewport = page.getByTestId('fade');
      await viewport.evaluate(element => {
        element.scrollLeft = 150;
        element.style.setProperty('--scroll-fade-s-size', '0px');
      });
      // WebKit may retain the old animated length; the mask must still clamp it to zero.
      await expect
        .poll(() =>
          viewport.evaluate(
            element => getComputedStyle(element).maskImage.match(/rgb\(0, 0, 0\) 0px/g)?.length,
          ),
        )
        .toBe(2);
    });

    test('Should preserve the inner size when a parent overrides its edges', async ({ page }) => {
      await story.goto(page, 'Nested');
      await expect
        .poll(() =>
          page
            .getByTestId('inner')
            .evaluate(element => [
              getComputedStyle(element).getPropertyValue('--ds-scroll-fade-t'),
              getComputedStyle(element).getPropertyValue('--ds-scroll-fade-b'),
            ]),
        )
        .toEqual(['36px', '36px']);
    });

    test('Should remove the end fade when scrolled to the end', async ({ page }) => {
      await story.goto(page, 'Vertical');
      const viewport = page.getByTestId('fade');
      await viewport.evaluate(element => {
        element.scrollTop = element.scrollHeight;
      });
      await expect
        .poll(() =>
          viewport.evaluate(element =>
            getComputedStyle(element).getPropertyValue('--ds-scroll-fade-b'),
          ),
        )
        .toBe('0px');
    });
  });

  test.describe('Accessibility', () => {
    test('Should be visible outside the fade via Tab navigation', async ({ page }) => {
      await story.goto(page, 'Vertical');
      await page.getByTestId('row-0').focus();
      for (let index = 0; index < 10; index++) await page.keyboard.press('Tab');
      await expect(page.getByTestId('row-10')).toBeFocused();
      await expect
        .poll(async () => {
          const item = await page.getByTestId('row-10').boundingBox();
          const viewport = await page.getByTestId('fade').boundingBox();
          return item && viewport
            ? item.y + item.height <= viewport.y + viewport.height - 24
            : false;
        })
        .toBe(true);
    });

    test('Should be scrollable via keyboard End key', async ({ page }) => {
      await story.goto(page, 'Vertical');
      await page.getByTestId('row-0').focus();
      await page.keyboard.press('End');
      await expect
        .poll(() =>
          page
            .getByTestId('fade')
            .evaluate(element => element.scrollHeight - element.clientHeight - element.scrollTop),
        )
        .toBeLessThanOrEqual(1);
    });
  });
});
