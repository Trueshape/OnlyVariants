import { describe, expect, it } from 'vitest';
import { facetOptions, type ListFilters } from './listFilters';
import type { Variant } from '../types/variant';

const card = (id: string, cardName: string, artName: string, source: string): Variant => ({
  id,
  cardName,
  variantName: 'Theme',
  releaseStatus: 'released',
  addedDate: '2026-01-01',
  artName,
  source,
});

const cards = [card('a', 'Ajax', 'Hipp', 'Bundle'), card('b', 'Ajax', 'Lee', 'Promo'), card('c', 'Aero', 'Hipp', 'Promo')];

const filters = (over: Partial<ListFilters> = {}): ListFilters => ({
  search: '',
  character: [],
  artist: [],
  theme: [],
  source: [],
  rarity: [],
  vaultQuality: 'all',
  release: 'all',
  inList: () => false,
  ...over,
});

describe('facetOptions', () => {
  it('counts with the other menus applied, not its own', () => {
    const f = filters({ character: ['Ajax'] });
    expect(facetOptions(cards, f, 'artist', new Set(['a']))).toEqual([
      { value: 'Hipp', hint: '1/1' },
      { value: 'Lee', hint: '0/1' },
    ]);
    expect(facetOptions(cards, f, 'character', new Set(['a'])).map((o) => o.value)).toEqual(['Aero', 'Ajax']);
  });

  it('counts only the chosen release status', () => {
    const soon: Variant = { ...card('d', 'Aero', 'Kim', 'Promo'), releaseStatus: 'unknown' };
    expect(facetOptions([...cards, soon], filters({ release: 'unreleased' }), 'artist')).toEqual([
      { value: 'Kim', hint: '1' },
    ]);
  });

  it('drops values with no card left, keeps chosen ones and can show a plain count', () => {
    const f = filters({ character: ['Aero'], artist: ['Lee'] });
    expect(facetOptions(cards, f, 'source')).toEqual([]);
    expect(facetOptions(cards, f, 'artist')).toEqual([
      { value: 'Hipp', hint: '1' },
      { value: 'Lee', hint: '0' },
    ]);
  });
});
