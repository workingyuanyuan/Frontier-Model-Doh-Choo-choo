import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

import { htmlText, innerHtml, staticTable } from './static-html';
import { expect, test } from './test';

const basePath = (process.env.NEXT_PUBLIC_BASE_PATH ?? '').replace(/\/+$/, '');

// The per-preset checks read served files only, so one test walks every preset
// over HTTP, without a browser, and reports each failure softly.
const exportedIndex = JSON.parse(
  readFileSync(resolve('apps/bench/out/data/index.json'), 'utf8'),
) as {
  versionId: string;
  presets: Array<{
    id: string;
    json: string;
    markdown: string;
    html: string;
    modelCount: number;
  }>;
};
const indexUrl = `${basePath}/data/index.json`;
/** Path of a file the index links to, relative to the index itself. */
const fromIndex = (href: string): string =>
  new URL(href, `http://x${indexUrl}`).pathname;

const markdownLinks = (markdown: string): string[] =>
  [...markdown.matchAll(/\]\(([^)]+)\)/g)].map((match) => match[1]!);

test(
  'a reader without JavaScript can walk from the page to the data',
  { tag: '@desktop' },
  async ({ request }) => {
    const home = `${basePath}/`;
    const html = await (await request.get(home)).text();
    const footerLinks = [...html.matchAll(/<a href="([^"]+)"/g)]
      .map((match) => match[1]!)
      .filter((href) => href.startsWith(`${basePath}/`));
    const llms = footerLinks.find((href) => href.endsWith('/llms.txt'));
    const leaderboard = footerLinks.find((href) => href.endsWith('.md'));
    expect(llms).toBeDefined();
    expect(leaderboard).toBeDefined();

    // Every file llms.txt points at exists in the export.
    const index = await (await request.get(llms!)).text();
    const indexed = markdownLinks(index).filter(
      (href) => !/^https?:/.test(href),
    );
    expect(indexed.length).toBeGreaterThan(1);
    for (const href of indexed)
      expect((await request.get(`${basePath}/${href}`)).status(), href).toBe(
        200,
      );

    // The linked leaderboard carries the page's ranked models, and each row's
    // evidence file exists.
    const markdown = await (await request.get(leaderboard!)).text();
    const evidence = markdownLinks(markdown).filter((href) =>
      href.includes('evidence/'),
    );
    expect(evidence.length).toBe(
      [...html.matchAll(/<tr data-ranked-row/g)].length,
    );
    const directory = leaderboard!.slice(0, leaderboard!.lastIndexOf('/') + 1);
    for (const href of evidence)
      expect(
        (
          await request.get(new URL(directory + href, 'http://x').pathname)
        ).status(),
        href,
      ).toBe(200);
  },
);

// Written out rather than imported, so a wrong site constant cannot pass.
const PUBLIC_SITE_URL = 'https://yuanaruru.com/Frontier-Model-Doh-Choo-choo/';

test(
  'the sitemap lists every page by the public URL its canonical link names',
  { tag: '@desktop' },
  async ({ request }) => {
    // The export served to this suite; Next's error pages are not content, and
    // <page>/index.html is a copy of <page>.html for trailing-slash URLs.
    const files = readdirSync(resolve('apps/bench/out'), {
      recursive: true,
    }).map((file) => String(file).replaceAll('\\', '/'));
    const directoryCopies = new Set(
      files
        .filter((file) => file.endsWith('.html'))
        .map((file) => `${file.slice(0, -'.html'.length)}/index.html`),
    );
    const exported = files
      .filter((file) => file.endsWith('.html') && !file.startsWith('_next/'))
      .filter((file) => !directoryCopies.has(file))
      .filter((file) => !['404.html', '_not-found.html'].includes(file))
      .map((file) => (file === 'index.html' ? '' : file))
      .sort();

    const response = await request.get(`${basePath}/sitemap.xml`);
    expect(response.status()).toBe(200);
    const locs = [
      ...(await response.text()).matchAll(/<loc>([^<]+)<\/loc>/g),
    ].map((match) => match[1]!);
    for (const loc of locs)
      expect(loc.startsWith(PUBLIC_SITE_URL), loc).toBe(true);
    const listed = locs.map((loc) => loc.slice(PUBLIC_SITE_URL.length)).sort();
    expect(listed).toEqual(exported);

    for (const path of listed) {
      const page = await request.get(`${basePath}/${path}`);
      expect(page.status(), path).toBe(200);
      const html = await page.text();
      const canonical = [
        ...html.matchAll(/<link rel="canonical" href="([^"]+)"/g),
      ].map((match) => match[1]);
      expect(canonical, path).toEqual([`${PUBLIC_SITE_URL}${path}`]);
    }
  },
);

interface PublishedPreset {
  versionId: string;
  preset: { family: string };
  dimensionIds: string[];
  leaderboard: Array<{
    rank: number | null;
    modelName: string;
    frontierWindowRank: number | null;
    decisionWindowRank: number | null;
    providerId: string;
    reasoningEffort: string;
    overallScore: number | null;
    dimensionScores: Record<string, number | null>;
    costIndex: number | null;
    economyScore: number | null;
  }>;
  costs: Array<{
    displayName: string;
    costIndex: number;
    onValueFrontier: boolean;
    sources: Array<{ usdPerTask: number }>;
  }>;
}

const shown = (value: number | null): string =>
  value === null ? 'N/A' : value.toFixed(1);

/** Leaderboard cells as every format prints them: one decimal, N/A for null. */
const leaderboardCells = (preset: PublishedPreset): string[][] =>
  preset.leaderboard.map((row) => [
    row.rank === null ? 'N/A' : String(row.rank),
    row.modelName,
    // Decision presets rank the Decision Index window instead.
    String(
      (preset.preset.family === 'decision'
        ? row.decisionWindowRank
        : row.frontierWindowRank) ?? 'N/A',
    ),
    row.providerId,
    row.reasoningEffort,
    shown(row.overallScore),
    ...preset.dimensionIds.map((id) => shown(row.dimensionScores[id] ?? null)),
  ]);

const costCells = (preset: PublishedPreset): string[][] =>
  preset.costs.map((row) => [
    row.displayName,
    row.costIndex.toFixed(1),
    row.onValueFrontier ? 'yes' : 'no',
  ]);

test(
  'the plain HTML of the dashboard names only the effort each row shows',
  { tag: '@desktop' },
  async ({ request }) => {
    const index = await (await request.get(indexUrl)).json();
    const preset: PublishedPreset = await (
      await request.get(
        `${basePath}/data/presets/${index.defaultPresetId}.json`,
      )
    ).json();
    // The alternatives of a profile menu arrive with the script that runs it.
    const html = await (await request.get(`${basePath}/`)).text();
    expect(
      [
        ...html.matchAll(/<tr\b[^>]*\bdata-ranked-row[^>]*>([\s\S]*?)<\/tr>/g),
      ].map((row) => htmlText(innerHtml(row[1]!, 'th')).replace(/\s+/g, ' ')),
    ).toEqual(
      preset.leaderboard.map(
        (row) =>
          `${row.modelName} Provider: ${row.providerId}. Reasoning effort: ${row.reasoningEffort}`,
      ),
    );
  },
);

/** One row per source of a model: the model and the USD task cost. */
const costSourceCells = (preset: PublishedPreset): string[][] =>
  preset.costs.flatMap((row) =>
    row.sources.map((source) => [
      row.displayName,
      '$' + source.usdPerTask.toFixed(3),
    ]),
  );

/** Cells of the Markdown table under a heading, up to the next heading. */
const markdownTable = (markdown: string, heading: string): string[][] => {
  const start = markdown.indexOf(heading) + heading.length;
  const end = markdown.indexOf('\n## ', start);
  return markdown
    .slice(start, end === -1 ? undefined : end)
    .split('\n')
    .filter((line) => line.startsWith('|'))
    .slice(2)
    .map((line) => line.slice(2, -2).split(' | '));
};

// Anything but inline text in a table cell breaks the table for text extraction.
const inlineInCells = ['a', 'span', 'strong', 'code'];
const blocksInCells = `td :not(${inlineInCells.join(', ')})`;

test(
  'every preset reads the same in JSON, Markdown and static HTML',
  { tag: '@desktop' },
  async ({ request }) => {
    const { versionId, presets } = exportedIndex;
    expect(presets.length).toBeGreaterThan(0);
    for (const entry of presets) {
      const [json, markdownFile, page] = await Promise.all(
        [entry.json, entry.markdown, entry.html].map((href) =>
          request.get(fromIndex(href)),
        ),
      );
      const statuses = [json, markdownFile, page].map((file) => file!.status());
      expect.soft(statuses, `${entry.id} status`).toEqual([200, 200, 200]);
      if (statuses.some((status) => status !== 200)) continue;
      const preset: PublishedPreset = await json!.json();
      const markdown = await markdownFile!.text();
      const html = await page!.text();
      const htmlCells = (name: string): string[][] =>
        staticTable(html, name).map((row) => row.map(htmlText));

      const width = 6 + preset.dimensionIds.length;
      // The column after the scores is Economy: the cost index turned around.
      const economy = preset.leaderboard.map((row) => shown(row.economyScore));
      for (const row of preset.leaderboard)
        expect
          .soft(row.economyScore, `${entry.id} ${row.modelName}`)
          .toBe(row.costIndex === null ? null : 100 - row.costIndex);

      expect.soft(preset.versionId, entry.id).toBe(versionId);
      expect.soft(markdown, entry.id).toContain(versionId);
      expect
        .soft(htmlText(innerHtml(html, 'footer')), `${entry.id} footer`)
        .toContain(versionId);
      expect
        .soft(
          [...html.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)].flatMap((cell) =>
            [...cell[1]!.matchAll(/<([a-z][\w-]*)/g)]
              .map((match) => match[1]!)
              .filter((name) => !inlineInCells.includes(name)),
          ),
          `${entry.id} block elements in cells`,
        )
        .toEqual([]);
      expect.soft(preset.leaderboard.length, entry.id).toBe(entry.modelCount);

      const expected = leaderboardCells(preset);
      const markdownRows = markdownTable(markdown, '## Leaderboard');
      const htmlRows = htmlCells('leaderboard');
      expect
        .soft(
          markdownRows.map((row) => row.slice(0, width)),
          `${entry.id} Markdown`,
        )
        .toEqual(expected);
      expect
        .soft(
          htmlRows.map((row) => row.slice(0, width)),
          `${entry.id} HTML`,
        )
        .toEqual(expected);
      expect
        .soft(
          markdownRows.map((row) => row[width]),
          `${entry.id} Markdown Economy`,
        )
        .toEqual(economy);
      expect
        .soft(
          htmlRows.map((row) => row[width]),
          `${entry.id} HTML Economy`,
        )
        .toEqual(economy);

      const costs = costCells(preset);
      expect
        .soft(
          markdownTable(markdown, '## Quality vs. cost').map((row) => [
            row[0],
            row[2],
            row[5],
          ]),
          `${entry.id} Markdown costs`,
        )
        .toEqual(costs);
      expect
        .soft(
          htmlCells('costs').map((row) => [row[0], row[2], row[5]]),
          `${entry.id} HTML costs`,
        )
        .toEqual(costs);

      const sources = costSourceCells(preset);
      expect
        .soft(
          markdownTable(markdown, '## Task costs by source').map((row) => [
            row[0],
            row[2],
          ]),
          `${entry.id} Markdown cost sources`,
        )
        .toEqual(sources);
      expect
        .soft(
          htmlCells('cost-sources').map((row) => [row[0], row[2]]),
          `${entry.id} HTML cost sources`,
        )
        .toEqual(sources);
    }
  },
);

// GitHub Pages answers a trailing slash only from a directory index, and
// the local server follows the same rule, so this fails without the copies.
test(
  'every preset page also opens with a trailing slash',
  { tag: '@desktop' },
  async ({ request }) => {
    expect(exportedIndex.presets.length).toBeGreaterThan(0);
    for (const { html } of exportedIndex.presets) {
      const url = fromIndex(html);
      const withSlash = `${url.replace(/\.html$/u, '')}/`;
      const [page, copy] = await Promise.all([
        request.get(url),
        request.get(withSlash),
      ]);
      expect.soft(copy.status(), withSlash).toBe(200);
      // Compared as a boolean: a diff of two pages would bury the report.
      expect
        .soft((await copy.text()) === (await page.text()), `${withSlash} body`)
        .toBe(true);
    }
  },
);

test(
  'the dashboard shows what the published files state',
  { tag: '@desktop' },
  async ({ page, request }) => {
    const index = await (
      await request.get(`${basePath}/data/index.json`)
    ).json();
    const other = index.presets.find(
      (entry: { id: string }) => entry.id !== index.defaultPresetId,
    );
    const views = [
      { id: index.defaultPresetId as string, url: '/' },
      ...(other
        ? [{ id: other.id as string, url: `/?preset=${other.id}` }]
        : []),
    ];

    for (const { id, url } of views) {
      const preset: PublishedPreset = await (
        await request.get(`${basePath}/data/presets/${id}.json`)
      ).json();
      await page.goto(url);
      const rows = page.locator('tr[data-ranked-row]');
      await expect(rows).toHaveCount(preset.leaderboard.length);

      expect(
        await rows.evaluateAll((elements) =>
          elements.map((row) => [
            row.querySelector('th strong')!.textContent!.trim(),
            ...[...row.querySelectorAll('td[data-label]')].map((cell) =>
              cell.textContent!.trim(),
            ),
          ]),
        ),
        id,
      ).toEqual(
        leaderboardCells(preset).map((cells, row) => [
          cells[1],
          cells[0],
          // The dashboard has no Frontier # column.
          ...cells.slice(5),
          shown(preset.leaderboard[row]!.economyScore),
        ]),
      );
      await expect(page.locator('.site-footer')).toContainText(
        preset.versionId,
      );

      // The collapsed source breakdown of the chart is in the DOM either way.
      expect(
        await page
          .locator('.cost-source-table tbody tr')
          .evaluateAll((elements) =>
            elements.map((row) => [
              row.children[0]!.textContent!.trim(),
              row.children[1]!.textContent!.trim(),
            ]),
          ),
        `${id} costs`,
      ).toEqual(costCells(preset).map((cells) => cells.slice(0, 2)));
      expect(
        await page
          .locator('.cost-source-rows tbody tr')
          .evaluateAll((elements) =>
            elements.map((row) => [
              row.children[0]!.textContent!.trim(),
              row.children[2]!.textContent!.trim(),
            ]),
          ),
        `${id} cost sources`,
      ).toEqual(costSourceCells(preset));
      await expect(
        page.locator('.cost-chart-data').locator(blocksInCells),
      ).toHaveCount(0);
    }
  },
);
