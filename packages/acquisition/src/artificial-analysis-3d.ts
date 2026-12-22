import {
  CandidateResultSchema,
  type CandidateResult,
} from '@llm-bench/benchmark-data';
import { balancedArray, flightText } from './artificial-analysis-decision.js';
import {
  asRecord,
  resolveModel,
  parseEffort,
  slugify,
  normalizeSourceEffort,
} from './materializer-utils.js';

export const AA_3D_URL = 'https://artificialanalysis.ai/evaluations/aa-3d/';
export const AA_3D_ID = 'aa-3d-v2';
export const AA_3D_NOTE =
  'AA-3D v2 · 本站估算對 GPT-6 Luna (Max) 的預期勝率，100 / (1 + 10 ** ((1000 - Elo) / 400))。400 為本站假設，非 AA 公布的尺度。';

const readArray = (text: string, field: string) => {
  const marker = '"' + field + '":[';
  const start = text.indexOf(marker);
  const slice =
    start < 0 ? null : balancedArray(text, start + marker.length - 1);
  if (!slice) throw new Error('AA-3D missing ' + field);
  const values: unknown[] = JSON.parse(slice);
  return values.map((value) => {
    const row = asRecord(value);
    if (!row || typeof row.id !== 'string' || !row.id)
      throw new Error('Invalid AA-3D model');
    return { ...row, id: row.id } as Record<string, unknown> & { id: string };
  });
};

export function materializeAA3D(
  html: string,
  evidence: { id: string; retrievedAt: string },
): CandidateResult[] {
  const text = flightText(html);
  const board = text.split('"AA-3D v2 Leaderboard"')[1];
  if (!board || !html.includes('Stirrup'))
    throw new Error('Expected AA-3D v2 Stirrup leaderboard');
  const models = readArray(text, 'initialModels');
  const ratings = readArray(board, 'models');
  const displayed = Array.from(
    html.matchAll(/<tr\b[^>]*>(.*?)<\/tr>/gsu),
  ).filter((match) => match[1]?.includes('<td')).length;
  if (displayed !== models.length)
    throw new Error('AA-3D displayed row count mismatch');
  const byId = new Map(ratings.map((row) => [row.id, row]));
  if (
    !models.length ||
    models.length !== ratings.length ||
    byId.size !== ratings.length
  )
    throw new Error('AA-3D row count mismatch');
  const profiles = new Set<string>();
  const candidates = models.map((row) => {
    const rating = byId.get(row.id);
    byId.delete(row.id);
    const rawName = row.name;
    const elo = rating?.elo;
    if (
      typeof rawName !== 'string' ||
      typeof row.slug !== 'string' ||
      !row.slug ||
      rating?.displayName !== rawName ||
      typeof elo !== 'number' ||
      !Number.isFinite(elo) ||
      row.score !== elo
    )
      throw new Error('AA-3D model or Elo mismatch for ' + row.id);
    const slug = asRecord(row.effort)?.slug;
    const tier = typeof slug === 'string' ? normalizeSourceEffort(slug) : null;
    if (!tier && row.effort != null && row.effort !== '$undefined')
      throw new Error('Unknown AA-3D effort for ' + rawName);
    const namedEffort = parseEffort(rawName);
    const fieldEffort = tier === 'minimal' ? 'low' : tier;
    if (namedEffort && fieldEffort && namedEffort !== fieldEffort)
      throw new Error('AA-3D effort mismatch for ' + rawName);
    const effort = fieldEffort ?? namedEffort;
    const { canonicalModelId, profileId } = resolveModel(
      rawName,
      'artificial-analysis',
      effort,
    );
    if (profileId) {
      if (profiles.has(profileId))
        throw new Error('Duplicate AA-3D profile ' + profileId);
      profiles.add(profileId);
    }
    const provenance = { evidenceId: evidence.id, method: 'NEXT_RSC' };
    return CandidateResultSchema.parse({
      schemaVersion: 'candidate-result-v1',
      id: 'artificial-analysis:' + AA_3D_ID + ':' + slugify(row.slug),
      sourceId: 'artificial-analysis',
      sourceRole: 'ORGANIZER',
      benchmarkId: AA_3D_ID,
      benchmarkVersion: 'v2',
      model: { rawName, canonicalModelId, profileId },
      profile: {
        effort,
        thinking: row.isReasoning === true ? 'reasoning' : null,
        tools: null,
        harness: 'Stirrup',
        contextWindowTokens: null,
        quantization: null,
        attempts: null,
      },
      metric: {
        id: 'elo-win-probability',
        name: 'Elo（本站估算對 GPT-6 Luna (Max) 的預期勝率）',
        unit: 'Elo',
        higherIsBetter: true,
      },
      rawScore: elo,
      normalizedScore: 100 / (1 + 10 ** ((1000 - elo) / 400)),
      acquisitionStatus: 'PARTIAL_SOURCE',
      inclusion: 'INCLUDED',
      exclusionReason: null,
      sourceUrl: AA_3D_URL,
      observedAt: evidence.retrievedAt,
      sourcePublishedAt: null,
      evidenceIds: [evidence.id],
      provenance: {
        'model.rawName': {
          ...provenance,
          locator: `initialModels[id=${row.id}, slug=${row.slug}].name`,
        },
        rawScore: {
          ...provenance,
          locator: `AA-3D v2 Leaderboard models[id=${row.id}].elo`,
        },
      },
    });
  });
  if (new Set(candidates.map((row) => row.id)).size !== models.length)
    throw new Error('Duplicate AA-3D profile');
  if (
    !candidates.some(
      (row) =>
        row.model.rawName === 'GPT-6 Luna (Max)' && row.rawScore === 1000,
    )
  )
    throw new Error('AA-3D baseline missing or changed');
  return candidates;
}
