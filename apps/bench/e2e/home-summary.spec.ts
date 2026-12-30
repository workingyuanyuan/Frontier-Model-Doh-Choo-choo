import { presetForFamily } from '../lib/preset-family';
import { product } from './product-data';
import { expect, test } from './test';

const rows = 'tr[data-ranked-row]';

const facts = (models: number, tests: number) =>
  new RegExp(`Models\\s*${models}\\s*Shared tests?\\s*${tests}$`);

test('summarises the table on screen and follows the preset', async ({
  page,
}) => {
  const preset = product.activePreset;
  await page.goto('/');
  const summary = page.getByTestId('leaderboard-summary');
  await expect(summary).toHaveText(
    facts(await page.locator(rows).count(), preset.benchmarkIds.length),
  );
  // The leader is the model in the first row.
  const first = page.locator(`${rows} .model-button strong`).first();
  await expect(summary.locator('dd').first()).toHaveText(
    (await first.textContent())!.trim(),
  );

  const coverage = presetForFamily(product.presets, preset, 'coverage');
  test.skip(!coverage, 'the product has a single preset family');
  await page
    .getByRole('group', { name: 'How models are chosen' })
    .getByRole('button', { name: 'Coverage' })
    .click();
  await expect(summary).toContainText(
    new RegExp(`Shared tests?\\s*${coverage!.benchmarkIds.length}$`),
  );
  await expect(summary).toHaveText(
    facts(await page.locator(rows).count(), coverage!.benchmarkIds.length),
  );
});

test('section links stay in reach and mark the section in view', async ({
  page,
}) => {
  await page.goto('/');
  const links = page.getByRole('navigation', { name: 'Sections' });
  const current = links.locator('[aria-current]');
  await expect(current).toHaveText('Leaderboard');

  // A preset change rebuilds the Dimensions section; its link still works.
  const switcher = page.getByRole('group', { name: 'How models are chosen' });
  const coverage = switcher.getByRole('button', { name: 'Coverage' });
  if (await coverage.count()) await coverage.click();

  await links.getByRole('link', { name: 'Dimensions' }).click();
  await expect(current).toHaveText('Dimensions');
  await expect(links).toBeInViewport();
  // The section starts below the links, not under them.
  const top = (await page.locator('#dimensions').boundingBox())!.y;
  const linksBox = (await links.boundingBox())!;
  expect(top).toBeGreaterThanOrEqual(linksBox.y + linksBox.height);

  await page.keyboard.press('End');
  await expect(current).toHaveText('Cost');
});

test('the marker follows a layout change that comes without a scroll', async ({
  page,
}) => {
  await page.goto('/');
  const current = page
    .getByRole('navigation', { name: 'Sections' })
    .locator('[aria-current]');
  await page.evaluate(() => {
    const top = document.getElementById('dimensions')!.getBoundingClientRect();
    window.scrollBy(0, top.top - window.innerHeight / 2 + 20);
  });
  await expect(current).toHaveText('Dimensions');
  await page.evaluate(() => {
    // Without scroll anchoring the table grows and the window stays put.
    document.documentElement.style.overflowAnchor = 'none';
    document.querySelector<HTMLElement>(
      '.leaderboard-table',
    )!.style.marginBottom = '2000px';
  });
  await expect(current).toHaveText('Leaderboard');
});

test('keyboard focus brings the header controls back into view @mobile', async ({
  page,
}) => {
  await page.goto('/');
  await page.evaluate(() => window.scrollTo(0, 1000));
  await page
    .getByRole('navigation', { name: 'Sections' })
    .getByRole('link', { name: 'Cost' })
    .focus();
  await page.keyboard.press('Tab');
  const theme = page.getByRole('button', { name: 'Light theme' });
  await expect(theme).toBeFocused();
  await expect(theme).toBeInViewport({ ratio: 1 });
});

test('a preset page keeps its plain header @mobile', async ({ page }) => {
  await page.goto(
    `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/presets/${product.activePreset.id}/`,
  );
  await expect(page.locator('.site-header')).toHaveCSS('position', 'static');
});
