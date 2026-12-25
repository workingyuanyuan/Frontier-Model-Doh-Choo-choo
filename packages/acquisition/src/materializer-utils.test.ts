import { describe, expect, it } from 'vitest';

import profilePolicy from '../../../data/mappings/profile-policy.json';

import {
  LEGAL_SOURCE_EFFORTS,
  currentBuildCanonicalId,
  isSupersededBuild,
  resolveCatalogModel,
  resolveModel,
  normalizeSourceEffort,
  parseCsv,
  slugify,
} from './materializer-utils.js';

describe('materializer utilities', () => {
  it.each([
    ['google/gemini-3.8-flash', 'google-gemini-3-8-flash'],
    ['anthropic/claude-fable-5-1', 'anthropic-claude-fable-5-1'],
    ['openai/gpt-6-astra', 'openai-gpt-6-astra'],
    ['Claude Fable 5.0', 'anthropic-claude-fable-5'],
  ])('resolves the reviewed alias %s', (name, id) => {
    expect(resolveCatalogModel(name!).canonicalModelId).toBe(id);
  });
  it('resolves configured new models while preserving efforts and exact version identity', () => {
    expect(
      resolveModel(
        'Claude Fable 5.1 (Adaptive Reasoning, xhigh Effort, Default Fallback)',
        'artificial-analysis',
      ).profileId,
    ).toBe('anthropic-claude-fable-5-1-xhigh-aa-index');
    expect(
      resolveModel('Gemini 3.8 Flash (medium)', 'artificial-analysis')
        .profileId,
    ).toBe('google-gemini-3-8-flash-medium-aa-index');
    // A tier the source states outside the name fills only a bare name.
    expect(
      resolveModel('Gemini 3.8 Flash', 'artificial-analysis', 'high').profileId,
    ).toBe('google-gemini-3-8-flash-high-aa-index');
    expect(
      resolveModel('Gemini 3.8 Flash (medium)', 'artificial-analysis', 'high')
        .profileId,
    ).toBe('google-gemini-3-8-flash-medium-aa-index');
    // A reviewed exact mapping of a bare name takes the tier the same way.
    expect(
      resolveModel('Gemini 3.5 Flash', 'artificial-analysis', 'low').profileId,
    ).toBe('google-gemini-3-5-flash-low-aa-index');
    expect(
      resolveCatalogModel('Claude Fable 5.1 with Opus 5 Fallback')
        .canonicalModelId,
    ).toBeNull();
  });
  it.each([
    ['artificial-analysis', 'aa-index'],
    ['epoch-ai', 'epoch-inspect'],
  ] as const)(
    'gives an Astra configuration on %s the profile suffix of its source',
    (source, suffix) => {
      expect(resolveModel('GPT-6 Astra (max)', source).profileId).toBe(
        `openai-gpt-6-astra-max-${suffix}`,
      );
      expect(
        resolveModel('GPT-6 Astra Mini (max)', source).canonicalModelId,
      ).toBeNull();
    },
  );
  it('keeps the legal effort tiers identical to profile-policy.json', () => {
    expect([...LEGAL_SOURCE_EFFORTS].toSorted()).toEqual(
      [...profilePolicy.effortOrder].toSorted(),
    );
  });

  it('parses quoted CSV cells and CRLF rows', () => {
    expect(parseCsv('"model, name",score\r\n"A""B",42\r\n')).toEqual([
      ['model, name', 'score'],
      ['A"B', '42'],
    ]);
  });

  it('normalizes aliases and source effort labels deterministically', () => {
    expect(slugify(' Claude Fable 5 (max) ')).toBe('claude-fable-5-max');
    expect(normalizeSourceEffort('minimal')).toBe('minimal');
    expect(normalizeSourceEffort('0.99')).toBeNull();
    expect(normalizeSourceEffort('none')).toBeNull();
  });
});

describe('superseded builds', () => {
  it.each(['deepseek-v4-pro', 'deepseek-v4-flash', 'mistral-large-4'])(
    'drops the superseded LiveBench build %s',
    (name) => {
      // The user decided on 2026-08-18 to keep only the current release rather
      // than merging it with the April build under one identity. Artificial
      // Analysis is filtered by its own release_date field instead of a slug
      // list; LiveBench publishes no date, so its dated slugs remain the signal.
      expect(isSupersededBuild('livebench', name)).toBe(true);
    },
  );

  it('maps the dated current-release names onto the canonical id', () => {
    expect(currentBuildCanonicalId('deepseek-v4-pro-0813')).toBe(
      'deepseek-deepseek-v4-pro',
    );
    expect(currentBuildCanonicalId('DeepSeek V4 Flash 0731')).toBe(
      'deepseek-deepseek-v4-flash',
    );
    expect(currentBuildCanonicalId('deepseek-v4-pro')).toBeNull();
  });

  it('resolves a bare name on a source that dates no build', () => {
    expect(
      resolveCatalogModel('deepseek-v4-pro', 'deepswe').canonicalModelId,
    ).toBe('deepseek-deepseek-v4-pro');
  });
  it('resolves the Vals-form xAI names that the catalog now carries', () => {
    // Vals writes `provider/model` and the resolver slugifies the whole
    // string, so `grok/grok-4.5` keys on `grok-grok-4-5` and matches nothing
    // the modelId or displayName produce. Without the alias, 21 included Vals
    // benchmarks per Grok release resolve to null and never reach the product.
    expect(resolveCatalogModel('grok/grok-4.5').canonicalModelId).toBe(
      'xai-grok-4-5',
    );
    expect(resolveCatalogModel('grok/grok-4.6').canonicalModelId).toBe(
      'xai-grok-4-6',
    );
    // Exactly these two were reviewed. Neighbouring Vals rows stay unresolved
    // rather than being pattern-matched into an identity.
    expect(
      resolveCatalogModel('grok/grok-4.5-exa').canonicalModelId,
    ).toBeNull();
  });
});
