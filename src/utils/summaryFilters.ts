import type { Variant } from '../types/variant';
import { VAULT_SOURCE_LABEL } from './vaultFilter';

/** One value or several: a card needs to match any one of them. */
type Values = string | string[];

/** What a user-defined bar asks for; the different filters must all match. */
export interface FilterRules {
  searchQuery?: string;
  characterFilter?: Values;
  artistFilter?: Values;
  themeFilter?: Values;
  sourceFilter?: Values;
  rarityFilter?: Values;
  vaultQualityFilter?: Values;
  /** listKey of the user's lists. */
  listFilter?: Values;
}

/** What clicking a bar writes into the list's saved view. */
export interface SummaryFilters {
  sourceFilter?: string;
  rarityFilter?: string;
  vaultQualityFilter?: string;
  customFilter?: { name: string; filters: FilterRules };
}

/** A bar the user defined and named. */
export interface CustomFilter {
  id: string;
  name: string;
  filters: FilterRules;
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

export const toValues = (v?: Values): string[] => (v === undefined ? [] : Array.isArray(v) ? v : [v]);

/** Whether a card passes every filter set. `inList` looks up the user's lists. */
export function matchesFilters(
  v: Variant,
  f: FilterRules,
  inList: (listKey: string, id: string) => boolean
): boolean {
  const any = (values: Values | undefined, match: (value: string) => boolean) => {
    const list = toValues(values);
    return list.length === 0 || list.some(match);
  };
  const q = f.searchQuery?.toLowerCase();
  return (
    any(f.characterFilter, (x) => v.cardName === x) &&
    any(f.artistFilter, (x) => !!v.artName?.split(',').map((n) => n.trim()).includes(x)) &&
    any(f.themeFilter, (x) => v.variantName === x) &&
    any(f.sourceFilter, (x) => (x === VAULT_SOURCE_LABEL ? !!v.vaultQuality : v.source === x)) &&
    any(f.rarityFilter, (x) => (v.rarity || 'Unknown') === x) &&
    any(f.vaultQualityFilter, (x) => v.vaultQuality === x) &&
    any(f.listFilter, (key) => inList(key, v.id)) &&
    (!q || [v.cardName, v.variantName, v.artName].some((s) => s?.toLowerCase().includes(q)))
  );
}
