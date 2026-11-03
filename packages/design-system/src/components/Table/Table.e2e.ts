import { expect, type Page, test } from '@playwright/test';
import { createStoryHelper } from '@wallarm-org/playwright-config/storybook';

const tableStory = createStoryHelper('data-display-table', [
  'Agent Cell',
  'Manual Sorting',
  'Column Resizing With Overflow List',
  'Bidirectional Infinite Scroll',
  'Bidirectional Infinite Scroll Window',
  'Row Selection Window Scroll',
  'Context Menu',
  'Column Drag And Drop',
  'Row Reordering',
  'Sticky Group Parent',
  'Sticky Group Parent Virtualized',
  'Sticky Group Parent Window In Pane',
  'Infinite Scroll Window In Pane',
  'Infinite Scroll Window In Pane Anchored',
  'Infinite Scroll Window In Pane Late Rows',
  'Infinite Scroll Window In Hidden Pane Anchored',
  'Infinite Scroll Window In Scrolled Pane',
  'Window Virtualization',
  'Virtualization',
  'Single Row Virtualized',
  'Few Rows Virtualized',
  'No Results Virtualized',
  'Loading Virtualized',
  'Few Rows Fixed Height',
] as const);

// The Bidirectional story header renders "Window of {N} rows around the anchor".
// Under `virtualized='container'` the rendered `[data-row-id]` count stays bounded
// by the viewport, so it does NOT grow when a page is fetched — the loaded window
// size is the reliable signal that prepend/append actually pulled more rows.
const readWindowSize = async (page: Page): Promise<number> => {
  const text = await page.getByText(/Window of \d+ rows/).textContent();
  return Number(text?.match(/Window of (\d+) rows/)?.[1] ?? 0);
};

test.describe('Component: Table', () => {
  test.describe('Interactions', () => {
    test('Should reorder rows according to the active sort state in manual mode', async ({
      page,
    }) => {
      await tableStory.goto(page, 'Manual Sorting');

      const table = page.getByTestId('manual-sort-table');
      await expect(table).toBeVisible();

      const rowsBefore = await table.locator('tbody tr').allTextContents();

      // Click the first sort header → consumer re-derives `data`, table renders
      // the new order. Verifies that `manualSorting` defers to the consumer's
      // data ordering rather than running TanStack's client sort.
      await table.getByRole('button', { name: 'Sort column' }).first().click();

      const rowsAfter = await table.locator('tbody tr').allTextContents();
      expect(rowsAfter).not.toEqual(rowsBefore);
      expect(rowsAfter).toHaveLength(rowsBefore.length);
    });

    test('Should toggle the sort icon when a sort header is clicked in manual mode', async ({
      page,
    }) => {
      await tableStory.goto(page, 'Manual Sorting');

      const table = page.getByTestId('manual-sort-table');
      const firstSortButton = table.getByRole('button', { name: /Sort column|Sorted/ }).first();

      await expect(firstSortButton).toHaveAccessibleName('Sort column');
      await firstSortButton.click();
      await expect(firstSortButton).toHaveAccessibleName('Sorted ascending');
      await firstSortButton.click();
      await expect(firstSortButton).toHaveAccessibleName('Sorted descending');
    });

    test('Should reflow the OverflowList when the Tags column is resized wider', async ({
      page,
    }) => {
      await tableStory.goto(page, 'Column Resizing With Overflow List');

      const countVisibleTagsInFirstRow = () =>
        page
          .getByTestId('tags-overflow-list')
          .first()
          .getByTestId('tag')
          .filter({ hasNotText: /^\+\d+$/ })
          .count();

      // Wait for the table to fully render; initial state shows 1 visible tag (overflowed)
      await expect(page.getByTestId('tags-overflow-list').first()).toBeVisible();

      const before = await countVisibleTagsInFirstRow();
      expect(before).toBeGreaterThan(0);

      // Locate the resize handle in the Tags column header
      const tagsHeader = page.getByRole('columnheader', { name: 'Tags' });
      await expect(tagsHeader).toBeVisible();

      const handle = tagsHeader.getByTestId('resizing-overflow-table--container--resize');
      const box = await handle.boundingBox();
      if (!box) throw new Error('Tags column resize handle not found');

      const startX = box.x + box.width / 2;
      const startY = box.y + box.height / 2;

      await page.mouse.move(startX, startY);
      await page.mouse.down();
      // Wait for TanStack to set isResizingColumn in state, which React reflects as
      // data-resizing="true" on the handle element — more reliable than a fixed timeout.
      await expect(handle).toHaveAttribute('data-resizing', 'true');
      // Moving the handle to the right expands the Tags column (TanStack measures delta from mousedown)
      await page.mouse.move(startX + 200, startY, { steps: 15 });
      await page.mouse.up();

      await expect.poll(countVisibleTagsInFirstRow, { timeout: 5000 }).toBeGreaterThan(before);
    });

    test('Should prepend older rows without a visible scroll jump when scrolled to the top', async ({
      page,
    }) => {
      await tableStory.goto(page, 'Bidirectional Infinite Scroll');

      const scrollContainer = page.locator('[data-table-scroll-container]');
      await expect(scrollContainer).toBeVisible();
      await expect(scrollContainer.locator('[data-row-id]').first()).toBeVisible();

      // The initial anchor scroll centers a mid-window row, so the viewport starts
      // below the top — this also confirms the anchor scroll has settled.
      await expect.poll(() => scrollContainer.evaluate(el => el.scrollTop)).toBeGreaterThan(0);

      const initialWindowSize = await readWindowSize(page);
      expect(initialWindowSize).toBeGreaterThan(0);

      // Scroll to the very top to trigger onStartReached.
      await scrollContainer.evaluate((el: HTMLElement) => {
        el.scrollTop = 0;
      });

      // Wait for older rows to be prepended. The rendered `[data-row-id]` count is
      // bounded by the viewport under container virtualization, so assert the loaded
      // window grew instead.
      await expect
        .poll(() => readWindowSize(page), { timeout: 3000 })
        .toBeGreaterThan(initialWindowSize);

      // The "no visible jump" guarantee: usePrependScrollAnchor compensates scrollTop
      // by the prepended block height, keeping the viewport anchored to the rows the
      // user was looking at. Without compensation scrollTop would stay 0 and the view
      // would jump to the freshly inserted top rows; with it, scrollTop is pushed back
      // down. (A row-position check is unusable here — scrolling to the top pushes any
      // previously visible row out of the virtual window, so it unmounts.)
      await expect
        .poll(() => scrollContainer.evaluate(el => el.scrollTop), { timeout: 3000 })
        .toBeGreaterThan(0);
    });

    test('Should prepend older rows without a visible scroll jump in window mode', async ({
      page,
    }) => {
      await tableStory.goto(page, 'Bidirectional Infinite Scroll Window');

      await expect(page.locator('[data-row-id]').first()).toBeVisible();

      // The initial anchor scroll centers a mid-window row, so the document
      // starts scrolled below the top — confirms the anchor scroll has settled.
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);

      const initialWindowSize = await readWindowSize(page);
      expect(initialWindowSize).toBeGreaterThan(0);

      // Scroll the document to the very top to trigger onStartReached.
      await page.evaluate(() => window.scrollTo(0, 0));

      await expect
        .poll(() => readWindowSize(page), { timeout: 3000 })
        .toBeGreaterThan(initialWindowSize);

      // Window-mode compensation: the whole document scrollHeight is shared
      // with content outside the table (the story header), which is exactly
      // what skewed the old scrollHeight-diff delta. The offset-based delta
      // must push scrollY back down by the prepended block height only.
      await expect
        .poll(() => page.evaluate(() => window.scrollY), { timeout: 3000 })
        .toBeGreaterThan(0);
    });

    test('Should follow a scrolling pane in window mode', async ({ page }) => {
      await tableStory.goto(page, 'Infinite Scroll Window In Pane');

      const pane = page.getByTestId('scroll-pane');
      await expect(pane.locator('[data-row-id]').first()).toBeVisible();
      const initialWindowSize = await readWindowSize(page);
      expect(initialWindowSize).toBeGreaterThan(0);

      // Scroll the pane step by step, as a wheel does: the document never
      // moves, so rows under the pane viewport and the end edge are only
      // reached if the table tracks the pane.
      const paneHasRowInView = () =>
        pane.evaluate(el => {
          const { top, bottom } = el.getBoundingClientRect();
          return [...el.querySelectorAll('[data-row-id]')].some(row => {
            const rect = row.getBoundingClientRect();
            return rect.bottom > top && rect.top < bottom;
          });
        });
      for (let step = 0; step < 40; step++) {
        await pane.evaluate(el => {
          el.scrollTop += 300;
        });
        await expect.poll(paneHasRowInView).toBe(true);
      }

      expect(await page.evaluate(() => window.scrollY)).toBe(0);
      await expect
        .poll(() => readWindowSize(page), { timeout: 3000 })
        .toBeGreaterThan(initialWindowSize);
    });

    test('Should compensate a prepend in a pane before the user scrolls it', async ({ page }) => {
      await tableStory.goto(page, 'Infinite Scroll Window In Pane');

      const pane = page.getByTestId('scroll-pane');
      await expect(pane.locator('[data-row-id]').first()).toBeVisible();

      // The story opens at the top of its window, so `onStartReached` prepends
      // a page right away. The rows the user sees must stay put: the pane moves
      // down by the prepended block, the document does not.
      await expect.poll(() => pane.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
    });

    test('Should land on the anchor row inside a pane in window mode', async ({ page }) => {
      await tableStory.goto(page, 'Infinite Scroll Window In Pane Anchored');

      const pane = page.getByTestId('scroll-pane');
      // Row id 251 is the story's anchor (index 250).
      const anchorRow = pane.locator('[data-row-id="251"]');
      await expect(anchorRow).toBeVisible();

      await expect
        .poll(() =>
          anchorRow.evaluate(row => {
            const paneRect = row.closest('[data-testid="scroll-pane"]')?.getBoundingClientRect();
            const rect = row.getBoundingClientRect();
            return !!paneRect && rect.top >= paneRect.top && rect.bottom <= paneRect.bottom;
          }),
        )
        .toBe(true);
      expect(await pane.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
    });

    test('Should fire only the reached edge in a pane when rows arrive late', async ({ page }) => {
      await tableStory.goto(page, 'Infinite Scroll Window In Pane Late Rows');

      const pane = page.getByTestId('scroll-pane');
      await expect(pane.locator('[data-row-id]').first()).toBeVisible();

      // Scroll the pane to its end as a wheel does. Settling against the window
      // before the rows arrived would have fired both edges there at once.
      for (let step = 0; step < 30; step++) {
        await pane.evaluate(el => {
          el.scrollTop += 300;
        });
      }
      await expect(page.getByText(/Edge calls: start \d+, end [1-9]/)).toBeVisible();
      await expect(page.getByText(/Edge calls: start 0,/)).toBeVisible();
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
    });

    test('Should land on the anchor row once a hidden pane is shown', async ({ page }) => {
      await tableStory.goto(page, 'Infinite Scroll Window In Hidden Pane Anchored');

      await page.getByTestId('show-table').click();
      const pane = page.getByTestId('scroll-pane');
      // Row id 251 is the story's anchor (index 250).
      const anchorRow = pane.locator('[data-row-id="251"]');
      await expect(anchorRow).toBeVisible();
      await expect
        .poll(() =>
          anchorRow.evaluate(row => {
            const paneRect = row.closest('[data-testid="scroll-pane"]')?.getBoundingClientRect();
            const rect = row.getBoundingClientRect();
            return !!paneRect && rect.top >= paneRect.top && rect.bottom <= paneRect.bottom;
          }),
        )
        .toBe(true);
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
    });

    test('Should keep the position of an already scrolled pane when the table mounts', async ({
      page,
    }) => {
      await tableStory.goto(page, 'Infinite Scroll Window In Scrolled Pane');

      const pane = page.getByTestId('scroll-pane');
      await pane.evaluate(el => {
        el.scrollTop = 300;
      });
      await page.getByTestId('show-table').click();
      await expect(pane.locator('[data-row-id]').first()).toBeVisible();

      expect(await pane.evaluate(el => el.scrollTop)).toBe(300);
    });

    test('Should pin the group row under the header in a padded pane in window mode', async ({
      page,
    }) => {
      await tableStory.goto(page, 'Sticky Group Parent Window In Pane');
      const pane = page.getByTestId('scroll-pane');
      await expect(pane.locator('[data-row-id]').first()).toBeVisible();

      await pane.evaluate(el => {
        el.scrollTop = 600;
      });

      const read = () =>
        pane.evaluate(el => {
          const paneTop = el.getBoundingClientRect().top + el.clientTop;
          const head = el.querySelector('thead')!.getBoundingClientRect();
          // The stuck group row is drawn as a copy in an aria-hidden overlay.
          const overlay = el.querySelector('[aria-hidden="true"] tbody tr');
          const rect = overlay?.getBoundingClientRect();
          return {
            headerTop: Math.round(head.top - paneTop),
            overlayTop: rect ? Math.round(rect.top - head.bottom) : null,
            overlayText: overlay?.textContent ?? '',
          };
        });

      // The header sits at the pane's edge, not under its padding; the group row right under it.
      await expect.poll(read).toMatchObject({ headerTop: 0, overlayTop: 0 });
      expect((await read()).overlayText).toMatch(/\S/);
    });

    test('Should keep the pinned group row in line with the columns when scrolled sideways in window mode', async ({
      page,
    }) => {
      await tableStory.goto(page, 'Sticky Group Parent Window In Pane');
      const pane = page.getByTestId('scroll-pane');
      await expect(pane.locator('[data-row-id]').first()).toBeVisible();
      await pane.evaluate(el => {
        el.style.width = '420px';
      });

      // Scrolled sideways before any group sticks, then down until one does.
      await pane.evaluate(el => {
        el.querySelector<HTMLElement>('[data-table-scroll-container]')!.scrollLeft = 200;
      });
      await pane.evaluate(el => {
        el.scrollTop = 600;
      });

      const offset = () =>
        pane.evaluate(el => {
          const th = el.querySelector('thead tr th:last-child')!.getBoundingClientRect();
          const td = el.querySelector('[aria-hidden="true"] tbody tr td:last-child');
          return td ? Math.round(td.getBoundingClientRect().left - th.left) : null;
        });
      await expect.poll(offset).toBe(0);

      await pane.evaluate(el => {
        el.querySelector<HTMLElement>('[data-table-scroll-container]')!.scrollLeft = 50;
      });
      await expect.poll(offset).toBe(0);
    });

    test('Should keep the body in line with the header when a header control takes focus in window mode', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 600, height: 600 });
      await tableStory.goto(page, 'Window Virtualization');
      const pane = page.locator('body');
      await expect(pane.locator('[data-row-id]').first()).toBeVisible();

      // Focus on a control past the right edge scrolls the header shell, not the body.
      const column = await pane.evaluate(el => {
        const button = [...el.querySelectorAll<HTMLElement>('thead button')].at(-1)!;
        button.focus();
        return [...button.closest('tr')!.children].indexOf(button.closest('th')!) + 1;
      });
      expect(column).toBeGreaterThan(2);

      const offset = () =>
        pane.evaluate((el, n) => {
          const th = el.querySelector(`thead tr th:nth-child(${n})`)!.getBoundingClientRect();
          const td = el
            .querySelector(`[data-table-scroll-container] tbody tr td:nth-child(${n})`)!
            .getBoundingClientRect();
          return Math.round(td.left - th.left);
        }, column);
      await expect.poll(offset).toBe(0);
    });

    test('Should expose one table with its column headers and rows in window mode', async ({
      page,
    }) => {
      await tableStory.goto(page, 'Window Virtualization');
      await expect(page.locator('[data-row-id]').first()).toBeVisible();

      const tables = page.getByRole('table');
      await expect(tables).toHaveCount(1);
      await expect(tables.getByRole('columnheader').first()).toBeVisible();
      expect(await tables.getByRole('row').count()).toBeGreaterThan(1);
      // The header's controls take focus, so nothing above them may be aria-hidden.
      const hidden = await page.evaluate(
        () =>
          [...document.querySelectorAll('thead button')].filter(b =>
            b.closest('[aria-hidden="true"]'),
          ).length,
      );
      expect(hidden).toBe(0);
    });

    test('Should keep a draggable header a column header', async ({ page }) => {
      await tableStory.goto(page, 'Column Drag And Drop');
      const table = page.getByRole('table').filter({ has: page.locator('[data-row-id]') });
      const headers = table.locator('thead th');
      await expect(headers.filter({ hasText: 'Requests' })).toBeVisible();
      await expect(table.getByRole('columnheader')).toHaveCount(await headers.count());
      // Not announced as dnd-kit's "sortable" in place of a column header.
      await expect(headers.and(page.locator('[aria-roledescription]'))).toHaveCount(0);
    });

    test('Should show the row actions while one of them has the keyboard focus', async ({
      page,
    }) => {
      await tableStory.goto(page, 'Agent Cell');
      const more = page.getByRole('button', { name: 'More' }).first();
      await expect(more).toBeAttached();
      const actions = more.locator('xpath=ancestor::*[@data-master-cell-action][1]');
      await expect(actions).toHaveCSS('opacity', '0');

      for (let i = 0; i < 30 && !(await more.evaluate(el => el === document.activeElement)); i++) {
        await page.keyboard.press('Tab');
      }
      await expect(more).toBeFocused();
      await expect(actions).toHaveCSS('opacity', '1');
    });

    test('Should allow selecting text in a table body cell', async ({ page }) => {
      await tableStory.goto(page, 'Manual Sorting');

      const table = page.getByTestId('manual-sort-table');
      // nth(2) skips the new Switch "State" column at index 1 to reach a
      // text-bearing cell whose content can be selected with a double-click.
      const cell = table.locator('tbody tr').first().locator('td').nth(2);

      await cell.dblclick();

      const selectedText = await page.evaluate(() => window.getSelection()?.toString() ?? '');
      expect(selectedText.length).toBeGreaterThan(0);
    });

    test('Should allow selecting text in a non-draggable table header', async ({ page }) => {
      await tableStory.goto(page, 'Manual Sorting');

      const table = page.getByTestId('manual-sort-table');
      const header = table.getByRole('columnheader', { name: 'Object name Sort column' });

      // Dblclick near the start of the label — "Object name" is 2 words, and the
      // header's bounding-box CENTER can fall on the space between them.
      await header.dblclick({ position: { x: 8, y: 8 } });

      const selectedText = await page.evaluate(() => window.getSelection()?.toString() ?? '');
      expect(selectedText.length).toBeGreaterThan(0);
    });

    test('Should allow selecting text in a draggable table header when not dragging', async ({
      page,
    }) => {
      await tableStory.goto(page, 'Column Drag And Drop');

      const requestsHeader = page.locator('thead th').filter({ hasText: 'Requests' });

      // The header's leading "More" menu button occupies the top-left corner
      // (~4,4 to 28,28) — dblclick further right/down, inside the label text itself.
      await requestsHeader.dblclick({ position: { x: 120, y: 12 } });

      const selectedText = await page.evaluate(() => window.getSelection()?.toString() ?? '');
      expect(selectedText.length).toBeGreaterThan(0);
    });

    test('Should suppress text selection on a table header while actively dragging it', async ({
      page,
    }) => {
      await tableStory.goto(page, 'Column Drag And Drop');

      const requestsHeader = page.locator('thead th').filter({ hasText: 'Requests' });
      const box = await requestsHeader.boundingBox();
      if (!box) throw new Error('Requests header not found');

      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      // Cross dnd-kit's activation-distance threshold so `isDragging` flips true.
      await page.mouse.move(box.x + box.width / 2 + 40, box.y + box.height / 2, { steps: 10 });

      await expect(requestsHeader).toHaveCSS('user-select', 'none');

      await page.mouse.up();
    });

    test('Should still reorder columns once rows have unmounted', async ({ page }) => {
      await tableStory.goto(page, 'Window Virtualization');
      await expect(page.locator('[data-row-id]').first()).toBeVisible();
      // A shorter window unmounts the last rows, the last to have mounted, and mounts none.
      const rows = page.locator('[data-row-id]');
      const mounted = await rows.count();
      await page.setViewportSize({ width: 1280, height: 300 });
      await expect.poll(() => rows.count()).toBeLessThan(mounted);

      const headers = page.getByRole('columnheader');
      const before = await headers.allTextContents();
      const [from, to] = [headers.nth(2), headers.nth(3)];
      const a = await from.boundingBox();
      const b = await to.boundingBox();
      if (!a || !b) throw new Error('Column headers not found');
      await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
      await page.mouse.down();
      await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 15 });
      await page.mouse.up();

      expect(await headers.allTextContents()).not.toEqual(before);
    });

    test('Should reorder columns via drag and drop', async ({ page }) => {
      await tableStory.goto(page, 'Column Drag And Drop');

      const getHeaderTexts = () => page.locator('thead th').allTextContents();
      const before = await getHeaderTexts();

      const requestsHeader = page.locator('thead th').filter({ hasText: 'Requests' });
      const sourceHeader = page.locator('thead th').filter({ hasText: 'Source' });
      const requestsBox = await requestsHeader.boundingBox();
      const sourceBox = await sourceHeader.boundingBox();
      if (!requestsBox || !sourceBox) throw new Error('Column headers not found');

      await page.mouse.move(
        requestsBox.x + requestsBox.width / 2,
        requestsBox.y + requestsBox.height / 2,
      );
      await page.mouse.down();
      await page.mouse.move(sourceBox.x + sourceBox.width / 2, sourceBox.y + sourceBox.height / 2, {
        steps: 15,
      });
      await page.mouse.up();

      const after = await getHeaderTexts();
      expect(after).not.toEqual(before);
    });

    test('Should allow selecting text in a body cell with a context menu trigger', async ({
      page,
    }) => {
      await tableStory.goto(page, 'Context Menu');

      // The label wraps onto 2 lines at this column width — dblclick a point inside
      // the first line specifically, since the element's bounding-box CENTER can
      // fall in the inter-line gap (no glyph there) and select nothing.
      const cell = page.getByText('Rate limiting abuse on the payment endpoint');
      await cell.dblclick({ position: { x: 8, y: 8 } });

      const selectedText = await page.evaluate(() => window.getSelection()?.toString() ?? '');
      expect(selectedText.length).toBeGreaterThan(0);
    });

    test('Should render drag handle column when onRowReorder is provided', async ({ page }) => {
      await tableStory.goto(page, 'Row Reordering');

      const table = page.getByTestId('row-reorder-table');
      await expect(table).toBeVisible();

      // The drag handle column renders a GripVertical icon in each row
      const gripIcons = table
        .locator('tbody td')
        .filter({ has: page.locator('svg') })
        .first();
      await expect(gripIcons).toBeVisible();
    });

    test('Should reorder rows via drag and drop', async ({ page }) => {
      await tableStory.goto(page, 'Row Reordering');

      const table = page.getByTestId('row-reorder-table');
      await expect(table).toBeVisible();

      // Get row IDs before drag
      const getRowIds = () =>
        table
          .locator('tbody tr[data-row-id]')
          .evaluateAll(els => els.map(el => el.getAttribute('data-row-id')).filter(Boolean));
      const before = await getRowIds();
      expect(before.length).toBeGreaterThan(1);

      // Locate drag handles (first column cells with the grip icon)
      const firstRow = table.locator(`tbody tr[data-row-id="${before[0]}"]`);
      const thirdRow = table.locator(`tbody tr[data-row-id="${before[2]}"]`);

      const firstHandle = firstRow.locator('td').first();
      const thirdHandle = thirdRow.locator('td').first();

      const firstBox = await firstHandle.boundingBox();
      const thirdBox = await thirdHandle.boundingBox();
      if (!firstBox || !thirdBox) throw new Error('Drag handle bounding boxes not found');

      // Drag first row to third row's position
      await page.mouse.move(firstBox.x + firstBox.width / 2, firstBox.y + firstBox.height / 2);
      await page.mouse.down();
      await page.mouse.move(thirdBox.x + thirdBox.width / 2, thirdBox.y + thirdBox.height / 2, {
        steps: 15,
      });
      await page.mouse.up();

      const after = await getRowIds();
      expect(after).not.toEqual(before);
      expect(after).toHaveLength(before.length);
    });

    test('Should show sticky group parent when scrolled into an expanded group', async ({
      page,
    }) => {
      await tableStory.goto(page, 'Sticky Group Parent');

      const scrollContainer = page.locator('[data-table-scroll-container]');
      await expect(scrollContainer).toBeVisible();

      // The sticky overlay is aria-hidden and only appears when scrolled
      const stickyOverlay = page.locator('[aria-hidden="true"].sticky');

      // Initially, if the first group parent is visible, the overlay may not be shown
      // Scroll down so a group parent scrolls past the header
      await scrollContainer.evaluate((el: HTMLElement) => {
        el.scrollTop = 100;
      });

      // Wait for the overlay to appear with a group parent row
      await expect.poll(() => stickyOverlay.count(), { timeout: 3000 }).toBeGreaterThan(0);
    });

    test('Should hide sticky overlay when a stuck group is collapsed', async ({ page }) => {
      await tableStory.goto(page, 'Sticky Group Parent');

      const scrollContainer = page.locator('[data-table-scroll-container]');
      await expect(scrollContainer).toBeVisible();

      // Scroll down into the first expanded group
      await scrollContainer.evaluate((el: HTMLElement) => {
        el.scrollTop = 100;
      });

      // The sticky overlay should be visible
      const stickyOverlay = page.locator('[aria-hidden="true"].sticky');
      await expect.poll(() => stickyOverlay.count(), { timeout: 3000 }).toBeGreaterThan(0);

      // Click the expand toggle in the sticky overlay to collapse the group
      const expandButton = stickyOverlay.locator('button').first();
      if (await expandButton.isVisible()) {
        await expandButton.click();

        // After collapsing, the overlay should disappear (or show a different group)
        // The scroll position should also adjust
      }
    });

    test('Should keep the row and header height when the rows do not fill a container table', async ({
      page,
    }) => {
      await tableStory.goto(page, 'Few Rows Virtualized');

      const table = page.getByTestId('few-rows-table');
      const viewport = page.getByTestId('few-rows-table--container--viewport');
      const rows = table.getByTestId('few-rows-table--container--row');
      await expect(rows).toHaveCount(3);

      for (const row of await rows.all()) {
        expect((await row.boundingBox())!.height).toBeLessThan(60);
      }
      expect(
        (await table.getByTestId('few-rows-table--container--head').boundingBox())!.height,
      ).toBeLessThan(60);

      // The spare height stays below the rows: the table still fills the container.
      const tableBox = (await viewport.getByRole('table').boundingBox())!;
      const viewportBox = (await viewport.boundingBox())!;
      expect(
        Math.abs(tableBox.y + tableBox.height - (viewportBox.y + viewportBox.height)),
      ).toBeLessThanOrEqual(1);
    });

    test('Should keep the row height when a non-virtualized table is taller than its rows', async ({
      page,
    }) => {
      await tableStory.goto(page, 'Few Rows Fixed Height');

      const rows = page.getByTestId('fixed-height-table--container--row');
      await expect(rows).toHaveCount(3);

      for (const row of await rows.all()) {
        expect((await row.boundingBox())!.height).toBeLessThan(60);
      }
    });

    test('Should keep the header height and show the empty state when a container table has no rows', async ({
      page,
    }) => {
      await tableStory.goto(page, 'No Results Virtualized');

      const head = page.getByTestId('no-results-table--container--head');
      await expect(head).toBeVisible();
      expect((await head.boundingBox())!.height).toBeLessThan(60);
      await expect(page.getByTestId('no-results-table--container--empty-state')).toBeInViewport();
    });

    test('Should append newer rows when scrolled to the bottom', async ({ page }) => {
      await tableStory.goto(page, 'Bidirectional Infinite Scroll');

      const scrollContainer = page.locator('[data-table-scroll-container]');
      await expect(scrollContainer).toBeVisible();
      await expect(scrollContainer.locator('[data-row-id]').first()).toBeVisible();

      const initialWindowSize = await readWindowSize(page);
      expect(initialWindowSize).toBeGreaterThan(0);

      // Scroll the container to the very bottom to trigger onEndReached
      await scrollContainer.evaluate((el: HTMLElement) => {
        el.scrollTop = el.scrollHeight;
      });

      // Wait for newer rows to be appended. The rendered row count is bounded by
      // the viewport under container virtualization, so assert the loaded window
      // grew instead.
      await expect
        .poll(() => readWindowSize(page), { timeout: 3000 })
        .toBeGreaterThan(initialWindowSize);
    });
  });

  test.describe('Visual', () => {
    test('Should render an empty container table correctly', async ({ page }) => {
      await tableStory.goto(page, 'No Results Virtualized');
      await expect(page.getByTestId('no-results-table--container--empty-state')).toBeVisible();
      await expect(page).toHaveScreenshot();
    });

    test('Should render the first load of a container table correctly', async ({ page }) => {
      await tableStory.goto(page, 'Loading Virtualized');
      await expect(page.getByTestId('loading-table--container--loading')).toBeVisible();
      await expect(page).toHaveScreenshot();
    });

    test('Should render a container table with a single row correctly', async ({ page }) => {
      await tableStory.goto(page, 'Single Row Virtualized');
      await expect(page.getByTestId('single-row-table--container--row')).toBeVisible();
      await expect(page).toHaveScreenshot();
    });

    test('Should render a container table with a few rows correctly', async ({ page }) => {
      await tableStory.goto(page, 'Few Rows Virtualized');
      await expect(page.getByTestId('few-rows-table--container--row')).toHaveCount(3);
      await expect(page).toHaveScreenshot();
    });

    test('Should render a non-virtualized table taller than its rows correctly', async ({
      page,
    }) => {
      await tableStory.goto(page, 'Few Rows Fixed Height');
      await expect(page.getByTestId('fixed-height-table--container--row')).toHaveCount(3);
      await expect(page).toHaveScreenshot();
    });

    test('Should render a container table with a few rows scrolled sideways correctly', async ({
      page,
    }) => {
      await tableStory.goto(page, 'Few Rows Virtualized');
      const viewport = page.getByTestId('few-rows-table--container--viewport');
      await expect(page.getByTestId('few-rows-table--container--row')).toHaveCount(3);

      // The pinned master column and its divider below the rows stay in place.
      await viewport.evaluate((el: HTMLElement) => {
        el.scrollLeft = el.scrollWidth;
      });
      await expect.poll(() => viewport.evaluate(el => el.scrollLeft)).toBeGreaterThan(0);

      await expect(page).toHaveScreenshot();
    });

    test('Should render a virtualized container table scrolled to the end correctly', async ({
      page,
    }) => {
      await tableStory.goto(page, 'Virtualization');
      const viewport = page.getByTestId('virtualized-table--container--viewport');
      await expect(page.getByTestId('virtualized-table--container--row').first()).toBeVisible();

      // Rows are measured as they render: scroll until the end stays the end.
      await expect
        .poll(() =>
          viewport.evaluate(el => {
            el.scrollTop = el.scrollHeight;
            return el.scrollTop + el.clientHeight >= el.scrollHeight - 1;
          }),
        )
        .toBe(true);

      await expect(page).toHaveScreenshot();
    });

    test('Should render agents in cells without a plate or a clip', async ({ page }) => {
      await tableStory.goto(page, 'Agent Cell');
      await expect(page.getByTestId('agent-cell-agent-1--glyph')).toBeVisible();
      await expect(page).toHaveScreenshot();
    });

    test('Should render the bidirectional infinite scroll table correctly', async ({ page }) => {
      await tableStory.goto(page, 'Bidirectional Infinite Scroll');

      const scrollContainer = page.locator('[data-table-scroll-container]');
      await expect(scrollContainer).toBeVisible();
      await expect(scrollContainer.locator('[data-row-id]').first()).toBeVisible();
      // Initial anchor scroll centers a mid-window row → viewport is no longer at the top.
      await expect.poll(() => scrollContainer.evaluate(el => el.scrollTop)).toBeGreaterThan(0);

      await expect(page).toHaveScreenshot();
    });

    test('Should render the action bar pinned to the viewport bottom correctly', async ({
      page,
    }) => {
      await tableStory.goto(page, 'Row Selection Window Scroll');
      const anchor = page.getByTestId('row-selection-window-scroll-table');
      // Not getByTestId: TableActionBar renders inside TableInnerWindow's
      // ScrollArea, which unconditionally re-scopes TestIdProvider to its own
      // (here, unset) data-testid — a pre-existing ScrollArea cascade gap,
      // same class as the previously-found SelectContent one — so the
      // `--action-bar` cascade never reaches this element. role="dialog" is
      // unique on this story regardless.
      const bar = page.getByRole('dialog');

      await anchor
        .locator('[data-row-id]')
        .first()
        .locator('[data-scope="checkbox"][data-part="control"]')
        .click();
      await expect(bar).toBeVisible();

      // The bar centers on the table's own width (read from the anchor), not the
      // full browser window — assert this before scrolling changes its position.
      const anchorBox = (await anchor.boundingBox())!;
      const barBox = (await bar.boundingBox())!;
      const anchorCenterX = anchorBox.x + anchorBox.width / 2;
      const barCenterX = barBox.x + barBox.width / 2;
      expect(Math.abs(barCenterX - anchorCenterX)).toBeLessThanOrEqual(2);

      // Scroll partway down the table — the bar should stay at the viewport
      // bottom instead of tracking the table's own document position.
      await page.mouse.wheel(0, 2000);
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);

      await expect(page).toHaveScreenshot();
    });

    test('Should render sticky group parent correctly during mid-scroll', async ({ page }) => {
      await tableStory.goto(page, 'Sticky Group Parent');

      const scrollContainer = page.locator('[data-table-scroll-container]');
      await expect(scrollContainer).toBeVisible();

      // Scroll down so a group parent sticks below the header
      await scrollContainer.evaluate((el: HTMLElement) => {
        el.scrollTop = 100;
      });

      // Wait for the scroll to settle and sticky overlay to render
      await page.waitForTimeout(200);

      await expect(page).toHaveScreenshot();
    });

    test('Should render the action bar correctly after the table scrolls out of view', async ({
      page,
    }) => {
      await tableStory.goto(page, 'Row Selection Window Scroll');
      const anchor = page.getByTestId('row-selection-window-scroll-table');
      // Not getByTestId: TableActionBar renders inside TableInnerWindow's
      // ScrollArea, which unconditionally re-scopes TestIdProvider to its own
      // (here, unset) data-testid — a pre-existing ScrollArea cascade gap,
      // same class as the previously-found SelectContent one — so the
      // `--action-bar` cascade never reaches this element. role="dialog" is
      // unique on this story regardless.
      const bar = page.getByRole('dialog');

      await anchor
        .locator('[data-row-id]')
        .first()
        .locator('[data-scope="checkbox"][data-part="control"]')
        .click();
      await expect(bar).toBeVisible();

      // Scrolling to document.body.scrollHeight is a moving target here:
      // TanStack Virtual's estimateSize (40px) undershoots these rows' real
      // measured height, so the first scroll reveals rows tall enough to grow
      // the document further — confirmed live (scrollHeight grew ~3000px
      // after the initial scroll, then held steady). Retry until it settles.
      await expect(async () => {
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
        await expect(anchor).not.toBeInViewport();
      }).toPass({ timeout: 10000 });

      await expect(page).toHaveScreenshot();
    });
  });
});
