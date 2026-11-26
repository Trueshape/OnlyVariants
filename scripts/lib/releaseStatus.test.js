import { describe, expect, it } from 'vitest';
import { releasePastDated } from './releaseStatus.js';

const NOW = Date.parse('2026-11-26T20:00:00Z');

describe('releasePastDated', () => {
  it('releases only the variants whose date has passed', () => {
    const variants = [
      { id: 'past', releaseStatus: 'unreleased', releaseDate: '2026-11-24T19:00:00.000Z' },
      { id: 'future', releaseStatus: 'unreleased', releaseDate: '2026-12-01T19:00:00.000Z' },
      { id: 'undated', releaseStatus: 'unknown' },
    ];
    expect(releasePastDated(variants, NOW)).toBe(1);
    expect(variants.map((v) => v.releaseStatus)).toEqual(['released', 'unreleased', 'unknown']);
  });
});
