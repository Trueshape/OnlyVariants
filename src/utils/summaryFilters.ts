import type { Variant } from '../types/variant';
import { VAULT_SOURCE_LABEL } from './vaultFilter';

/** The list filters a bar stands for. */
export interface SummaryFilters {
  searchQuery?: string;
  characterFilter?: string;
  artistFilter?: string;
  themeFilter?: string;
  sourceFilter?: string;
  rarityFilter?: string;
  vaultQualityFilter?: string;
}

/** A bar the user defined and named. */
export interface CustomFilter {
  id: string;
  name: string;
  filters: SummaryFilters;
}

const KEY = 'marvelSnapSummaryFilters';

export function loadCustomFilters(): CustomFilter[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(saved) ? (saved as CustomFilter[]) : [];
  } catch {
    return [];
  }
}

export function saveCustomFilters(list: CustomFilter[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // ignore storage failures
  }
}

/** Whether a card passes every filter set, the same way the list applies them. */
export function matchesFilters(v: Variant, f: SummaryFilters): boolean {
  const q = f.searchQuery?.toLowerCase();
  return (
    (!f.characterFilter || v.cardName === f.characterFilter) &&
    (!f.artistFilter || !!v.artName?.split(',').map((n) => n.trim()).includes(f.artistFilter)) &&
    (!f.themeFilter || v.variantName === f.themeFilter) &&
    (!f.sourceFilter ||
      (f.sourceFilter === VAULT_SOURCE_LABEL ? !!v.vaultQuality : v.source === f.sourceFilter)) &&
    (!f.rarityFilter || (v.rarity || 'Unknown') === f.rarityFilter) &&
    (!f.vaultQualityFilter || v.vaultQuality === f.vaultQualityFilter) &&
    (!q || [v.cardName, v.variantName, v.artName].some((s) => s?.toLowerCase().includes(q)))
  );
}
