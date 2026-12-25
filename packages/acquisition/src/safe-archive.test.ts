import AdmZip from 'adm-zip';
import { describe, expect, it } from 'vitest';
import { AcquisitionArchive } from './safe-archive.js';

function archive(...texts: string[]): Buffer {
  const zip = new AdmZip();
  texts.forEach((text, i) => zip.addFile(`${i}.csv`, Buffer.from(text)));
  return zip.toBuffer();
}

describe('bounded archive reader', () => {
  it('reads ordinary CSV entries and handles absent files', () => {
    const zip = new AcquisitionArchive(archive('model,score\na,42', 'b,9'));
    expect(zip.names()).toEqual(['0.csv', '1.csv']);
    expect(zip.text('0.csv')).toBe('model,score\na,42');
    expect(zip.text('missing.csv')).toBeUndefined();
  });

  it.each([
    ['input bytes', { archiveBytes: 1 }, /byte limit/],
    ['entry count', { archiveEntries: 1 }, /entry limit/],
    ['declared entry size', { entryBytes: 2 }, /expansion/],
    ['declared total size', { expandedBytes: 5 }, /expansion/],
  ])('rejects excessive %s before expanding', (_limit, limits, message) => {
    const bytes = archive('abc', 'def');
    expect(() => new AcquisitionArchive(bytes, limits)).toThrow(message);
  });
});
