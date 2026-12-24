import { expect, test } from '@playwright/test';
import { createStoryHelper } from '@wallarm-org/playwright-config/storybook';

const filterFieldStory = createStoryHelper('inputs-filterinput-filterinput', [
  'Default',
  'With Keyboard Hint',
  'With Agent Values',
  'Error Empty',
  'With Preset Value',
  'With Multi Condition Preset',
  'Error With Value',
  'HTTP Status Code Suggestions',
  'Paired Field',
  'Paired Field Preset',
  'Paired Field Value Is Set',
] as const);

test.describe('Component: FilterInput', () => {
  test.describe('Visual', () => {
    test('Should render status code mask menu correctly', async ({ page }) => {
      await filterFieldStory.goto(page, 'HTTP Status Code Suggestions');
      const field = page.getByTestId('filter-input');

      await field.click();
      // Pick the Status code field from the field menu, then the "is" operator,
      // to surface the value menu with mask suggestions.
      await page.getByRole('menuitem', { name: /status code/i }).click();
      // Operators render as "<label> <symbol>", e.g. the `=` operator is "is =".
      await page.getByRole('menuitem', { name: /^is =$/ }).click();

      const menu = page.getByRole('menu').last();
      await expect(menu).toHaveScreenshot('status-code-mask-menu.png');
    });

    test('Should render agent glyphs in the value menu correctly', async ({ page }) => {
      await filterFieldStory.goto(page, 'With Agent Values');
      await page.getByTestId('filter-input').click();
      await page.getByRole('menuitem', { name: /found by/i }).click();
      await page.getByRole('menuitem', { name: /^is =$/ }).click();

      const menu = page.getByRole('menu').last();
      await expect(menu).toHaveScreenshot('agent-values-menu.png');
    });
  });

  test.describe('Interactions', () => {
    test('Should focus the input when the field is clicked', async ({ page }) => {
      await filterFieldStory.goto(page, 'With Preset Value');
      const field = page.getByTestId('filter-input');
      // The field wrapper delegates clicks to the inner
      // combobox input — that is what receives focus, not the wrapper itself.
      const input = field.locator('input');

      await field.click();
      await expect(input).toBeFocused();
    });

    test('Should display preset chips', async ({ page }) => {
      await filterFieldStory.goto(page, 'With Preset Value');
      const chips = page.getByTestId('filter-input--condition-chip');

      await expect(chips).toHaveCount(1);
    });

    test('Should display multiple preset chips', async ({ page }) => {
      await filterFieldStory.goto(page, 'With Multi Condition Preset');
      const chips = page.getByTestId('filter-input--condition-chip');

      const count = await chips.count();
      expect(count).toBeGreaterThan(1);
    });

    test('Should propagate error state to the input with value', async ({ page }) => {
      await filterFieldStory.goto(page, 'Error With Value');

      // aria-invalid lives on the inner combobox input, not the wrapper.
      const input = page.getByTestId('filter-input').locator('input');
      await expect(input).toHaveAttribute('aria-invalid', 'true');

      const chip = page.getByTestId('filter-input--condition-chip').first();
      await expect(chip).toBeVisible();
    });

    // AS-1160 — two-step paired chip.
    test('Should reveal the second value after the first when building a paired field', async ({
      page,
    }) => {
      await filterFieldStory.goto(page, 'Paired Field');
      const field = page.getByTestId('filter-input');
      await field.click();

      await page.getByRole('menuitem', { name: /^Context Param$/ }).click();
      await page.getByRole('menuitem', { name: /^is =$/ }).click();
      await page.getByRole('menuitem', { name: /^header$/ }).click();

      // The building chip now shows the paired attribute and the ; separator.
      const buildingChip = page
        .getByTestId('filter-input--condition-chip')
        .and(page.locator('[data-building]'));
      await expect(
        buildingChip.getByTestId('filter-input--condition-chip--separator'),
      ).toBeVisible();
      await expect(buildingChip).toContainText('Value');
    });

    test('Should render a preset paired condition as one chip', async ({ page }) => {
      await filterFieldStory.goto(page, 'Paired Field Preset');
      const chip = page.getByTestId('filter-input--condition-chip').first();
      await expect(chip.getByTestId('filter-input--condition-chip--separator')).toBeVisible();
      await expect(chip.getByTestId('filter-input--condition-chip--attribute')).toHaveCount(2);
      await expect(chip.getByTestId('filter-input--condition-chip--value')).toHaveCount(2);
    });
  });

  test.describe('Accessibility', () => {
    test('Should focus the input via Tab key', async ({ page }) => {
      await filterFieldStory.goto(page, 'Default');
      const input = page.getByTestId('filter-input').locator('input');

      await page.keyboard.press('Tab');
      await expect(input).toBeFocused();
    });

    test('Should have aria-invalid when error is true', async ({ page }) => {
      await filterFieldStory.goto(page, 'Error Empty');
      const input = page.getByTestId('filter-input').locator('input');

      await expect(input).toHaveAttribute('aria-invalid', 'true');
    });

    test('Should expose the combobox role on the input', async ({ page }) => {
      await filterFieldStory.goto(page, 'Default');
      const input = page.getByTestId('filter-input').locator('input');

      await expect(input).toHaveAttribute('role', 'combobox');
    });

    test('Should have keyboard hint with proper aria labels', async ({ page }) => {
      await filterFieldStory.goto(page, 'With Keyboard Hint');

      const kbdElement = page.locator('kbd').first();
      await expect(kbdElement).toBeVisible();
    });
  });
});

// AS-1022 — wrapper-click and blur-outside paths must commit an in-progress
// multi-select building chip. The bug is a synchronous-event race subtle enough
// to need a CI guard.
test.describe('Component: FilterInput — AS-1022 wrapper-click commit', () => {
  test.describe('Interactions', () => {
    // Build an in-progress multi-select chip: Status code "in" with two values
    // checked. Returns once the building chip preview shows both labels so the
    // calling test can act on a known state.
    async function setupMultiSelectBuilding(
      page: Parameters<Parameters<typeof test>[1]>[0]['page'],
    ) {
      await filterFieldStory.goto(page, 'HTTP Status Code Suggestions');
      const input = page.locator('input[type="text"]');
      await input.click();
      await page.getByRole('menuitem', { name: /^status code$/i }).click();
      await page.getByRole('menuitem', { name: /^in IN$/i }).click();
      await page.getByRole('menuitem', { name: /^1XX$/ }).click();
      await page.getByRole('menuitem', { name: /^3XX$/ }).click();

      const buildingChip = page
        .getByTestId('filter-input--condition-chip')
        .and(page.locator('[data-building]'));
      await expect(buildingChip).toContainText('1XX, 3XX');
    }

    test('Should preserve checked multi-select values when wrapper is clicked', async ({
      page,
    }) => {
      // The bug: Ark UI's dismissable closes the value menu on the same
      // pointerdown, racing the onClick handler. The previous open-gated
      // blurCommitRef would already be null by the time handleAreaClick read
      // it, and the chip would commit empty.
      await setupMultiSelectBuilding(page);

      // Click the inner div's top padding band — well to the left of the
      // ACTIONS_PADDING (64px) action-button zone, above the chip row. This
      // is unambiguously empty inner-content area; the wrapper/inner onClick
      // delegators both route to handleAreaClick from here.
      const wrapper = page.getByTestId('filter-input');
      const box = await wrapper.boundingBox();
      expect(box).toBeTruthy();
      await page.mouse.click(box!.x + box!.width / 2, box!.y + 4);

      const conditionChip = page.getByTestId('filter-input--condition-chip').first();
      await expect(conditionChip).not.toHaveAttribute('data-building', '');
      await expect(conditionChip).toContainText('1XX, 3XX');
    });

    test('Should commit checked multi-select values when focus leaves the field', async ({
      page,
    }) => {
      // Sibling smoke for the wrapper-click path: blurring out of the field
      // entirely (focus moves to <body>) used to drop the checked values
      // because blurCommitRef was already null from the same outside-click
      // sequence. With the ref armed while the value menu is mounted, blur
      // commits the chip just like the wrapper click does.
      await setupMultiSelectBuilding(page);

      // Click far outside the FilterInput — viewport corner is reliably
      // outside the field's bounding box for all reasonable viewports.
      await page.mouse.click(2, 2);

      const conditionChip = page.getByTestId('filter-input--condition-chip').first();
      await expect(conditionChip).not.toHaveAttribute('data-building', '');
      await expect(conditionChip).toContainText('1XX, 3XX');
    });
  });
});

// AS-1179 — context-parameter (paired) chip bugs. A red chip and an error
// banner always travel together, so the banner (role="alert") plus the field's
// aria-invalid are the stable proxies for "the chip turned red".
test.describe('Component: FilterInput — AS-1179 paired chip', () => {
  test.describe('Interactions', () => {
    type E2EPage = Parameters<Parameters<typeof test>[1]>[0]['page'];

    const getField = (page: E2EPage) => page.getByTestId('filter-input');
    const getChip = (page: E2EPage) => page.getByTestId('filter-input--condition-chip').first();

    // Build the base triplet "Context Param is <key>", leaving the paired Value
    // operator menu open (the paired Value part always follows the key).
    async function buildBase(page: E2EPage, key: string) {
      await filterFieldStory.goto(page, 'Paired Field');
      await getField(page).click();
      await page.getByRole('menuitem', { name: /^Context Param$/ }).click();
      await page.getByRole('menuitem', { name: /^is =$/ }).click();
      await page.getByRole('menuitem', { name: new RegExp(`^${key}$`) }).click();
      // zag fires onSelect in a microtask and stashAndAdvance isn't flushed
      // synchronously, so the paired half ("<key> ; Value") renders after the
      // click resolves. Wait for the paired label so callers never measure or
      // hit the narrower pre-transition chip.
      await expect(
        getChip(page).getByTestId('filter-input--condition-chip--attribute').nth(1),
      ).toBeVisible();
    }

    // Build a complete chip "Context Param is <key> ; Value is <value>".
    async function buildFullPair(page: E2EPage, key: string, value: string) {
      await buildBase(page, key);
      await page.getByRole('menuitem', { name: /^is =$/ }).click();
      await page.getByRole('combobox', { name: 'Filter value' }).fill(value);
      await page.keyboard.press('Enter');
      await expect(getChip(page)).not.toHaveAttribute('data-building', '');
    }

    // The fix: blurring out while the paired value is still empty must NOT
    // silently drop the in-progress chip. It commits the already-valid base
    // and flags the missing value, so the chip lands red with a "Value is
    // required" banner — instead of an invisible, uncommitted draft. (The
    // red chip and the banner always travel together; the banner is the
    // stable proxy — aria-invalid on the root tracks the external `error`
    // prop, not internally-detected validation errors.)
    test('Should commit an errored chip when focus leaves with the paired value empty', async ({
      page,
    }) => {
      await buildBase(page, 'header');
      await page.getByRole('menuitem', { name: /^is =$/ }).click();

      await page.mouse.click(2, 2);

      const chip = getChip(page);
      await expect(chip).toBeVisible();
      await expect(chip).not.toHaveAttribute('data-building', '');
      await expect(chip).toContainText('header');
      await expect(page.getByRole('alert')).toContainText('Value is required');
    });

    // The errored chip stays editable: clicking the fixed "Value" label reopens
    // the value input, and entering a value clears the error (AS-1179 #1/#2).
    // Fixed by AS-1193: the prod-only, load-dependent flake here was the pair
    // operator being dropped when the incomplete chip committed on blur (Ark's
    // async menu-select had not flushed into `selectedOperator` before the blur
    // commit read it), so the resumed chip had no pair operator and the "Value"
    // label mis-routed to the operator step instead of reopening the value input.
    // Committing the operator selection synchronously closes that window.
    test('Should resume an incomplete paired chip and clear the error when a value is entered', async ({
      page,
    }) => {
      await buildBase(page, 'header');
      await page.getByRole('menuitem', { name: /^is =$/ }).click();
      await page.mouse.click(2, 2);

      const chip = getChip(page);
      await expect(page.getByRole('alert')).toContainText('Value is required');

      // The paired "Value" label (second attribute segment) is clickable while
      // the pair is incomplete — it resumes editing at the missing value.
      await chip.getByTestId('filter-input--condition-chip--attribute').nth(1).click();
      await page.getByRole('combobox', { name: 'Filter value' }).fill('Mozilla');
      await page.keyboard.press('Enter');
      await page.mouse.click(2, 2);

      await expect(page.getByRole('alert')).toHaveCount(0);
      await expect(chip).toContainText('Mozilla');
    });

    // AS-1192 — an incomplete paired chip whose pair operator was never chosen:
    // clicking the fixed "Value" label opens the pair OPERATOR menu (the operator
    // segment is zero-width while unset, so the label is its affordance).
    test('Should open the pair operator menu from the label when the operator is unset', async ({
      page,
    }) => {
      // Leave the pair operator menu open (operator not yet chosen), then commit
      // the incomplete chip. Commit via an in-field area click (force-commit),
      // NOT an outside click: while the pair-operator menu is open, focus churns
      // between the input and the Ark menu, so an outside-blur commit is
      // non-deterministic (the chip can stay `data-building`). The area click
      // routes through commitBuildingForce, which reads the building refs and
      // commits synchronously regardless of where focus sits (AS-1193).
      await buildBase(page, 'header');
      const buildingChip = getChip(page);
      const box = (await buildingChip.boundingBox())!;
      // Empty field area just to the right of the chip, on the same row (the
      // operator dropdown opens below, so this point is outside the menu).
      await page.mouse.click(box.x + box.width + 20, box.y + box.height / 2);

      const chip = getChip(page);
      await expect(chip).not.toHaveAttribute('data-building', '');
      await expect(page.getByRole('alert')).toContainText('Value is required');

      // Click the paired "Value" label: with no pair operator it must open the
      // operator menu (operator choices render as menuitems; the value flow has
      // no menuitems since the paired field is freeform). The "is =" and
      // "is not !=" paired operators confirm it is the operator menu, not the value step.
      await chip.getByTestId('filter-input--condition-chip--attribute').nth(1).click();
      await expect(page.getByRole('menuitem', { name: /^is =$/ })).toBeVisible();
      await expect(page.getByRole('menuitem', { name: /^is not !=$/ })).toBeVisible();
    });

    // AS-1192 — every segment of an incomplete paired chip is individually
    // editable via a targeted click, exactly like a single chip (previously
    // `tryResumeBuilding` hijacked every click to the first missing step).
    // Re-enabled by AS-1193: the flake here was the pair operator being dropped
    // on the incomplete-chip commit (Ark's async menu-select racing the blur),
    // which mis-routed the segment click. The synchronous operator commit fixes it.
    test('Should edit the clicked segment (not resume) on an incomplete paired chip', async ({
      page,
    }) => {
      // Base complete + pair operator "is =" chosen, pair value left empty → blur.
      await buildBase(page, 'header');
      await page.getByRole('menuitem', { name: /^is =$/ }).click();
      await page.mouse.click(2, 2);

      const chip = getChip(page);
      await expect(chip).not.toHaveAttribute('data-building', '');

      // Click the PAIR operator segment → the pair operator menu ("like ~" is a
      // paired-only operator the "=" base field lacks, proving it is the pair
      // operator menu and not a resume into the value step).
      await chip.getByTestId('filter-input--condition-chip--operator').nth(1).click();
      await expect(page.getByRole('menuitem', { name: /^like ~$/ })).toBeVisible();

      // Click the BASE value segment → the key-options menu (targeted), not a resume.
      await page.mouse.click(2, 2);
      await chip.getByTestId('filter-input--condition-chip--value').nth(0).click();
      await expect(page.getByRole('menuitem', { name: /^cookie$/ })).toBeVisible();
    });

    // AS-1192 — the empty paired VALUE reserves a small clickable width even when
    // idle, so the trailing × can't sit where the user clicks to fill it (which
    // deleted the chip). Clicking it resumes building to type the value.
    // Re-enabled by AS-1193: the flake was the pair operator dropped on the
    // incomplete-chip commit (Ark's async menu-select racing the blur), which left
    // the chip in a state where the value click could not resume. The synchronous
    // operator commit fixes it.
    test('Should not delete the chip when clicking the empty paired value to fill it', async ({
      page,
    }) => {
      await buildBase(page, 'header');
      await page.getByRole('menuitem', { name: /^is =$/ }).click(); // pair operator
      await page.mouse.click(2, 2);

      const chip = getChip(page);
      await expect(chip).not.toHaveAttribute('data-building', '');

      // The idle empty value segment must be a real target: non-zero width AND
      // height (an empty segment otherwise collapses to a 0×0 box and clicks fall
      // through to the chip / × button).
      await chip.hover();
      const pairValue = chip.getByTestId('filter-input--condition-chip--value').nth(1);
      const box = (await pairValue.boundingBox())!;
      expect(box).toBeTruthy();
      expect(box.width).toBeGreaterThanOrEqual(3);
      expect(box.height).toBeGreaterThanOrEqual(12);

      // Click its centre (empty segments fail Playwright's visibility gate, so
      // click by coordinate as a user would). It must resume the chip for value
      // entry, not hit the × button behind it → the chip survives with its input.
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      await expect(page.getByTestId('filter-input--condition-chip')).toHaveCount(1);
      await expect(page.getByTestId('filter-input').locator('input')).toHaveCount(1);
    });

    // AS-1179 #4 — changing the parameter key of a complete paired chip keeps
    // the chip and its second value (regression: the chip used to vanish).
    test('Should keep the chip and its value when the parameter key is changed', async ({
      page,
    }) => {
      await buildFullPair(page, 'header', 'authorization');
      const chip = getChip(page);
      await expect(chip).toContainText('header');
      await expect(chip).toContainText('authorization');

      // First value slot = the parameter key. Re-pick a different key.
      await chip.getByTestId('filter-input--condition-chip--value').first().click();
      await page.getByRole('menuitem', { name: /^cookie$/ }).click();

      await expect(page.getByTestId('filter-input--condition-chip')).toHaveCount(1);
      await expect(chip).toContainText('cookie');
      await expect(chip).toContainText('authorization');
    });

    // AS-1179 #5 — switching a paired "Value is not set" back to "is" makes the
    // now-required value missing, surfacing the standard required-value banner.
    test('Should surface the required-value error when "is not set" is switched to "is"', async ({
      page,
    }) => {
      await filterFieldStory.goto(page, 'Paired Field Value Is Set');
      const chip = getChip(page);
      // Preset chip ("Value is not set") is valid — no banner yet.
      await expect(page.getByRole('alert')).toHaveCount(0);

      // Second operator segment = the paired Value operator.
      await chip.getByTestId('filter-input--condition-chip--operator').nth(1).click();
      await page.getByRole('menuitem', { name: /^is =$/ }).click();
      await page.mouse.click(2, 2);

      await expect(page.getByRole('alert')).toContainText('Value is required');
    });

    // AS-1179 #3 / AS-1064 — a long paired value can't grow the chip past its 500px cap.
    test('Should cap the paired chip width when the value is very long', async ({ page }) => {
      await buildFullPair(page, 'header', `Mozilla-5.0-${'x'.repeat(200)}`);
      await page.mouse.click(2, 2);

      const box = await getChip(page).boundingBox();
      expect(box).toBeTruthy();
      // 500px cap + border/padding tolerance.
      expect(box!.width).toBeLessThanOrEqual(510);
    });
  });
});

// AS-1192 — a standalone (non-paired) incomplete chip is [attr][op] with no value
// segment, so the trailing × sits where the value goes and clicking to fill it
// deleted the chip. Mirrors the paired no-delete guard; interaction-only (chip
// survival), so it dodges the AS-1193 value-commit race.
test.describe('Component: FilterInput — AS-1192 standalone chip', () => {
  test.describe('Interactions', () => {
    type E2EPage = Parameters<Parameters<typeof test>[1]>[0]['page'];
    const getField = (page: E2EPage) => page.getByTestId('filter-input');
    const getChip = (page: E2EPage) => page.getByTestId('filter-input--condition-chip').first();

    test('Should not delete the chip when clicking the empty value to fill it', async ({
      page,
    }) => {
      await filterFieldStory.goto(page, 'Default');
      await getField(page).click();
      // Application ID is a simple non-paired field that requires a value step,
      // so an incomplete [attr][op] chip surfaces the empty-value placeholder.
      await page.getByRole('menuitem', { name: /^Application ID$/ }).click();
      await page.getByRole('menuitem', { name: /^is =$/ }).click();

      // Force-commit the incomplete chip: click the empty input area past the
      // building chip (leaves the value empty) instead of blurring, which would
      // keep it a draft. +24px clears the chip's margin and × button without
      // reaching the next chip.
      const chip = getChip(page);
      const cbox = (await chip.boundingBox())!;
      await page.mouse.click(cbox.x + cbox.width + 24, cbox.y + cbox.height / 2);
      await expect(chip).not.toHaveAttribute('data-building', '');
      await expect(page.getByRole('alert')).toBeVisible();

      // The empty value renders a clickable placeholder; clicking it must resume
      // value entry, not hit the × behind it → the chip survives and the value
      // input opens.
      await chip.hover();
      const value = chip.getByTestId('filter-input--condition-chip--value');
      const vbox = (await value.boundingBox())!;
      expect(vbox.width).toBeGreaterThanOrEqual(3);
      expect(vbox.height).toBeGreaterThanOrEqual(12);
      await page.mouse.click(vbox.x + vbox.width / 2, vbox.y + vbox.height / 2);
      await expect(page.getByTestId('filter-input--condition-chip')).toHaveCount(1);
      await expect(page.getByRole('combobox', { name: 'Filter value' })).toBeVisible();
    });
  });
});

// WDS-156: a chip's × button overflows past its right edge, over the
// InsertionGap that precedes the next connector. The gap must not steal the
// hover/click — the × of a chip that has a sibling to its right stays revealed
// and removable, not only the last chip.
test.describe('Component: FilterInput — WDS-156 remove button beside a sibling', () => {
  test.describe('Interactions', () => {
    test('reveals and removes the left chip via its × when a sibling follows', async ({ page }) => {
      await filterFieldStory.goto(page, 'With Multi Condition Preset');
      const chips = page.getByTestId('filter-input--condition-chip');
      await expect(chips).toHaveCount(2);

      const leftChip = chips.first();
      const remove = leftChip.getByTestId('filter-input--condition-chip--remove-button');

      // Hovering the left chip reveals its × even though a gap + connector sit
      // to its right; the button is really hoverable (opacity 1, clickable).
      await leftChip.hover();
      await expect(remove).toHaveCSS('opacity', '1');
      await remove.hover();
      await expect(remove).toHaveCSS('opacity', '1');
      await expect(remove).toHaveCSS('position', 'absolute');

      // Clicking it removes the left chip, leaving the right one.
      await remove.click();
      await expect(chips).toHaveCount(1);
    });
  });

  test.describe('Visual', () => {
    test('renders the left chip × on hover above the connector gap', async ({ page }) => {
      await filterFieldStory.goto(page, 'With Multi Condition Preset');
      const field = page.getByTestId('filter-input');
      const leftChip = page.getByTestId('filter-input--condition-chip').first();

      // Hover the chip body (not the × directly): the × is hidden until the chip
      // is hovered, so a direct hover would fail the actionability check. This
      // reveals the × above the connector gap for the snapshot.
      await leftChip.hover();
      await expect(leftChip.getByTestId('filter-input--condition-chip--remove-button')).toHaveCSS(
        'opacity',
        '1',
      );
      await expect(field).toHaveScreenshot('multi-chip-left-remove-hover.png');
    });
  });
});
