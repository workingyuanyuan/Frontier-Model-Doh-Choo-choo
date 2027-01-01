import { waitForPaint } from './wait-for-paint';
import AxeBuilder from '@axe-core/playwright';
import {
  expect,
  expectNoPageOverflow,
  openAdvancedCostChartWithEveryModel,
  rankedProfileIds,
  test,
} from './test';
import {
  ADVANCED_COST_SOURCE_IDS,
  AVAILABLE_ADVANCED_COST_SOURCE_IDS,
  COST_SOURCE_WEIGHTS,
  buildAdvancedCostSeries,
  getProfilesForModel,
  withActivePreset,
  getPartialCoverageRows,
  isMainEligibleRow,
} from '../lib/view-model';
import { presetForFamily } from '../lib/preset-family';
import { product as currentProduct } from './product-data';

// The default cohort size follows the data (FRONTIER_POLICY), not a constant.
const defaultModelCount = currentProduct.activePreset.targetModelCount;

test(
  'switches and persists the icon-only color theme',
  { tag: '@desktop' },
  async ({ page }) => {
    await page.goto('/');

    const themeGroup = page.getByRole('group', { name: 'Theme' });
    const developerMode = page.getByRole('switch', { name: 'Developer mode' });
    const lightTheme = page.getByRole('button', { name: 'Light theme' });
    const darkTheme = page.getByRole('button', { name: 'Dark theme' });

    await expect(themeGroup).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Auto theme' }),
    ).toHaveAttribute('aria-pressed', 'true');
    await expect(themeGroup.getByRole('button')).toHaveCount(3);
    await expect(lightTheme).toHaveText('');
    await expect(darkTheme).toHaveText('');

    const themeBox = await themeGroup.boundingBox();
    const developerBox = await developerMode.boundingBox();
    expect(themeBox).not.toBeNull();
    expect(developerBox).not.toBeNull();
    expect(themeBox!.x).toBeLessThan(developerBox!.x);

    await darkTheme.focus();
    await darkTheme.press('Enter');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(darkTheme).toHaveAttribute('aria-pressed', 'true');
    expect(
      await page.evaluate(() => localStorage.getItem('fm-dcc-theme')),
    ).toBe('dark');

    // The device is light here, so only a restored dark theme proves the
    // choice was stored and read back.
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(darkTheme).toHaveAttribute('aria-pressed', 'true');

    await lightTheme.click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(lightTheme).toHaveAttribute('aria-pressed', 'true');

    // Going back to light must replace the stored dark choice.
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  },
);

test(
  'the default auto theme follows the device until a theme is chosen',
  { tag: '@desktop' },
  async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/');
    const html = page.locator('html');
    const autoTheme = page.getByRole('button', { name: 'Auto theme' });
    await expect(autoTheme).toHaveAttribute('aria-pressed', 'true');
    await expect(html).toHaveAttribute('data-theme', 'dark');
    await page.emulateMedia({ colorScheme: 'light' });
    await expect(html).toHaveAttribute('data-theme', 'light');

    await page.emulateMedia({ colorScheme: 'dark' });
    await page.reload();
    await expect(autoTheme).toHaveAttribute('aria-pressed', 'true');
    await expect(html).toHaveAttribute('data-theme', 'dark');

    // An explicit choice stops following the device.
    await page.getByRole('button', { name: 'Dark theme' }).click();
    await page.emulateMedia({ colorScheme: 'light' });
    await expect(html).toHaveAttribute('data-theme', 'dark');

    // Choosing auto again is stored too.
    await autoTheme.click();
    await page.reload();
    await expect(autoTheme).toHaveAttribute('aria-pressed', 'true');
    await expect(html).toHaveAttribute('data-theme', 'light');
  },
);

test('defaults to complete matrix models and exposes excluded cells explicitly', async ({
  page,
}) => {
  await page.goto('/');

  const rows = page.locator('[data-ranked-row]');
  const defaultCount = await rows.count();
  expect(defaultCount).toBeGreaterThan(0);
  const initialRadarLegend = await page.locator('.series-legend').innerText();

  const developerMode = page.getByRole('switch', {
    name: 'Developer mode',
  });
  await expect(developerMode).toHaveAttribute('aria-checked', 'false');
  await developerMode.click();
  await expect(developerMode).toHaveAttribute('aria-checked', 'true');
  expect(await rows.count()).toBe(defaultCount);
  await expect(page.locator('[data-developer-models]')).toBeVisible();
  expect(await page.locator('[data-developer-model]').count()).toBeGreaterThan(
    0,
  );
  const excludedCount = Number(
    await page.locator('#developer-models-title + span').innerText(),
  );
  if (excludedCount > 10) {
    await expect(page.locator('[data-developer-model]')).toHaveCount(10);
    await page
      .getByRole('button', { name: `Show all ${excludedCount}` })
      .click();
    await expect(page.locator('[data-developer-model]')).toHaveCount(
      excludedCount,
    );
    await page.getByRole('button', { name: 'Show fewer' }).click();
    await expect(page.locator('[data-developer-model]')).toHaveCount(10);
  }

  const developerModelButton = page
    .locator('[data-developer-model] button')
    .first();
  const partialCoverageRegion = page.getByRole('region', {
    name: 'Partial coverage scores',
  });
  if (getPartialCoverageRows(withActivePreset(currentProduct)).length > 0) {
    await expect(partialCoverageRegion).toBeVisible();
    await developerModelButton.focus();
    await page.keyboard.press('Shift+Tab');
    await expect(partialCoverageRegion).toBeFocused();
    const isHorizontallyScrollable = await partialCoverageRegion.evaluate(
      (element) => {
        element.scrollLeft = 0;
        return element.scrollWidth > element.clientWidth;
      },
    );
    if (isHorizontallyScrollable) {
      await page.keyboard.press('ArrowRight');
      await expect
        .poll(() =>
          partialCoverageRegion.evaluate((element) => element.scrollLeft),
        )
        .toBeGreaterThan(0);
    }
  } else {
    // An empty disclosure is left out rather than listed as empty.
    await expect(page.locator('[data-partial-coverage]')).toHaveCount(0);
  }
  await expect(developerModelButton).toHaveAttribute('aria-expanded', 'false');
  await developerModelButton.click();
  await expect(developerModelButton).toHaveAttribute('aria-expanded', 'true');
  await expect(
    page.locator('[data-developer-model] [data-model-detail]').first(),
  ).toBeVisible();

  // Radar chart is unchanged after clicking developer model
  await expect(page.locator('.radar-chart')).toBeVisible();
  expect(await page.locator('.series-legend').innerText()).toBe(
    initialRadarLegend,
  );

  const developerAxe = await new AxeBuilder({ page }).analyze();
  expect(
    developerAxe.violations.filter(({ impact }) =>
      ['critical', 'serious'].includes(impact ?? ''),
    ),
  ).toEqual([]);
});

test('supports in-row leaderboard expansion with multiple rows open simultaneously', async ({
  page,
}) => {
  await page.goto('/');

  const modelButtons = page.locator('[data-ranked-row] .model-button');
  const count = await modelButtons.count();
  expect(count).toBeGreaterThanOrEqual(1);

  // Initially, no expansion rows
  await expect(page.locator('.leaderboard-expansion-row')).toHaveCount(0);
  await expect(modelButtons.first()).toHaveAttribute('aria-expanded', 'false');

  // Click first model row to expand
  await modelButtons.first().click();
  await expect(modelButtons.first()).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.leaderboard-expansion-row')).toHaveCount(1);
  await expect(
    page.locator('.leaderboard-expansion-row').first(),
  ).toBeVisible();

  if (count >= 2) {
    // Click second model row to expand - first remains open
    await modelButtons.nth(1).click();
    await expect(modelButtons.nth(1)).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('.leaderboard-expansion-row')).toHaveCount(2);

    // Click first model row again to collapse it
    await modelButtons.first().click();
    await expect(modelButtons.first()).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    await expect(modelButtons.nth(1)).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('.leaderboard-expansion-row')).toHaveCount(1);
  }
});

test(
  'expanding a leaderboard row does not change radar chart series or cost chart highlight',
  { tag: '@desktop' },
  async ({ page }) => {
    await page.goto('/');

    // Initial state: radar chart has exactly 1 series (Overall rank 1 model)
    await expect(page.locator('.series-legend .legend-chip')).toHaveCount(1);
    const initialRadarLegend = await page.locator('.series-legend').innerText();

    // Cost chart has no selected point initially
    await expect(page.locator('.cost-point.is-selected')).toHaveCount(0);

    // Expand a leaderboard row
    const modelButtons = page.locator('[data-ranked-row] .model-button');
    const count = await modelButtons.count();
    expect(count).toBeGreaterThan(0);
    await modelButtons.first().click();
    await expect(modelButtons.first()).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('.leaderboard-expansion-row')).toHaveCount(1);

    // Radar chart series list is NOT affected by leaderboard expansion
    expect(await page.locator('.series-legend').innerText()).toBe(
      initialRadarLegend,
    );

    // Cost chart selection is NOT affected by leaderboard expansion
    await expect(page.locator('.cost-point.is-selected')).toHaveCount(0);

    // Cost chart owns its highlight: clicking a point toggles highlight
    const costPoint = page.locator('.cost-point').first();
    await costPoint.click();
    await expect(page.locator('.cost-point.is-selected')).toHaveCount(1);

    // Toggle off on re-click
    await costPoint.click();
    await expect(page.locator('.cost-point.is-selected')).toHaveCount(0);

    // The shared Models menu controls the default plot highlight.
    await page.locator('.cost-model-overflow-trigger').click();
    const modelItem = page.locator('.cost-model-menu-list li').first();
    await modelItem.getByRole('button').click();
    await expect(page.locator('.cost-point.is-selected')).toHaveCount(1);
    await expect(modelItem).toHaveClass(/is-selected/);

    // Re-clicking the model entry toggles it off.
    await modelItem.getByRole('button').click();
    await expect(page.locator('.cost-point.is-selected')).toHaveCount(0);
    await expect(modelItem).not.toHaveClass(/is-selected/);

    // Keyboard toggling: Enter / Space on a focused point
    await costPoint.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.cost-point.is-selected')).toHaveCount(1);
    await page.keyboard.press('Space');
    await expect(page.locator('.cost-point.is-selected')).toHaveCount(0);
  },
);

test('shows the cost point hover card immediately on hover and on focus', async ({
  page,
}) => {
  await page.goto('/');

  const point = page.locator('.cost-point').first();
  await expect(point).toBeVisible();
  await expect(page.locator('.cost-hover-card')).toHaveCount(0);

  await point.hover();
  await expect(page.locator('.cost-hover-card')).toBeVisible();
  await expect(page.locator('.cost-hover-card')).toContainText('Overall Score');
  // How many of the weighted sources placed this point.
  const weighted = Object.keys(COST_SOURCE_WEIGHTS).length;
  const sourceCount = page.getByTestId('cost-hover-source-count');
  await expect(sourceCount).toHaveText(
    new RegExp(`^[1-9]\\d* of ${weighted}$`),
  );
  expect(parseInt(await sourceCount.innerText(), 10)).toBeLessThanOrEqual(
    weighted,
  );

  await page.mouse.move(0, 0);
  await expect(page.locator('.cost-hover-card')).toHaveCount(0);

  await point.focus();
  await expect(page.locator('.cost-hover-card')).toBeVisible();
  await point.blur();
  await expect(page.locator('.cost-hover-card')).toHaveCount(0);
});

test(
  'switching effort updates the selected model scores and Default restores them',
  { tag: '@desktop' },
  async ({ page }) => {
    // Any default-view model with several profiles will do; naming one ties
    // the test to a cohort that changes with each refresh.
    const preset = currentProduct.presets.find(
      ({ id }) => id === currentProduct.defaultPresetId,
    )!;
    const switchable = preset.leaderboard.find(
      (row) =>
        getProfilesForModel(currentProduct, row.modelId, row.profileId).length >
        1,
    );
    expect(
      switchable,
      'the default view needs a model with several profiles',
    ).toBeDefined();
    const { modelId, profileId } = switchable!;
    const alternative = getProfilesForModel(
      currentProduct,
      modelId,
      profileId,
    ).find(({ id }) => id !== profileId)!;

    await page.goto('/');
    const select = page.locator(`select[name="profile-${modelId}"]`);
    const row = page.locator('[data-ranked-row]').filter({ has: select });
    await expect(row).toHaveAttribute('data-profile-id', profileId);
    const profileIds = () =>
      page
        .locator('[data-ranked-row]')
        .evaluateAll((rows) =>
          rows.map((ranked) => ranked.getAttribute('data-profile-id')),
        );
    const defaultProfileIds = await profileIds();
    const before = await row.innerText();
    await select.selectOption(alternative.id);
    await expect(row).toHaveAttribute('data-profile-id', alternative.id);
    await expect.poll(() => row.innerText()).not.toBe(before);

    // Default resets the efforts too, not only the models.
    await page.getByRole('button', { name: /Search Models/ }).click();
    await page.getByRole('button', { name: 'Default', exact: true }).click();
    await page.keyboard.press('Escape');
    await expect.poll(profileIds).toEqual(defaultProfileIds);
  },
);

test(
  'keeps cost hover cards readable and inside the chart on a phone',
  { tag: '@mobile' },
  async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    // An absolutely positioned card used to shrink to the room right of its
    // point, crushing the source-name column until names ran over the scores.
    const checkEveryPoint = async (selector: string) => {
      const points = page.locator(selector);
      const count = await points.count();
      expect(count).toBeGreaterThan(0);
      for (let i = 0; i < count; i++) {
        await points.nth(i).focus();
        await page.evaluate(waitForPaint);
        const layout = await page
          .locator('.cost-hover-card')
          .evaluate((card) => {
            const chart = card.parentElement!.getBoundingClientRect();
            const box = card.getBoundingClientRect();
            const rows = [
              ...card.querySelectorAll('.cost-hover-card-source-item'),
            ].map((row) => {
              const [name, ...values] = [...row.children].filter(
                (cell) =>
                  !cell.classList.contains('cost-hover-card-source-basis'),
              );
              const nameBox = name!.getBoundingClientRect();
              return {
                nameOverflows: name!.scrollWidth > name!.clientWidth + 1,
                valuesOverlapName: values.some(
                  (value) =>
                    value.getBoundingClientRect().left < nameBox.right - 0.5,
                ),
              };
            });
            return {
              title: card.querySelector('.cost-hover-card-title')?.textContent,
              inside:
                box.left >= chart.left - 0.5 && box.right <= chart.right + 0.5,
              rows,
            };
          });
        expect(layout.inside, `${layout.title} stays inside the chart`).toBe(
          true,
        );
        for (const row of layout.rows) {
          expect(row.nameOverflows, `${layout.title} source name fits`).toBe(
            false,
          );
          expect(
            row.valuesOverlapName,
            `${layout.title} values clear the name`,
          ).toBe(false);
        }
      }
    };

    await checkEveryPoint('.cost-point');
    await page.locator('.cost-mode-toggle').click();
    await checkEveryPoint('.advanced-cost-point');
  },
);

test('recomputes source eligibility and supports model and effort controls', async ({
  page,
}) => {
  const before = buildAdvancedCostSeries(currentProduct);
  const scenario = ADVANCED_COST_SOURCE_IDS.flatMap((sourceId) =>
    buildAdvancedCostSeries(
      currentProduct,
      ADVANCED_COST_SOURCE_IDS.filter((id) => id !== sourceId),
    ).flatMap((model) => {
      const oldPoints =
        before.find((line) => line.seriesId === model.seriesId)?.points ?? [];
      const gained = model.points.find(
        (point) => !oldPoints.some((old) => old.profileId === point.profileId),
      );
      return model.points.length >= 2 && gained
        ? [{ sourceId, model, oldPoints, gained }]
        : [];
    }),
  )[0];
  expect(scenario).toBeDefined();
  const { sourceId, model, oldPoints, gained } = scenario!;
  await page.goto('/');

  // The mode toggle works from the keyboard, both ways.
  const toggle = page.locator('.cost-mode-toggle');
  await expect(toggle).toHaveText('Advanced');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await toggle.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(toggle).toHaveText('Default');
  await expect(page.locator('.advanced-cost-chart')).toBeVisible();
  const pressed = await page
    .locator('.advanced-source-toggle')
    .evaluateAll((buttons) =>
      buttons.map((button) => [
        button.getAttribute('data-source-id'),
        button.getAttribute('aria-pressed'),
      ]),
    );
  expect(pressed).toHaveLength(AVAILABLE_ADVANCED_COST_SOURCE_IDS.length);
  for (const [id, state] of pressed)
    expect(state, id!).toBe(
      String((ADVANCED_COST_SOURCE_IDS as readonly string[]).includes(id!)),
    );
  await toggle.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('.cost-curve-chart')).toBeVisible();

  await openAdvancedCostChartWithEveryModel(page);
  const row = page.locator(
    `.cost-model-menu-list li[data-series-id="${model.seriesId}"]`,
  );
  const total = await row.locator('.cost-effort-toggle').count();
  await expect(row).toContainText(`${oldPoints.length}/${total}`);
  const effort = row.locator(
    `.cost-effort-toggle[data-profile-id="${gained.profileId}"]`,
  );
  await expect(effort).toBeDisabled();
  const source = page.locator(
    `.advanced-source-toggle[data-source-id="${sourceId}"]`,
  );
  await source.focus();
  await page.keyboard.press('Enter');
  await expect(source).toHaveAttribute('aria-pressed', 'false');
  await expect(effort).toBeEnabled();
  await expect(effort).toHaveAttribute('aria-pressed', 'true');
  const points = page.locator(
    `.advanced-cost-point[data-series-id="${model.seriesId}"]`,
  );
  await expect(points).toHaveCount(model.points.length);
  await expect(
    page.locator('.advanced-cost-chart .cost-axis-title').last(),
  ).toContainText(`${ADVANCED_COST_SOURCE_IDS.length - 1}-source mean score`);
  const checkbox = row.locator('input[type="checkbox"]');
  await checkbox.focus();
  await page.keyboard.press('Space');
  await expect(points).toHaveCount(0);
  await expect(row).toContainText(`0/${total}`);
  await checkbox.focus();
  await page.keyboard.press('Space');
  await expect(points).toHaveCount(model.points.length);
  await effort.focus();
  await page.keyboard.press('Space');
  await expect(effort).toHaveAttribute('aria-pressed', 'false');
  await expect(points).toHaveCount(model.points.length - 1);
  await expect(checkbox).toHaveJSProperty('indeterminate', true);
});

test('has no serious accessibility violations or page-level mobile overflow', async ({
  page,
}, testInfo) => {
  if (testInfo.project.name === 'mobile-chromium') {
    await page.setViewportSize({ width: 390, height: 844 });
  }
  await page.goto('/');

  const results = await new AxeBuilder({ page }).analyze();
  expect(
    results.violations.filter(({ impact }) =>
      ['critical', 'serious'].includes(impact ?? ''),
    ),
  ).toEqual([]);

  if (testInfo.project.name === 'mobile-chromium') {
    await expectNoPageOverflow(page);

    await page.locator('.cost-model-overflow-trigger').click();
    await expect(page.locator('.cost-model-overflow-menu')).toBeVisible();
    await expectNoPageOverflow(page);
    await page.locator('.cost-model-overflow-trigger').click();

    // The advanced chart adds a second legend layout; it must not push the
    // page sideways either. A CI trace showed the whole document scrolled
    // horizontally in this mode, which the default-mode check above misses.
    await page.locator('.cost-mode-toggle').click();
    await expect(page.locator('.advanced-cost-chart')).toBeVisible();
    await expectNoPageOverflow(page);
  }
});

test('sorts and filters the leaderboard from the keyboard', async ({
  page,
}) => {
  await page.goto('/');

  const sortButton = page.getByRole('button', { name: 'Sort by Overall' });
  await sortButton.press('Enter');
  await expect(page.locator('th[aria-sort="ascending"]')).toHaveCount(1);

  const pickerTrigger = page.getByRole('button', {
    name: /Search Models/,
  });
  await pickerTrigger.press('Enter');
  const searchInput = page.getByRole('searchbox', {
    name: 'Filter models in list',
  });
  await expect(searchInput).toBeFocused();
  const choices = page.locator('.picker-item');
  const everyChoice = await choices.count();
  const name = (await choices.first().innerText()).trim();
  await searchInput.fill(name);
  await expect.poll(() => choices.count()).toBeLessThan(everyChoice);
  await expect(choices.filter({ hasText: name })).not.toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(pickerTrigger).toBeFocused();
});

test(
  'keeps the cost controls apart and the panel height when its menu opens',
  { tag: '@desktop' },
  async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    // The weight note beside the buttons is shown in developer mode.
    await page.goto('/?dev=1');

    const modeTrigger = page.locator('.cost-mode-toggle');
    const modelsTrigger = page.locator('.cost-model-overflow-trigger');
    const expectLeftOfModeToggle = async (selector: string) => {
      const box = await page.locator(selector).boundingBox();
      const modeBox = await modeTrigger.boundingBox();
      expect(box).not.toBeNull();
      expect(modeBox).not.toBeNull();
      expect(box!.x + box!.width).toBeLessThanOrEqual(modeBox!.x);
    };
    await expectLeftOfModeToggle('.cost-weight-note');

    const panel = page.locator('.cost-panel');
    const panelHeightBefore = (await panel.boundingBox())?.height;
    await modelsTrigger.press('Enter');
    await expect(modelsTrigger).toHaveAttribute('aria-expanded', 'true');
    await expect(
      page.getByRole('list', { name: 'Models in default cost chart' }),
    ).toBeVisible();
    const panelHeightAfter = (await panel.boundingBox())?.height;
    expect(panelHeightAfter).toBe(panelHeightBefore);

    await modeTrigger.click();
    await expect(page.locator('.advanced-cost-chart')).toBeVisible();
    await expectLeftOfModeToggle('.advanced-source-controls');
    await expect(modelsTrigger).toHaveAttribute('aria-expanded', 'false');
    await modelsTrigger.click();
    await expect(
      page.getByRole('list', { name: 'Models in advanced cost chart' }),
    ).toBeVisible();
  },
);

test(
  'publishes cost chart source contributions without developer mode',
  { tag: '@desktop' },
  async ({ page }) => {
    await page.goto('/');

    const breakdown = page.locator('details.cost-chart-data');
    await expect(breakdown.locator('summary')).toHaveText('Source breakdown');
    // Collapsed for readers, present in the document for text extraction.
    await expect(breakdown.locator('tbody tr').first()).toBeHidden();
    await breakdown.locator('summary').click();
    await expect(breakdown.locator('tbody tr').first()).toBeVisible();
  },
);

test('restores the AA model-count slider and persists each cohort in the URL', async ({
  page,
}) => {
  const aaPresets = currentProduct.presets
    .filter((p) => p.family === 'aa-frontier')
    .toSorted((a, b) => a.targetModelCount - b.targetModelCount);
  expect(aaPresets.length).toBeGreaterThan(2);
  const smallest = aaPresets[0]!;
  const middle = aaPresets[Math.floor(aaPresets.length / 2)]!;
  const largest = aaPresets.at(-1)!;
  await page.goto('/');
  const slider = page.locator('#preset-model-count');
  await expect(slider).toHaveAttribute(
    'min',
    String(smallest.targetModelCount),
  );
  await expect(slider).toHaveAttribute('max', String(largest.targetModelCount));
  // Every size between them can be picked, not only the three tried below.
  await expect(slider).toHaveAttribute('step', '1');
  await expect(slider).toHaveValue(String(defaultModelCount));
  for (const preset of [smallest, middle, largest]) {
    const count = preset.targetModelCount;
    await slider.fill(String(count));
    await expect(page.locator('[data-ranked-row]')).toHaveCount(count);
    expect(await rankedProfileIds(page)).toEqual(
      preset.leaderboard.map((r) => r.profileId).sort(),
    );
    const axes = preset.leaderboard[0]!.dimensions.filter(
      (d) => d.score !== null,
    ).length;
    await expect(
      page.locator('.radar-axis:not([data-axis="economy"])'),
    ).toHaveCount(axes);
    await expectNoPageOverflow(page);
  }
  // The default preset is kept out of the URL.
  if (currentProduct.defaultPresetId === largest.id) {
    await expect(page).not.toHaveURL(/preset=/);
  } else {
    await expect(page).toHaveURL(new RegExp(`preset=${largest.id}(&|$)`));
  }
  await page.reload();
  await expect(slider).toHaveValue(String(largest.targetModelCount));
  await expect(page.locator('[data-ranked-row]')).toHaveCount(
    largest.targetModelCount,
  );
  await page.getByRole('button', { name: /Search Models/ }).click();
  await page.getByRole('button', { name: 'Clear', exact: true }).click();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-ranked-row]')).toHaveCount(0);
  await slider.fill(String(middle.targetModelCount));
  await expect(page.locator('[data-ranked-row]')).toHaveCount(
    middle.targetModelCount,
  );
});

test('switches between the AA frontier and max-coverage model sets', async ({
  page,
}) => {
  const coverage = currentProduct.presets
    .filter((p) => p.family === 'coverage')
    .toSorted((a, b) => a.targetModelCount - b.targetModelCount);
  const largest = coverage.at(-1)!;
  await page.goto('/');
  // The sentence describing the model set is a developer-mode detail.
  await expect(page.getByTestId('preset-scope')).toHaveCount(0);
  // Where each control sits inside the leaderboard panel.
  const controlPositions = () =>
    page.locator('.leaderboard-panel').evaluate((panel) => {
      const origin = panel.getBoundingClientRect();
      return [
        ...panel.querySelectorAll(
          '.preset-family-switch, .preset-slider, .picker-trigger-btn, .copy-markdown-button',
        ),
      ].map((control) => {
        const { x, y } = control.getBoundingClientRect();
        return [Math.round(x - origin.x), Math.round(y - origin.y)];
      });
    });
  const positions = await controlPositions();
  expect(positions).toHaveLength(4);
  await page.getByRole('switch', { name: 'Developer mode' }).click();
  const switcher = page.getByRole('group', { name: 'How models are chosen' });
  await expect(
    switcher.getByRole('button', { name: 'Frontier' }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('preset-scope')).toContainText('AA frontier');
  expect(await controlPositions()).toEqual(positions);

  // The switch keeps the model count and records the preset in the URL.
  await switcher.getByRole('button', { name: 'Coverage' }).click();
  const sameSize = coverage.find(
    (p) => p.targetModelCount === defaultModelCount,
  )!;
  await expect(page).toHaveURL(new RegExp(`preset=${sameSize.id}`));
  await expect(page.locator('#preset-model-count')).toHaveValue(
    String(defaultModelCount),
  );
  await expect(page.locator('[data-ranked-row]')).toHaveCount(
    defaultModelCount,
  );
  expect(await rankedProfileIds(page)).toEqual(
    sameSize.leaderboard.map((r) => r.profileId).sort(),
  );
  await expect(page.getByTestId('preset-scope')).toContainText('Max coverage');

  // The slider now moves within the coverage family, past the AA family's
  // largest size when the window is wider.
  const slider = page.locator('#preset-model-count');
  await expect(slider).toHaveAttribute('max', String(largest.targetModelCount));
  await slider.fill(String(largest.targetModelCount));
  await expect(page).toHaveURL(new RegExp(`preset=${largest.id}(&|$)`));
  await expect(page.locator('[data-ranked-row]')).toHaveCount(
    largest.targetModelCount,
  );
  expect(await rankedProfileIds(page)).toEqual(
    largest.leaderboard.map((r) => r.profileId).sort(),
  );
  await expectNoPageOverflow(page);

  await page.reload();
  await expect(
    switcher.getByRole('button', { name: 'Coverage' }),
  ).toHaveAttribute('aria-pressed', 'true');
  await switcher.getByRole('button', { name: 'Frontier' }).click();
  await expect(
    switcher.getByRole('button', { name: 'Frontier' }),
  ).toHaveAttribute('aria-pressed', 'true');
  const frontier = presetForFamily(
    currentProduct.presets,
    largest,
    'aa-frontier',
  )!;
  await expect(page.locator('[data-ranked-row]')).toHaveCount(
    frontier.targetModelCount,
  );
});

test(
  'switches to the AA decision model set',
  { tag: '@desktop' },
  async ({ page }) => {
    const decision = currentProduct.presets.filter(
      (p) => p.family === 'decision',
    );
    test.skip(decision.length === 0, 'this product has no decision presets');
    const landing = presetForFamily(
      currentProduct.presets,
      currentProduct.presets.find(
        ({ id }) => id === currentProduct.defaultPresetId,
      )!,
      'decision',
    )!;
    await page.goto('/');
    await page.getByRole('switch', { name: 'Developer mode' }).click();
    const switcher = page.getByRole('group', { name: 'How models are chosen' });
    await switcher.getByRole('button', { name: 'Decision' }).click();
    await expect(page).toHaveURL(new RegExp(`preset=${landing.id}(&|$)`));
    await expect(page.getByTestId('preset-scope')).toContainText('AA decision');
    await expect(page.locator('[data-ranked-row]')).toHaveCount(
      landing.leaderboard.length,
    );
    expect(await rankedProfileIds(page)).toEqual(
      landing.leaderboard.map((r) => r.profileId).sort(),
    );

    // The static preset page ranks the window by the Decision Index, not the
    // frontier window.
    const basePath = (process.env.NEXT_PUBLIC_BASE_PATH ?? '').replace(
      /\/+$/,
      '',
    );
    await page.goto(`${basePath}/presets/${landing.id}.html`);
    await expect(
      page.getByRole('columnheader', { name: 'Decision #' }),
    ).toBeVisible();
    await expect(
      page.getByRole('columnheader', { name: 'Frontier #' }),
    ).toHaveCount(0);
  },
);

test(
  'renders a complete refreshed ranking and the audited version',
  { tag: '@desktop' },
  async ({ page }) => {
    const preset = withActivePreset(currentProduct).activePreset;
    const expected = preset.leaderboard
      .filter((row) => isMainEligibleRow(currentProduct, row, preset))
      .toSorted((a, b) => b.overallScore! - a.overallScore!)[0]!;
    expect(
      expected,
      'The refreshed default must have a complete model',
    ).toBeDefined();
    const profile = currentProduct.profiles.find(
      (candidate) => candidate.id === expected.profileId,
    )!;
    await page.goto(`/?preset=${preset.id}`);
    const row = page
      .locator('[data-ranked-row]')
      .filter({ hasText: profile.baseModelName });
    await expect(row).toHaveCount(1);
    await expect(row).toContainText(expected.overallScore!.toFixed(1));
    await expect(row).not.toContainText('N/A');
    await expect(page.locator('footer')).toContainText(
      currentProduct.versionId,
    );
    await row.getByRole('button').first().click();
    const detail = page.locator(`[data-model-detail="${expected.modelId}"]`);
    await expect(detail).toBeVisible();
    await expect(detail).toContainText(profile.attributes.effort ?? 'default');
    await page.goto('/');
    await expect(
      page
        .locator('[data-ranked-row]')
        .filter({ hasText: profile.baseModelName }),
    ).toHaveCount(1);
  },
);

test(
  'discloses partial-coverage profiles in developer mode, outside the ranked table',
  { tag: '@desktop' },
  async ({ page }) => {
    await page.goto('/');

    const panel = page.locator('[data-partial-coverage]');
    await expect(panel).toHaveCount(0);

    await page.getByRole('switch', { name: 'Developer mode' }).click();
    await expect(page.locator('[data-developer-models]')).toBeVisible();
    const partialCount = getPartialCoverageRows(
      withActivePreset(currentProduct),
    ).length;
    // With nothing to disclose the section is left out.
    if (partialCount) await expect(panel).toBeVisible();
    else await expect(panel).toHaveCount(0);

    const partialRows = page.locator('[data-partial-coverage-row]');
    await expect(partialRows).toHaveCount(partialCount);
    if (partialCount) {
      await expect(
        page.locator(`[data-partial-coverage-count="${partialCount}"]`),
      ).toBeVisible();
    }

    // The ranked table is one row per model at the preset's target count, and it
    // never shows an N/A cell; every profile listed above has one.
    const rankedRows = page.locator('[data-ranked-row]');
    expect(await rankedRows.count()).toBe(
      withActivePreset(currentProduct).activePreset.targetModelCount,
    );
    expect(
      (await rankedRows.allTextContents()).every(
        (text) => !text.includes('N/A'),
      ),
    ).toBe(true);

    // Every listed profile shows exactly one N/A dimension cell.
    const naCounts = await partialRows.evaluateAll((nodes) =>
      nodes.map(
        (node) =>
          [...node.querySelectorAll('td')].filter(
            (cell) => cell.textContent?.trim() === 'N/A',
          ).length,
      ),
    );
    expect(naCounts.every((count) => count === 1)).toBe(true);
  },
);
