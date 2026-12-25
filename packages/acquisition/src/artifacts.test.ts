import { tmpdir } from 'node:os';

import { describe, expect, it } from 'vitest';

import {
  buildArtifactRecord,
  verifyArtifactRecord,
  writeContentAddressedArtifact,
} from './index.js';

describe('content-addressed artifacts', () => {
  it('rejects evidence whose stored bytes no longer match its hash', async () => {
    const record = buildArtifactRecord(
      Buffer.from('evidence'),
      'application/json',
      'artifacts/aa/bad.json',
    );

    expect(() => verifyArtifactRecord(record, Buffer.from('changed'))).toThrow(
      'hash',
    );
  });

  it('rejects an unsupported media type', async () => {
    await expect(
      writeContentAddressedArtifact(
        tmpdir(),
        Buffer.from('evidence'),
        'text/unknown',
      ),
    ).rejects.toThrow('media type');
  });
});
