// Regression properties for Vals URL handling. Each property names the fix
// commit it guards; docs/REGRESSION_PROPERTIES.md maps every fix.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import {
  VALS_COMMUNITY_PREFIX,
  extractValsBenchmarkDataUrl,
  extractValsBenchmarkSlugs,
  valsPageUrl,
} from './vals-materializer.js';

describe('valsPageUrl properties', () => {
  const slugText = fc.oneof(
    fc.string({ unit: 'grapheme', maxLength: 12 }),
    fc.stringMatching(/^[a-z0-9_./?#%& -]{0,12}$/u),
    fc.constantFrom(
      'a/b',
      '../index',
      '?x=1',
      '#top',
      'gpqa',
      'a b',
      '.',
      '..',
      '',
    ),
  );
  const slug = fc
    .tuple(fc.boolean(), slugText)
    .map(([community, text]) =>
      community ? `${VALS_COMMUNITY_PREFIX}${text}` : text,
    );
  const pageSegment = (value: string) =>
    value.startsWith(VALS_COMMUNITY_PREFIX)
      ? value.slice(VALS_COMMUNITY_PREFIX.length)
      : value;
  // URL parsing resolves `.` and `..` even when percent-encoded, and an empty
  // segment is the index page: such slugs must be refused, not fetched.
  const isDotOrEmpty = (value: string) =>
    ['', '.', '..'].includes(pageSegment(value));

  it('keeps any scraped slug inside one path segment on www.vals.ai, with no query or fragment, and refuses dot or empty slugs (fix 5261df4-h)', () => {
    fc.assert(
      fc.property(slug, (value) => {
        if (isDotOrEmpty(value)) {
          expect(() => valsPageUrl(value)).toThrow(/names no benchmark page/u);
          return;
        }
        const url = new URL(valsPageUrl(value));
        const community = value.startsWith(VALS_COMMUNITY_PREFIX);
        expect(url.origin).toBe('https://www.vals.ai');
        expect(url.search).toBe('');
        expect(url.hash).toBe('');
        const match = /^\/(benchmarks|community)\/([^/]*)$/u.exec(url.pathname);
        expect(match?.[1]).toBe(community ? 'community' : 'benchmarks');
        expect(decodeURIComponent(match![2]!)).toBe(pageSegment(value));
      }),
      {
        // Slugs that changed the fetched URL when interpolated unencoded.
        examples: [['a/b'], ['../index'], ['?x=1'], ['#top'], ['..'], ['.']],
      },
    );
  });
});

describe('extractValsBenchmarkSlugs properties', () => {
  const link = fc
    .tuple(
      fc.constantFrom('benchmarks', 'community'),
      fc.oneof(
        fc.constantFrom('.', '..', '%2e', '%2E%2e', 'gpqa', 'a%20b'),
        fc.stringMatching(/^[a-z0-9_.-]{1,10}$/u),
      ),
    )
    .map(([kind, segment]) => `<a href="/${kind}/${segment}">x</a>`);

  it('enumerates only slugs that name a benchmark page, so one stray link never aborts a refresh (fix ae02d46)', () => {
    fc.assert(
      fc.property(fc.array(link, { maxLength: 8 }), (links) => {
        for (const slug of extractValsBenchmarkSlugs(links.join('\n'))) {
          expect(() => valsPageUrl(slug)).not.toThrow();
        }
      }),
      { examples: [[['<a href="/benchmarks/.">x</a>']]] },
    );
  });
});

describe('extractValsBenchmarkDataUrl properties', () => {
  const loader = (url: string) =>
    `<astro-island component-url="/_astro/BenchmarkViewLoader.ABC.js" props="${JSON.stringify({ benchmarkViewUrl: [0, url] }).replaceAll('"', '&quot;')}">`;

  const ROUTER = 'vals_router_index';
  const name = fc.oneof(
    fc.constantFrom(ROUTER, 'robo_bench', 'gpqa', `${ROUTER}_2`, 'vals_router'),
    fc.stringMatching(/^[a-zA-Z0-9_]{1,20}$/u),
  );

  it('rejects only the router chart view as non-model data and accepts every other benchmark or chart view on vals.ai (fix b05b03c-b)', () => {
    fc.assert(
      fc.property(
        fc.constantFrom('benchmark', 'chart', 'script'),
        name,
        fc.stringMatching(/^[a-zA-Z0-9_-]{1,10}$/u),
        fc.oneof(
          { arbitrary: fc.constantFrom('', 'https://www.vals.ai'), weight: 4 },
          {
            arbitrary: fc.constantFrom(
              'https://other.test',
              'http://www.vals.ai',
              '//other.test',
            ),
            weight: 1,
          },
        ),
        fc.oneof(
          { arbitrary: fc.constant(''), weight: 4 },
          { arbitrary: fc.constantFrom('?v=1', '#x'), weight: 1 },
        ),
        (kind, view, hash, origin, suffix) => {
          const path = `/_astro/${kind}_view_${view}.${hash}.json`;
          const run = () =>
            extractValsBenchmarkDataUrl(loader(`${origin}${path}${suffix}`));
          const onVals = origin === '' || origin === 'https://www.vals.ai';
          if (!onVals || suffix !== '' || kind === 'script') {
            expect(run).toThrow();
          } else if (kind === 'chart' && view === ROUTER) {
            expect(run()).toBeNull();
          } else {
            expect(run()).toBe(`https://www.vals.ai${path}`);
          }
        },
      ),
      {
        // robo_bench moved its per-model data to a chart view and was dropped.
        examples: [['chart', 'robo_bench', 'Dktcpw0t', '', '']],
      },
    );
  });
});
