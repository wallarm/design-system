import { expect, type Locator, test } from '@playwright/test';
import { createStoryHelper } from '@wallarm-org/playwright-config/storybook';

const codeSnippetStory = createStoryHelper('data-display-codesnippet-codesnippet', [
  'Default',
  'With Line Numbers',
  'Sizes',
  'Line Annotations',
  'Line Colors',
  'Line Ranges',
  'Text Styles',
  'Line With Prefix',
  'Line Wrapping',
  'With Both Scrolls',
  'Custom Starting Line',
  'JSON With Shiki',
  'Typescript With Prism',
  'Bash With Prism',
  'HTML With Highlight Js',
  'HTTP Request With Prism',
  'HTTP Response With Shiki',
  'With Header',
  'With Tabs And Actions',
  'With Floating Actions',
  'Show More',
  'Virtualized',
  'Virtualized Wrapped',
  'Virtualized With Features',
  'Virtualized Code Change',
] as const);

test.describe('Component: CodeSnippet', () => {
  test.describe('Visual', () => {
    test('Default', async ({ page }) => {
      await codeSnippetStory.goto(page, 'Default');
      await expect(page).toHaveScreenshot();
    });

    test('WithLineNumbers', async ({ page }) => {
      await codeSnippetStory.goto(page, 'With Line Numbers');
      await expect(page).toHaveScreenshot();
    });

    test('Sizes', async ({ page }) => {
      await codeSnippetStory.goto(page, 'Sizes');
      await expect(page).toHaveScreenshot();
    });

    test('LineAnnotations', async ({ page }) => {
      await codeSnippetStory.goto(page, 'Line Annotations');
      await expect(page).toHaveScreenshot();
    });

    test('LineColors', async ({ page }) => {
      await codeSnippetStory.goto(page, 'Line Colors');
      await expect(page).toHaveScreenshot();
    });

    test('LineRanges', async ({ page }) => {
      await codeSnippetStory.goto(page, 'Line Ranges');
      await expect(page).toHaveScreenshot();
    });

    test('TextStyles', async ({ page }) => {
      await codeSnippetStory.goto(page, 'Text Styles');
      await expect(page).toHaveScreenshot();
    });

    test('LineWithPrefix', async ({ page }) => {
      await codeSnippetStory.goto(page, 'Line With Prefix');
      await expect(page).toHaveScreenshot();
    });

    test('LineWrapping', async ({ page }) => {
      await codeSnippetStory.goto(page, 'Line Wrapping');
      await expect(page).toHaveScreenshot();
    });

    test('WithBothScrolls', async ({ page }) => {
      await codeSnippetStory.goto(page, 'With Both Scrolls');
      await expect(page).toHaveScreenshot();
    });

    test('CustomStartingLine', async ({ page }) => {
      await codeSnippetStory.goto(page, 'Custom Starting Line');
      await expect(page).toHaveScreenshot();
    });

    test('JSONWithShiki', async ({ page }) => {
      await codeSnippetStory.goto(page, 'JSON With Shiki');
      await expect(page.locator('[data-slot=code-snippet-code]')).not.toHaveAttribute(
        'aria-busy',
        'true',
      );
      await expect(page).toHaveScreenshot();
    });

    test('TypescriptWithPrism', async ({ page }) => {
      await codeSnippetStory.goto(page, 'Typescript With Prism');
      await expect(page.locator('[data-slot=code-snippet-code]')).not.toHaveAttribute(
        'aria-busy',
        'true',
      );
      await expect(page).toHaveScreenshot();
    });

    test('BashWithPrism', async ({ page }) => {
      await codeSnippetStory.goto(page, 'Bash With Prism');
      await expect(page.locator('[data-slot=code-snippet-code]')).not.toHaveAttribute(
        'aria-busy',
        'true',
      );
      await expect(page).toHaveScreenshot();
    });

    test('HTMLWithHighlightJs', async ({ page }) => {
      await codeSnippetStory.goto(page, 'HTML With Highlight Js');
      await expect(page.locator('[data-slot=code-snippet-code]')).not.toHaveAttribute(
        'aria-busy',
        'true',
      );
      await expect(page).toHaveScreenshot();
    });

    test('HTTPRequestWithPrism', async ({ page }) => {
      await codeSnippetStory.goto(page, 'HTTP Request With Prism');
      await expect(page.locator('[data-slot=code-snippet-code]')).not.toHaveAttribute(
        'aria-busy',
        'true',
      );
      await expect(page).toHaveScreenshot();
    });

    test('HTTPResponseWithShiki', async ({ page }) => {
      await codeSnippetStory.goto(page, 'HTTP Response With Shiki');
      await expect(page.locator('[data-slot=code-snippet-code]')).not.toHaveAttribute(
        'aria-busy',
        'true',
      );
      await expect(page).toHaveScreenshot();
    });

    test('WithHeader', async ({ page }) => {
      await codeSnippetStory.goto(page, 'With Header');
      await expect(page).toHaveScreenshot();
    });

    test('WithTabsAndActions', async ({ page }) => {
      await codeSnippetStory.goto(page, 'With Tabs And Actions');
      await expect(page).toHaveScreenshot();
    });

    test('WithFloatingActions', async ({ page }) => {
      await codeSnippetStory.goto(page, 'With Floating Actions');
      await expect(page).toHaveScreenshot();
    });

    test('ShowMore', async ({ page }) => {
      await codeSnippetStory.goto(page, 'Show More');
      await expect(page).toHaveScreenshot();
    });
  });

  test.describe('Interactions', () => {
    test('Should copy code and show tooltip when copy button is clicked', async ({ page }) => {
      // Mock clipboard API before navigation for headless/Docker environments
      await page.addInitScript(() => {
        Object.defineProperty(navigator, 'clipboard', {
          value: { writeText: () => Promise.resolve() },
          writable: true,
          configurable: true,
        });
      });
      await codeSnippetStory.goto(page, 'With Tabs And Actions');

      const copyButton = page.getByRole('button', { name: 'Copy code' });
      await expect(copyButton).toBeVisible();
      await copyButton.click();

      // Tooltip should show "Copied"
      await expect(page.getByText('Copied')).toBeVisible();
    });

    test('Should toggle line wrapping when wrap button is clicked', async ({ page }) => {
      await codeSnippetStory.goto(page, 'With Tabs And Actions');

      const wrapButton = page.getByRole('button', { name: 'Toggle line wrapping' });
      await expect(wrapButton).toBeVisible();

      // Before wrap: code content should not have whitespace-pre-wrap
      const codeContent = page.getByTestId('tabs-actions--code').locator('code');
      await expect(codeContent).not.toHaveCSS('white-space', 'pre-wrap');

      await wrapButton.click();

      // After wrap: code content should have whitespace-pre-wrap
      await expect(codeContent).toHaveCSS('white-space', 'pre-wrap');
    });

    test('Should enter and exit fullscreen when fullscreen button is clicked', async ({ page }) => {
      await codeSnippetStory.goto(page, 'With Tabs And Actions');

      const fullscreenButton = page.getByRole('button', { name: 'Enter full screen' });
      await expect(fullscreenButton).toBeVisible();
      await fullscreenButton.click();

      // Should now show "Exit full screen" button
      const exitButton = page.getByRole('button', { name: 'Exit full screen' });
      await expect(exitButton).toBeVisible();

      // Press Escape to exit
      await page.keyboard.press('Escape');

      // Should be back to "Enter full screen" button
      await expect(page.getByRole('button', { name: 'Enter full screen' })).toBeVisible();
    });

    test('Should expand and collapse when show more button is clicked', async ({ page }) => {
      await codeSnippetStory.goto(page, 'Show More');

      // Scope to the first snippet (12 lines, maxLines=7)
      const firstSnippet = page.getByTestId('show-more-clipped');

      // Should show "Show more (5 lines)" button (12 total - 7 maxLines = 5 hidden)
      const showMoreButton = firstSnippet.getByRole('button', { name: /Show more/ });
      await expect(showMoreButton).toBeVisible();
      await expect(showMoreButton).toContainText('5 lines');

      // Count visible code lines before expanding
      const codeLines = firstSnippet.getByTestId('show-more-clipped--line');
      await expect(codeLines).toHaveCount(7);

      // Click to expand
      await showMoreButton.click();

      // All 12 lines should now be visible
      await expect(codeLines).toHaveCount(12);

      // Button should now say "Show less"
      const showLessButton = firstSnippet.getByRole('button', { name: /Show less/ });
      await expect(showLessButton).toBeVisible();

      // Click to collapse
      await showLessButton.click();
      await expect(codeLines).toHaveCount(7);

      // Second snippet (9 lines, maxLines=7) should NOT show "Show more" button
      // because only 2 lines would be hidden (below MIN_HIDDEN_LINES_THRESHOLD of 3)
      const secondSnippet = page.getByTestId('show-more-threshold');
      await expect(secondSnippet.getByRole('button', { name: /Show more/ })).not.toBeVisible();
      const secondCodeLines = secondSnippet.getByTestId('show-more-threshold--line');
      await expect(secondCodeLines).toHaveCount(9);
    });

    test('Should change displayed code when tab is switched', async ({ page }) => {
      await codeSnippetStory.goto(page, 'With Tabs And Actions');

      // Default tab is npm
      const codeElement = page.getByTestId('tabs-actions--code');
      await expect(codeElement).toContainText('npx wasd-new@latest');

      // Click pnpm tab
      await page.getByRole('tab', { name: 'pnpm' }).click();
      await expect(codeElement).toContainText('pnpm dlx wasd-new@latest');

      // Click yarn tab
      await page.getByRole('tab', { name: 'yarn' }).click();
      await expect(codeElement).toContainText('yarn dlx wasd-new@latest');

      // Click bun tab
      await page.getByRole('tab', { name: 'bun' }).click();
      await expect(codeElement).toContainText('bunx wasd-new@latest');
    });
  });

  test.describe('Virtualized', () => {
    /** Wait for syntax highlighting to complete (not just plain-text fallback). */
    const waitForHighlighting = async (codeEl: Locator) => {
      await expect(codeEl).not.toHaveAttribute('aria-busy', 'true');
    };

    test.describe('Visual', () => {
      test('Should render virtualized 1000-line code correctly', async ({ page }) => {
        await codeSnippetStory.goto(page, 'Virtualized');
        const codeEl = page.getByTestId('virtualized--code');
        await waitForHighlighting(codeEl);
        await expect(page).toHaveScreenshot();
      });

      test('Should render virtualized wrapped code correctly', async ({ page }) => {
        await codeSnippetStory.goto(page, 'Virtualized Wrapped');
        const codeEl = page.getByTestId('virtualized-wrapped--code');
        await waitForHighlighting(codeEl);
        await expect(page).toHaveScreenshot();
      });

      test('Should render virtualized code with colors and folds correctly', async ({ page }) => {
        await codeSnippetStory.goto(page, 'Virtualized With Features');
        const codeEl = page.getByTestId('virtualized-features--code');
        await waitForHighlighting(codeEl);
        await expect(page).toHaveScreenshot();
      });
    });

    test.describe('Interactions', () => {
      test('Should render bounded DOM nodes when virtualized', async ({ page }) => {
        await codeSnippetStory.goto(page, 'Virtualized');
        const codeEl = page.getByTestId('virtualized--code');
        await waitForHighlighting(codeEl);

        // The story has 1000 lines but virtualization should render far fewer.
        // Count line-number spans inside the line-numbers container (one per visible line).
        const lineNumbers = page.getByTestId('virtualized--line-numbers');
        const renderedCount = await lineNumbers.locator('span').count();

        // With overscan of 10 and ~20px lines in a 400px container, expect ~40 items.
        expect(renderedCount).toBeLessThan(80);
        expect(renderedCount).toBeGreaterThan(0);
      });

      test('Should show scrolled-to lines and hide initial lines when scrolled', async ({
        page,
      }) => {
        await codeSnippetStory.goto(page, 'Virtualized');
        const codeEl = page.getByTestId('virtualized--code');
        await waitForHighlighting(codeEl);

        // Line 1 should be visible before scrolling
        await expect(codeEl).toContainText('line1');

        const scrollContainer = page.getByTestId('virtualized--content');

        // Scroll down ~5000px ≈ line 250 at 20px per line
        await scrollContainer.evaluate((el: HTMLElement) => {
          el.scrollTop = 5000;
        });

        // After scrolling, line ~250 should be visible and line 1 should be gone
        await expect(codeEl).toContainText('line250');
        await expect(codeEl).not.toContainText('"value_1"');
      });

      test('Should preserve horizontal scroll position when long line unmounts', async ({
        page,
      }) => {
        // Narrow the viewport so the code content overflows horizontally
        await page.setViewportSize({ width: 200, height: 600 });
        await codeSnippetStory.goto(page, 'Virtualized');
        const scrollContainer = page.getByTestId('virtualized--content');
        const codeEl = page.getByTestId('virtualized--code');
        await waitForHighlighting(codeEl);

        // Scroll right to exercise horizontal scroll
        const scrollLeftBefore = await scrollContainer.evaluate((el: HTMLElement) => {
          el.scrollLeft = 100;
          return el.scrollLeft;
        });
        expect(scrollLeftBefore).toBeGreaterThan(0);

        // Scroll down far enough that the initial lines unmount
        await scrollContainer.evaluate((el: HTMLElement) => {
          el.scrollTop = 5000;
        });
        await expect(codeEl).toContainText('line250');

        // scrollLeft should be preserved via min-width on the code block
        const scrollLeftAfter = await scrollContainer.evaluate((el: HTMLElement) => el.scrollLeft);
        expect(scrollLeftAfter).toBe(scrollLeftBefore);
      });

      test('Should expand folds and show hidden lines when fold is toggled', async ({ page }) => {
        await codeSnippetStory.goto(page, 'Virtualized With Features');
        const codeEl = page.getByTestId('virtualized-features--code');
        await waitForHighlighting(codeEl);

        // The story has fold-1 collapsed (lines 20-50, label "31 lines").
        await expect(codeEl).not.toContainText('line25');

        const expandButton = page.getByRole('button', { name: 'Expand 31 lines' });
        await expect(expandButton).toBeVisible();
        await expandButton.click();

        await expect(page.getByRole('button', { name: 'Collapse 31 lines' })).toHaveAttribute(
          'aria-expanded',
          'true',
        );

        // Previously hidden fold lines should now be visible
        await expect(codeEl).toContainText('line25');
      });

      test('Should toggle line wrapping when wrap button is clicked', async ({ page }) => {
        await codeSnippetStory.goto(page, 'Virtualized');
        const codeEl = page.getByTestId('virtualized--code');
        await waitForHighlighting(codeEl);

        const wrapButton = page.getByRole('button', { name: 'Toggle line wrapping' });
        await expect(wrapButton).toBeVisible();

        await expect(codeEl).not.toHaveCSS('white-space', 'pre-wrap');

        await wrapButton.click();
        await expect(codeEl).toHaveCSS('white-space', 'pre-wrap');

        await wrapButton.click();
        await expect(codeEl).not.toHaveCSS('white-space', 'pre-wrap');
      });

      test('Should preserve visible lines when entering fullscreen after scrolling', async ({
        page,
      }) => {
        await codeSnippetStory.goto(page, 'Virtualized');
        const codeEl = page.getByTestId('virtualized--code');
        await waitForHighlighting(codeEl);

        const scrollContainer = page.getByTestId('virtualized--content');

        // Scroll to ~line 250 first
        await scrollContainer.evaluate((el: HTMLElement) => {
          el.scrollTop = 5000;
        });
        await expect(codeEl).toContainText('line250');

        // Enter fullscreen — scroll resets to top
        const fullscreenButton = page.getByRole('button', { name: 'Enter full screen' });
        await fullscreenButton.click();

        const exitButton = page.getByRole('button', { name: 'Exit full screen' });
        await expect(exitButton).toBeVisible();

        // Code should be visible from the top after fullscreen reset
        await expect(codeEl).toContainText('line1');

        // Exit fullscreen
        await page.keyboard.press('Escape');
        await expect(page.getByRole('button', { name: 'Enter full screen' })).toBeVisible();
      });

      test('Should update content when code prop changes', async ({ page }) => {
        await codeSnippetStory.goto(page, 'Virtualized Code Change');
        const codeEl = page.getByTestId('virtualized-change--code');
        await waitForHighlighting(codeEl);

        await expect(codeEl).toContainText('line1');
        await expect(codeEl).not.toContainText('updated1');

        await page.getByTestId('swap-code').click();

        await expect(codeEl).toContainText('updated1');
        await expect(codeEl).not.toContainText('"value_1"');

        await page.getByTestId('swap-code').click();
        await expect(codeEl).toContainText('line1');
      });
    });
  });
});

const inlineStory = createStoryHelper('data-display-codesnippet-inlinecodesnippet', [
  'Default',
  'Sizes',
  'Non Copyable',
  'Various Content',
] as const);

test.describe('Component: InlineCodeSnippet', () => {
  test.describe('Visual', () => {
    test('Default', async ({ page }) => {
      await inlineStory.goto(page, 'Default');
      await expect(page).toHaveScreenshot();
    });

    test('Sizes', async ({ page }) => {
      await inlineStory.goto(page, 'Sizes');
      await expect(page).toHaveScreenshot();
    });

    test('NonCopyable', async ({ page }) => {
      await inlineStory.goto(page, 'Non Copyable');
      await expect(page).toHaveScreenshot();
    });

    test('VariousContent', async ({ page }) => {
      await inlineStory.goto(page, 'Various Content');
      await expect(page).toHaveScreenshot();
    });
  });

  test.describe('Interactions', () => {
    test('Click copies when copyable, no copy when non-copyable', async ({ page }) => {
      // Mock clipboard API before navigation for headless/Docker environments
      await page.addInitScript(() => {
        Object.defineProperty(navigator, 'clipboard', {
          value: { writeText: () => Promise.resolve() },
          writable: true,
          configurable: true,
        });
      });

      // Test copyable: Default story has copyable inline snippets
      await inlineStory.goto(page, 'Default');
      const copyableSnippet = page.getByTestId('inline-code-copyable');
      await copyableSnippet.click();
      await expect(page.getByText('Copied')).toBeVisible();

      // Test non-copyable: NonCopyable story has copyable={false}
      await inlineStory.goto(page, 'Non Copyable');
      const nonCopyableSnippet = page.getByTestId('inline-code-non-copyable');
      await nonCopyableSnippet.click();

      // "Copied" tooltip should NOT appear
      await expect(page.getByText('Copied')).not.toBeVisible();
    });
  });
});
