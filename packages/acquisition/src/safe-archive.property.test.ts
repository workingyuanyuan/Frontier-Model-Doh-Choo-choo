// Regression properties for the bounded ZIP reader. Each property names the
// fix commit it guards; docs/testing/regression-properties.md maps every fix.
import type * as Zlib from 'node:zlib';
import { crc32 } from 'node:zlib';

import AdmZip from 'adm-zip';
import fc from 'fast-check';
import { describe, expect, it, vi } from 'vitest';

import { AcquisitionArchive } from './safe-archive.js';

// Record every inflation the reader performs, so the property can bound the
// bytes actually expanded rather than only the text returned.
const inflated = vi.hoisted(() => [] as number[]);
vi.mock('node:zlib', async (importOriginal) => {
  const zlib = await importOriginal<typeof Zlib>();
  return {
    ...zlib,
    inflateRawSync: (...args: Parameters<typeof zlib.inflateRawSync>) => {
      const output = zlib.inflateRawSync(...args);
      inflated.push(output.length);
      return output;
    },
  };
});

type Field = 'localSize' | 'centralSize' | 'localCrc' | 'centralCrc';

interface Case {
  /** Entry contents: one letter repeated, so the data compresses well. */
  entries: { letter: string; length: number }[];
  /** Header fields overwritten after zipping, to forge sizes and CRCs. */
  forgeries: { entry: number; field: Field; value: number }[];
  limits: { archiveEntries: number; entryBytes: number; expandedBytes: number };
  /** Entry indices read in order; repeats are allowed. */
  reads: number[];
}

const LOCAL = 0x04034b50;
const CENTRAL = 0x02014b50;

/** Offsets of each local and central header, in entry order. */
const headerOffsets = (bytes: Buffer, signature: number): number[] => {
  const offsets: number[] = [];
  for (let offset = 0; offset + 4 <= bytes.length; offset++)
    if (bytes.readUInt32LE(offset) === signature) offsets.push(offset);
  return offsets;
};

const build = ({ entries, forgeries }: Case) => {
  const zip = new AdmZip();
  const texts = entries.map(({ letter, length }) => letter.repeat(length));
  texts.forEach((text, index) =>
    zip.addFile(`${index}.csv`, Buffer.from(text)),
  );
  const bytes = zip.toBuffer();
  const local = headerOffsets(bytes, LOCAL);
  const central = headerOffsets(bytes, CENTRAL);
  for (const { entry, field, value } of forgeries) {
    const at = entry % entries.length;
    const offset = {
      localSize: local[at]! + 22,
      centralSize: central[at]! + 24,
      localCrc: local[at]! + 14,
      centralCrc: central[at]! + 16,
    }[field];
    bytes.writeUInt32LE(value >>> 0, offset);
  }
  // What the central directory now claims for each entry.
  const declared = central.map((offset) => ({
    crc: bytes.readUInt32LE(offset + 16),
    size: bytes.readUInt32LE(offset + 24),
  }));
  return { bytes, texts, declared };
};

const caseArbitrary: fc.Arbitrary<Case> = fc.record({
  entries: fc.array(
    fc.record({
      letter: fc.constantFrom('a', 'b', 'd', 'z'),
      length: fc.integer({ min: 0, max: 20_000 }),
    }),
    { minLength: 1, maxLength: 4 },
  ),
  forgeries: fc.array(
    fc.record({
      entry: fc.nat({ max: 3 }),
      field: fc.constantFrom<Field>(
        'localSize',
        'centralSize',
        'localCrc',
        'centralCrc',
      ),
      value: fc.oneof(
        fc.integer({ min: 0, max: 64 }),
        fc.integer({ min: 0, max: 0xffffffff }),
      ),
    }),
    { maxLength: 3 },
  ),
  limits: fc.record({
    archiveEntries: fc.integer({ min: 1, max: 5 }),
    entryBytes: fc.integer({ min: 1, max: 25_000 }),
    expandedBytes: fc.integer({ min: 1, max: 50_000 }),
  }),
  reads: fc.array(fc.nat({ max: 3 }), { minLength: 1, maxLength: 8 }),
});

describe('AcquisitionArchive properties', () => {
  it('never inflates or returns more than the entry and total limits, and returns only content whose size and CRC match (fix 5261df4-b)', () => {
    fc.assert(
      fc.property(caseArbitrary, (input) => {
        const { bytes, texts, declared } = build(input);
        const { limits } = input;
        inflated.length = 0;
        let archive: AcquisitionArchive;
        try {
          archive = new AcquisitionArchive(bytes, limits);
        } catch {
          // Refusing the archive up front is always within the limits.
          expect(inflated).toEqual([]);
          return;
        }
        let returned = 0;
        for (const read of input.reads) {
          const index = read % texts.length;
          let text: string | undefined;
          try {
            text = archive.text(`${index}.csv`);
          } catch {
            continue;
          }
          // Whatever headers claimed, only the genuine content comes back,
          // and only when it has exactly the declared size and CRC.
          expect(text).toBe(texts[index]);
          expect(Buffer.byteLength(text!)).toBe(declared[index]!.size);
          expect(crc32(text!)).toBe(declared[index]!.crc);
          expect(text!.length).toBeLessThanOrEqual(limits.entryBytes);
          returned += text!.length;
        }
        expect(returned).toBeLessThanOrEqual(limits.expandedBytes);
        inflated.forEach((size) =>
          expect(size).toBeLessThanOrEqual(limits.entryBytes),
        );
        expect(
          inflated.reduce((sum, size) => sum + size, 0),
        ).toBeLessThanOrEqual(limits.expandedBytes);
      }),
      {
        // Size headers that lie, read under a small entry limit; and a
        // second read that the first already used the budget for.
        examples: [
          [
            {
              entries: [{ letter: 'a', length: 1024 * 1024 }],
              forgeries: [
                { entry: 0, field: 'localSize', value: 1 },
                { entry: 0, field: 'centralSize', value: 1 },
              ],
              limits: {
                archiveEntries: 5,
                entryBytes: 128,
                expandedBytes: 50_000,
              },
              reads: [0],
            },
          ],
          [
            {
              entries: [{ letter: 'a', length: 3 }],
              forgeries: [],
              limits: { archiveEntries: 5, entryBytes: 128, expandedBytes: 3 },
              reads: [0, 0],
            },
          ],
          [
            {
              entries: [{ letter: 'd', length: 4 }],
              forgeries: [{ entry: 0, field: 'centralCrc', value: 0 }],
              limits: {
                archiveEntries: 5,
                entryBytes: 128,
                expandedBytes: 50_000,
              },
              reads: [0],
            },
          ],
        ],
      },
    );
  });
});
