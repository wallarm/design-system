import type { Expect, Page } from '@playwright/test';

interface ScenarioArgs {
  page: Page;
  expect: Expect;
  /** Opens the twin's lab story of that name. */
  goto(story: string): Promise<void>;
}

/**
 * The DS e2e scenarios only a real browser can run (layout, scrolling, hit testing), on the lab
 * stories: by twin, then by DS title. `lab:a11y` runs them.
 */
export const BROWSER_SCENARIOS: Record<
  string,
  Record<string, (args: ScenarioArgs) => Promise<void>>
> = {};
