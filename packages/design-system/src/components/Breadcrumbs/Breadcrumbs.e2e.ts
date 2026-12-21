import { expect, test } from '@playwright/test';
import { createStoryHelper } from '@wallarm-org/playwright-config/storybook';

const breadcrumbsStory = createStoryHelper('navigation-breadcrumbs', [
  'Basic',
  'Single Item',
  'With Icons',
  'With Interactive Items',
  'Icons Only',
  'With Truncation',
  'Folded',
  'Long Breadcrumbs',
] as const);

test.describe('Component: Breadcrumbs', () => {
  test.describe('Visual', () => {
    test('Should render basic breadcrumbs correctly', async ({ page }) => {
      await breadcrumbsStory.goto(page, 'Basic');
      await expect(page).toHaveScreenshot();
    });

    test('Should render single item breadcrumbs correctly', async ({ page }) => {
      await breadcrumbsStory.goto(page, 'Single Item');
      await expect(page).toHaveScreenshot();
    });

    test('Should render breadcrumbs with icons correctly', async ({ page }) => {
      await breadcrumbsStory.goto(page, 'With Icons');
      await expect(page).toHaveScreenshot();
    });

    test('Should render breadcrumbs with interactive items correctly', async ({ page }) => {
      await breadcrumbsStory.goto(page, 'With Interactive Items');
      await expect(page).toHaveScreenshot();
    });

    test('Should render icon-only breadcrumbs correctly', async ({ page }) => {
      await breadcrumbsStory.goto(page, 'Icons Only');
      await expect(page).toHaveScreenshot();
    });

    test('Should render breadcrumbs with truncation correctly', async ({ page }) => {
      await breadcrumbsStory.goto(page, 'With Truncation');
      await expect(page).toHaveScreenshot();
    });

    test('Should fold the middle of a trail that does not fit', async ({ page }) => {
      await breadcrumbsStory.goto(page, 'Folded');
      await expect(page).toHaveScreenshot();
    });

    test('Should render long breadcrumbs correctly', async ({ page }) => {
      await breadcrumbsStory.goto(page, 'Long Breadcrumbs');
      await expect(page).toHaveScreenshot();
    });
  });

  test.describe('Interactions', () => {
    test('Should list the folded levels in a menu when the ellipsis is clicked', async ({
      page,
    }) => {
      await breadcrumbsStory.goto(page, 'Folded');
      const trail = page.getByTestId('breadcrumbs');
      await expect(trail.getByTestId('breadcrumbs--item')).toHaveText([
        'Home',
        'Web Development Tools',
        'Frontend Frameworks and Libraries',
      ]);

      await trail.getByRole('button', { name: 'Show more breadcrumbs' }).click();
      await expect(page.getByRole('menuitem')).toHaveText([
        'Products & Services',
        'Technology Category',
        'Software Development',
      ]);
      await expect(page.getByRole('menuitem', { name: 'Technology Category' })).toHaveAttribute(
        'href',
        '#category',
      );
    });

    test('Should fold and unfold the trail when the window is resized', async ({ page }) => {
      await breadcrumbsStory.goto(page, 'Long Breadcrumbs');
      const trail = page.getByTestId('breadcrumbs');
      const ellipsis = trail.getByTestId('breadcrumbs--ellipsis');

      await page.setViewportSize({ width: 600, height: 600 });
      await expect(ellipsis).toBeVisible();
      await expect(trail.getByTestId('breadcrumbs--item').first()).toHaveText('Home');
      await expect(trail.getByTestId('breadcrumbs--item').last()).toHaveText(
        'Frontend Frameworks and Libraries',
      );

      await page.setViewportSize({ width: 1600, height: 600 });
      await expect(ellipsis).toBeHidden();
      await expect(trail.getByTestId('breadcrumbs--item')).toHaveCount(6);
    });

    test('Should keep its height when folded in a page column', async ({ page }) => {
      await breadcrumbsStory.goto(page, 'Folded');
      const trail = page.getByTestId('breadcrumbs');
      // The trail as a page header: a 320px column over a main area that takes the rest.
      await trail.evaluate(nav => {
        const column = nav.parentElement as HTMLElement;
        column.style.cssText = 'display: flex; flex-direction: column; width: 320px; height: 400px';
        const main = document.createElement('div');
        main.setAttribute('data-testid', 'page-main');
        main.style.flex = '1';
        column.append(main);
      });

      await expect(trail.getByTestId('breadcrumbs--ellipsis')).toBeVisible();
      expect((await trail.boundingBox())?.height).toBeLessThan(32);
      expect((await page.getByTestId('page-main').boundingBox())?.height).toBeGreaterThan(360);
    });

    test('Should unfold beside a growing neighbour when the row has room', async ({ page }) => {
      await breadcrumbsStory.goto(page, 'Folded');
      const trail = page.getByTestId('breadcrumbs');
      // The trail and a search field that takes the rest of the row, in a row too narrow for it.
      await trail.evaluate(nav => {
        const row = nav.parentElement as HTMLElement;
        row.style.cssText = 'display: flex; width: 600px';
        const search = document.createElement('div');
        search.setAttribute('data-testid', 'row-search');
        search.style.cssText = 'flex: 1; min-width: 40px';
        row.append(search);
      });
      await expect(trail.getByTestId('breadcrumbs--ellipsis')).toBeVisible();

      // Room for the whole trail: it unfolds, and the search field gets what is left.
      await trail.evaluate(nav => {
        (nav.parentElement as HTMLElement).style.width = '1400px';
      });
      await expect(trail.getByTestId('breadcrumbs--ellipsis')).toBeHidden();
      await expect(trail.getByTestId('breadcrumbs--item')).toHaveCount(6);
      // The trail takes only its own width; the search field gets all the rest of the row (as wide
      // as the window lets it be, not the 1400px asked for).
      const rowWidth = await trail.evaluate(nav => (nav.parentElement as HTMLElement).clientWidth);
      const trailWidth = (await trail.boundingBox())?.width ?? 0;
      const searchWidth = (await page.getByTestId('row-search').boundingBox())?.width ?? 0;
      // `clientWidth` is whole pixels; the boxes are not.
      expect(Math.abs(trailWidth + searchWidth - rowWidth)).toBeLessThanOrEqual(1);
      expect(searchWidth).toBeGreaterThan(40);
    });

    test('Should fold when centred in a column narrower than the trail', async ({ page }) => {
      await breadcrumbsStory.goto(page, 'Folded');
      const trail = page.getByTestId('breadcrumbs');
      await trail.evaluate(nav => {
        const column = nav.parentElement as HTMLElement;
        column.style.cssText =
          'display: flex; flex-direction: column; align-items: center; width: 320px';
      });

      await expect(trail.getByTestId('breadcrumbs--ellipsis')).toBeVisible();
      expect((await trail.boundingBox())?.width).toBeLessThanOrEqual(320);
    });

    test('Should expand truncated breadcrumbs when ellipsis is clicked', async ({ page }) => {
      await breadcrumbsStory.goto(page, 'With Truncation');
      // Ellipsis button should be visible (BreadcrumbsEllipsis renders a button with "...")
      const ellipsis = page.getByRole('button', { name: 'Show more breadcrumbs' });
      await expect(ellipsis).toBeVisible();

      await ellipsis.click();

      // After clicking, the hidden levels should be revealed
      await expect(page.getByText('Level 2')).toBeVisible();
      await expect(page.getByText('Level 3')).toBeVisible();
      // Ellipsis should be gone
      await expect(ellipsis).toBeHidden();
    });

    test('Should navigate breadcrumb links correctly', async ({ page }) => {
      await breadcrumbsStory.goto(page, 'Basic');
      const homeLink = page.getByTestId('breadcrumbs').locator('a').filter({ hasText: 'Home' });
      await expect(homeLink).toHaveAttribute('href', '#home');

      const productsLink = page
        .getByTestId('breadcrumbs')
        .locator('a')
        .filter({ hasText: 'Products' });
      await expect(productsLink).toHaveAttribute('href', '#products');
    });
  });
});
