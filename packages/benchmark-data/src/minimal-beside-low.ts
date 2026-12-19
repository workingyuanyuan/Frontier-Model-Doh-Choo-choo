/**
 * SPEC §4.4 rule 2 exception (user decision 2026-08-22): when a source
 * publishes both `minimal` and `low` for one model, the `minimal` rows are
 * kept as EXCLUDED evidence. `minimal` otherwise reads as `low`, so such a row
 * would project onto the model's `low` product profile; this reason marks the
 * rows that must not. Sources write it, and product projection, frontier
 * ranking and representative selection skip rows carrying it.
 */
export const MINIMAL_BESIDE_LOW_EXCLUSION_REASON =
  'The source published both Minimal and Low for this model; minimal cannot represent low (SPEC §4.4 rule 2 exception, user decision 2026-08-22).';

/**
 * True for a result or cost excluded as a `minimal` beside a `low`. Some
 * sources (Zapier) append it to another exclusion reason.
 */
export const isMinimalBesideLowExclusion = (row: object): boolean =>
  'exclusionReason' in row &&
  typeof row.exclusionReason === 'string' &&
  row.exclusionReason.includes(MINIMAL_BESIDE_LOW_EXCLUSION_REASON);
