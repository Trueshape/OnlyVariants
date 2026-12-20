import { describe, expect, it } from 'vitest';
import { compareByRelease } from './releaseSort';

const out = (id: string, releaseDate?: string) => ({ id, releaseStatus: 'released', releaseDate });
const soon = (id: string, releaseDate?: string) => ({ id, releaseStatus: 'unreleased', releaseDate });
const cards = [
  soon('undated'),
  soon('far', '2027-03-01'),
  out('old', '2024-01-01'),
  soon('near', '2027-01-01'),
  out('recent', '2026-01-01'),
];
const order = (newest: boolean) =>
  [...cards].sort((a, b) => compareByRelease(a, b, newest)).map((c) => c.id);

describe('compareByRelease', () => {
  it('lists released cards first, then upcoming ones nearest first for "newest"', () => {
    expect(order(true)).toEqual(['recent', 'old', 'near', 'far', 'undated']);
  });

  it('reverses both groups for "oldest", keeping unknown dates last', () => {
    expect(order(false)).toEqual(['old', 'recent', 'far', 'near', 'undated']);
  });
});
