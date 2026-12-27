import AxeBuilder from '@axe-core/playwright';
import { buildCommonComparison } from '../lib/common-benchmarks';
import { explainGap } from '../lib/score-gap';
import { profileEvidencePath, sitePath } from '../lib/site-paths';
import { getRepresentativeRows, mainScreenProduct } from '../lib/view-model';
import {
  benchmarkDimensions,
  commonIds,
  effortSelect,
  findModels,
  product,
  profileLabel,
  selectModels,
  sharedEfforts,
} from './product-data';
import {
  expect,
  expectNoPageOverflow,
  keepEffort,
  test,
  type Page,
} from './test';

const trigger = (page: Page) =>
  page.getByRole('button', { name: 'Explain gap' });
const dialog = (page: Page) => page.getByRole('dialog', { name: 'Score gap' });

test('explains a pair on the full board, with its evidence and removal checks', async ({
  page,
}) => {
  const rows = getRepresentativeRows(mainScreenProduct(product));
  // Exercise an actual reversal when one exists. Data refreshes can change
  // both the pair and the decisive benchmark.
  const pairs = rows
    .slice(1)
    .map((row, i) =>
      explainGap(
        product,
        rows,
        benchmarkDimensions,
        rows[i]!.profileId,
        row.profileId,
      ),
    );
  const result =
    pairs.find((pair) => pair.tests.some((t) => t.without.flips)) ?? pairs[0]!;
  const { left, right, tests } = result;
  const flips = tests.filter((t) => t.without.flips);
  const example = flips[0] ?? tests[0]!;

  await page.goto(sitePath(''));
  await page.getByRole('button', { name: 'Sort by Overall' }).click();
  const board = page.locator('[data-ranked-row]');
  const before = await board.allTextContents();
  const url = page.url();
  const panel = dialog(page);
  await expect(page.locator('dialog')).toHaveCount(0);
  const script = page.waitForRequest((req) => req.resourceType() === 'script');
  await trigger(page).press('Enter');
  await script;
  const a = panel.getByLabel('Profile A');
  const b = panel.getByLabel('Profile B');
  await expect(a).toHaveValue(rows[0]!.profileId);
  await b.selectOption(right.profileId);
  await a.selectOption(left.profileId);
  const entries = panel.locator('[data-gap-test]');
  expect(
    (
      await entries.evaluateAll((items) =>
        items.map((el) => el.getAttribute('data-gap-test')),
      )
    ).sort(),
  ).toEqual(product.activePreset.benchmarkIds.toSorted());
  const method = panel.locator('details').filter({
    has: page.getByText('How the gap adds up', { exact: true }),
  });
  const precision = panel.getByRole('checkbox', {
    name: 'Full precision in calculations',
  });
  await method.locator('summary').press('Enter');
  await expect(precision).not.toBeChecked();
  await expect(method.locator('strong')).toContainText('≈');
  await precision.press('Space');
  await expect(precision).toBeChecked();
  await expect(method).toContainText(
    `${left.overallScore} − ${right.overallScore} = ${left.overallScore! - right.overallScore!}`,
  );
  if (flips.length) {
    await panel.getByRole('button', { name: /Only flips/ }).click();
    await expect(entries).toHaveCount(flips.length);
    await expect(entries.getByText('Flip', { exact: true })).toHaveCount(
      flips.length,
    );
  }

  const entry = panel.locator(`[data-gap-test="${example.benchmarkId}"]`);
  await expect(entries.locator('code')).toHaveCount(0);
  await expect(
    entry.getByText('Without this test', { exact: true }),
  ).toHaveCount(0);
  await entry.locator('summary').press('Enter');
  await expect(entry).toContainText(
    String((example.leftScore - example.rightScore) * example.share),
  );
  if (example.without.gap !== null) {
    await expect(entry).toContainText(`A − B = ${example.without.gap}`);
    await expect(entry).toContainText(
      `A #${example.without.leftRank} (${example.without.leftScore})`,
    );
    await expect(entry).toContainText(
      `B #${example.without.rightRank} (${example.without.rightScore})`,
    );
  }
  for (const row of [left, right]) {
    const records = product.evidence.filter(
      (e) =>
        e.benchmarkId === example.benchmarkId &&
        row.evidenceResultIds.includes(e.id),
    );
    expect(records.length).toBeGreaterThan(0);
    for (const record of records) {
      await expect(entry).toContainText(record.id);
      await expect(entry).toContainText(String(record.normalizedScore));
      await expect(
        entry.locator(`a[href="${record.provenance.sourceUrl}"]`).first(),
      ).toBeVisible();
    }
    const path = sitePath(
      profileEvidencePath(product.versionId, row.profileId),
    );
    await expect(entry.locator(`a[href="${path}"]`).first()).toBeVisible();
    const response = await page.request.get(path);
    expect(response.ok()).toBe(true);
    expect(await response.json()).toMatchObject({
      versionId: product.versionId,
      profileId: row.profileId,
      evidence: expect.arrayContaining(records),
    });
  }
  await expectNoPageOverflow(page);
  expect(
    await panel.evaluate((el) => el.scrollWidth - el.clientWidth),
  ).toBeLessThanOrEqual(1);
  const axe = await new AxeBuilder({ page }).include('dialog').analyze();
  expect(
    axe.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious',
    ),
  ).toEqual([]);
  await panel.getByRole('button', { name: 'Swap profiles' }).click();
  await expect(a).toHaveValue(right.profileId);
  await expect(b).toHaveValue(left.profileId);
  await expect(entries).toHaveCount(tests.length);
  await expect(entries.locator('code')).toHaveCount(0);
  await expect(precision).toBeChecked();
  await method.locator('summary').press('Enter');
  await expect(method).toContainText(
    `${right.overallScore} − ${left.overallScore} = ${right.overallScore! - left.overallScore!}`,
  );
  await page.keyboard.press('Escape');
  await expect(trigger(page)).toBeFocused();
  await expect(page).toHaveURL(url);
  expect(await board.allTextContents()).toEqual(before);
});

test(
  'keeps the board usable if the on-demand script fails',
  { tag: '@desktop' },
  async ({ page }) => {
    await page.goto(sitePath(''));
    const rows = page.locator('[data-ranked-row]');
    const before = await rows.allTextContents();
    await page.route('**/*.js*', (route) =>
      route.request().resourceType() === 'script'
        ? route.abort()
        : route.continue(),
    );
    await trigger(page).click();
    await expect(dialog(page).getByRole('alert')).toContainText(
      'Could not load',
    );
    await page.keyboard.press('Escape');
    await expect(trigger(page)).toBeFocused();
    expect(await rows.allTextContents()).toEqual(before);
  },
);

test(
  'keeps the dialog inside a narrow phone viewport',
  { tag: '@mobile' },
  async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto(sitePath(''));
    await trigger(page).tap();
    const panel = dialog(page);
    await expect(panel.getByLabel('Profile A')).toBeVisible();
    await panel
      .getByRole('checkbox', { name: 'Full precision in calculations' })
      .tap();
    const benchmark = panel.locator('[data-gap-test]').first();
    await benchmark.locator('summary').tap();
    await expect(benchmark.locator('code').first()).toBeVisible();
    await expectNoPageOverflow(page);
    expect(
      await panel.evaluate((el) => el.scrollWidth - el.clientWidth),
    ).toBeLessThanOrEqual(1);
    const box = await panel.boundingBox();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(320);
    await panel.getByRole('button', { name: 'Close explanation' }).tap();
    await expect(panel).toHaveCount(0);
  },
);

test('compares pinned efforts separately and resets when the board changes', async ({
  page,
}) => {
  const [model] = findModels(1, ([p]) => !!sharedEfforts(p!));
  const [pinned, other] = sharedEfforts(model!)!;
  await selectModels(page, [{ ...model!, profileId: pinned }]);
  const panel = dialog(page);
  await trigger(page).click();
  await expect(panel).toContainText('Select at least two rows');
  await panel.getByRole('button', { name: 'Close explanation' }).click();
  await keepEffort(page, model!.name, new RegExp('^Keep '));
  await effortSelect(page, model!).selectOption(other);
  await trigger(page).click();
  const ids = [pinned, other];
  const selected = panel.locator('option:checked');
  await expect(selected).toHaveCount(2);
  expect((await selected.allTextContents()).sort()).toEqual(
    ids.map(profileLabel).sort(),
  );
  const comparison = buildCommonComparison(
    product,
    [model!.modelId],
    { [model!.modelId]: other },
    benchmarkDimensions,
    undefined,
    [pinned],
  );
  await expect(panel.locator('[data-gap-test]')).toHaveCount(
    comparison.benchmarkIds.length,
  );
  await panel.getByRole('button', { name: 'Close explanation' }).click();
  await page
    .getByRole('button', { name: /^Remove .* from comparison$/ })
    .click();
  await trigger(page).click();
  await expect(panel).toContainText('Select at least two rows');
  await expect(panel.locator('[data-gap-test]')).toHaveCount(0);
});

test(
  'does not invent a winner without shared tests',
  { tag: '@desktop' },
  async ({ page }) => {
    const picks = findModels(2, (pair) => commonIds(pair).length === 0);
    await selectModels(page, picks);
    await trigger(page).click();
    await expect(dialog(page)).toContainText('No common scores');
    await expect(dialog(page).locator('[data-gap-test]')).toHaveCount(0);
  },
);
