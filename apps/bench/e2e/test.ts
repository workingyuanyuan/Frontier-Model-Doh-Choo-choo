import { expect, test as base, type Page } from '@playwright/test';

/**
 * A plain `page.goto` of the dashboard resolves once its controls respond.
 *
 * The page arrives prerendered and becomes interactive only after its data
 * has been fetched, so a test that acts on `load` can reach a control that
 * does nothing yet. Passing `waitUntil` opts out, for the tests that look at
 * the page before that point.
 */
const dashboard = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/`;

export const test = base.extend({
  page: async ({ page }, use) => {
    const goto = page.goto.bind(page);
    page.goto = async (url, options) => {
      const response = await goto(url, options);
      if (!options?.waitUntil && new URL(page.url()).pathname === dashboard) {
        await page.locator('html[data-dashboard="interactive"]').waitFor();
      }
      return response;
    };
    await use(page);
  },
});

export { expect, type Page } from '@playwright/test';

/**
 * Pins the effort a model shows, to compare another one with it. On a phone
 * the button appears once the model is open, so open it first.
 */
export const keepEffort = async (
  page: Page,
  modelName: string,
  name: string | RegExp,
): Promise<void> => {
  const model = page
    .locator('.leaderboard-table')
    .getByRole('button', { name: modelName, exact: true })
    .first();
  const keep = page.getByRole('button', {
    name,
    exact: typeof name === 'string',
  });
  const phone = (page.viewportSize()?.width ?? 0) <= 768;
  if (phone) await model.click();
  await keep.click();
};

/**
 * Opens the advanced cost chart with every model shown and its Models menu
 * open. The chart starts from the models the leaderboard lists, so a test
 * about some other model widens it first.
 */
export const openAdvancedCostChartWithEveryModel = async (
  page: Page,
): Promise<void> => {
  await page.locator('.cost-mode-toggle').click();
  await page.locator('.cost-model-overflow-trigger').click();
  await page
    .locator('.cost-model-menu-actions button', { hasText: 'Select all' })
    .click();
};

/** The page itself never scrolls sideways; one pixel allows for rounding. */
export const expectNoPageOverflow = async (page: Page): Promise<void> => {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
};

/** The profile IDs the leaderboard shows, sorted. */
export const rankedProfileIds = (page: Page) =>
  page
    .locator('[data-ranked-row]')
    .evaluateAll((rows) =>
      rows.map((row) => row.getAttribute('data-profile-id')!).sort(),
    );
