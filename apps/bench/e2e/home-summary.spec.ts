import { presetForFamily } from '../lib/preset-family';
import { product } from './product-data';
import { expect, test } from './test';

const facts = (models: number, tests: number) =>
  new RegExp(`Models\\s*${models}\\s*Shared tests?\\s*${tests}$`);

test('summarises the table on screen and follows the preset', async ({
  page,
}) => {
  const preset = product.activePreset;
  await page.goto('/');
  const summary = page.getByTestId('leaderboard-summary');
  await expect(summary).toHaveText(
    facts(preset.leaderboard.length, preset.benchmarkIds.length),
  );
  // The leader is the model in the first row.
  const first = page
    .locator('tr[data-ranked-row] .model-button strong')
    .first();
  await expect(summary.locator('dd').first()).toHaveText(
    (await first.textContent())!.trim(),
  );

  const coverage = presetForFamily(product.presets, preset, 'coverage');
  test.skip(!coverage, 'the product has a single preset family');
  await page
    .getByRole('group', { name: 'How models are chosen' })
    .getByRole('button', { name: 'Coverage' })
    .click();
  await expect(summary).toHaveText(
    facts(coverage!.leaderboard.length, coverage!.benchmarkIds.length),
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
