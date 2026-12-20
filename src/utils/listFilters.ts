import type { Variant } from '../types/variant';
import { matchesFilters, type CustomFilter } from './summaryFilters';
import { VAULT_SOURCE_LABEL } from './vaultFilter';

export type Facet = 'character' | 'artist' | 'theme' | 'source' | 'rarity';

/** The filter bar's choices; an empty list means no choice. */
export interface ListFilters {
  search: string;
  character: string[];
  artist: string[];
  theme: string[];
  source: string[];
  rarity: string[];
  vaultQuality: string;
  release: ReleaseFilter;
  custom?: Pick<CustomFilter, 'filters'>;
  inList: (listKey: string, id: string) => boolean;
}

export type ReleaseFilter = 'all' | 'released' | 'unreleased';

export interface FacetOption {
  value: string;
  hint: string;
}

/** The values a card has in one menu. */
const VALUES: Record<Facet, (v: Variant) => string[]> = {
  character: (v) => [v.cardName],
  artist: (v) => [...new Set(v.artName?.split(',').map((n) => n.trim()).filter(Boolean))],
  theme: (v) => (v.variantName && v.variantName !== 'Unknown Variant' ? [v.variantName] : []),
  source: (v) => [...(v.source ? [v.source] : []), ...(v.vaultQuality ? [VAULT_SOURCE_LABEL] : [])],
  rarity: (v) => [v.rarity || 'Unknown'],
};

/** The cards passing every filter; `skip` leaves one menu's own choice out. */
export function applyListFilters(cards: Variant[], f: ListFilters, skip?: Facet): Variant[] {
  const facets = (Object.keys(VALUES) as Facet[]).filter(
    (k) => k !== skip && k !== 'source' && f[k].length
  );
  const sources = skip === 'source' ? [] : f.source;
  const q = f.search.toLowerCase();
  return cards.filter(
    (v) =>
      // 'Unreleased' covers the unknown dates too, like the Unreleased tab.
      (f.release === 'all' || (v.releaseStatus === 'released') === (f.release === 'released')) &&
      facets.every((k) => VALUES[k](v).some((x) => f[k].includes(x))) &&
      (!sources.length || VALUES.source(v).some((x) => sources.includes(x))) &&
      // The quality narrows only the Vault cards, not those of the other chosen sources.
      (skip === 'source' ||
        f.vaultQuality === 'all' ||
        v.vaultQuality === f.vaultQuality ||
        (!!v.source && f.source.includes(v.source))) &&
      (!f.custom || matchesFilters(v, f.custom.filters, f.inList)) &&
      (!q || [v.cardName, v.variantName, v.artName].some((s) => s?.toLowerCase().includes(q)))
  );
}

/**
 * The entries of one menu: every value some card still has with the other
 * filters, plus the chosen ones. With `ownedIds` the number is owned/released,
 * without it just how many cards there are.
 */
export function facetOptions(
  cards: Variant[],
  f: ListFilters,
  facet: Facet,
  ownedIds?: Set<string>
): FacetOption[] {
  const counts = new Map<string, { cards: number; released: number; owned: number }>();
  for (const value of f[facet]) counts.set(value, { cards: 0, released: 0, owned: 0 });
  for (const v of applyListFilters(cards, f, facet)) {
    for (const value of VALUES[facet](v)) {
      const c = counts.get(value) ?? { cards: 0, released: 0, owned: 0 };
      c.cards += 1;
      // Cards that aren't out yet can't be owned, so they don't count there.
      if (v.releaseStatus === 'released') {
        c.released += 1;
        if (ownedIds?.has(v.id)) c.owned += 1;
      }
      counts.set(value, c);
    }
  }
  return [...counts]
    .sort(([a], [b]) => Number(a === VAULT_SOURCE_LABEL) - Number(b === VAULT_SOURCE_LABEL) || a.localeCompare(b))
    .map(([value, c]) => ({ value, hint: ownedIds ? `${c.owned}/${c.released}` : String(c.cards) }));
}
