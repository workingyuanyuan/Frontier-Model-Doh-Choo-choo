import type {
  ModelProfile,
  ProductEvidence,
  ProductVersion,
} from '@llm-bench/benchmark-data';

import {
  buildProfileEvidencePayload,
  type ProfileEvidencePayload,
} from './dashboard-data';

function indexEvidence(product: ProductVersion) {
  const profiles = new Map<string, ModelProfile>();
  for (const profile of product.profiles) {
    // Keep the first match, as in buildProfileEvidencePayload.
    if (!profiles.has(profile.id)) profiles.set(profile.id, profile);
  }

  const included = new Map<string, ProductEvidence[]>();
  const excluded = new Map<string, ProductEvidence[]>();
  for (const row of product.evidence) {
    const isIncluded = row.inclusion === 'INCLUDED';
    const id = isIncluded ? row.model.profileId : row.model.canonicalModelId;
    if (id === null) continue;

    const buckets = isIncluded ? included : excluded;
    const bucket = buckets.get(id);
    if (bucket) bucket.push(row);
    else buckets.set(id, [row]);
  }

  return { profiles, included, excluded };
}

// The loader supplies a frozen product with a fresh identity after either
// input file changes. Next's evidence routes share the index within a worker.
const indexes = new WeakMap<ProductVersion, ReturnType<typeof indexEvidence>>();

export function buildIndexedProfileEvidencePayload(
  product: ProductVersion,
  profileId: string,
): ProfileEvidencePayload | null {
  let index = indexes.get(product);
  if (!index) {
    index = indexEvidence(product);
    indexes.set(product, index);
  }

  const profile = index.profiles.get(profileId);
  if (!profile) return null;

  // Let the existing builder define the payload and order over only the
  // matching buckets. Excluded rows belong to every effort of the base model.
  return buildProfileEvidencePayload(
    {
      ...product,
      profiles: [profile],
      evidence: [
        ...(index.included.get(profileId) ?? []),
        ...(index.excluded.get(profile.modelId) ?? []),
      ],
    },
    profileId,
  );
}
