import { expect, test } from './test';

test.use({ viewport: { width: 360, height: 780 } });

test(
  'shows whole model names and lines scores up under a sticky header',
  { tag: '@mobile' },
  async ({ page }) => {
    await page.goto('/');
    const layout = await page
      .locator('.leaderboard-table')
      .evaluate((table) => {
        const centre = (element: Element) => {
          const box = element.getBoundingClientRect();
          return box.left + box.width / 2;
        };
        const headers = [...table.querySelectorAll('thead th')].slice(3);
        return [...table.querySelectorAll('tr[data-ranked-row]')].map((row) => {
          const name = row.querySelector('.model-button strong')!;
          return {
            name: name.textContent,
            clipped: name.scrollWidth > name.clientWidth + 1,
            offsets: [...row.querySelectorAll('.dimension-cell')].map(
              (cell, i) => Math.abs(centre(cell) - centre(headers[i]!)),
            ),
          };
        });
      });
    expect(layout.length).toBeGreaterThan(0);
    for (const { name, clipped, offsets } of layout) {
      expect(clipped, `${name} is not cut off`).toBe(false);
      expect(
        Math.max(...offsets),
        `${name} scores sit under headers`,
      ).toBeLessThan(2);
    }

    await page.locator('tr[data-ranked-row]').last().scrollIntoViewIfNeeded();
    await expect(
      page.getByRole('button', { name: 'Sort by Overall' }),
    ).toBeInViewport();
  },
);

test(
  'sorts a score best first on the first tap',
  { tag: '@mobile' },
  async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Sort by ECO' }).click();
    await expect(page.locator('th[data-economy-column]')).toHaveAttribute(
      'aria-sort',
      'descending',
    );
    const scores = (
      await page.locator('td[data-economy-cell]').allTextContents()
    )
      .map(Number)
      .filter(Number.isFinite);
    expect(scores).toEqual(scores.toSorted((a, b) => b - a));
  },
);

test(
  'offers another effort once a model is open',
  { tag: '@mobile' },
  async ({ page }) => {
    await page.goto('/');
    const compare = page.locator('.profile-compare-button').first();
    await expect(compare).toBeHidden();
    await page.locator('.model-button').first().click();
    await expect(compare).toBeVisible();
  },
);
