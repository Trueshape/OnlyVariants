import type { ReleaseFilter } from '../utils/listFilters';
import { useEffect, useState } from 'react';
import type { SummaryFilters } from '../utils/summaryFilters';

export type SortOption =
  | 'name-asc'
  | 'name-desc'
  | 'date-newest'
  | 'date-oldest'
  | 'rarity'
  | 'price'
  | 'date-added'
  | 'date-added-oldest';

// The active tab + all filter/sort choices, persisted so reopening the app
// lands you back where you were.
const VIEW_KEY = 'marvelSnapListView';
// sessionStorage: has Owned already been auto-sorted in this session?
const OWNED_SORTED_KEY = 'marvelSnapOwnedAutoSorted';

interface SavedView {
  activeTabId?: string;
  searchQuery?: string;
  characterFilter?: string | string[];
  artistFilter?: string | string[];
  themeFilter?: string | string[];
  sourceFilter?: string | string[];
  rarityFilter?: string | string[];
  vaultQualityFilter?: string;
  sortBy?: SortOption;
  customFilter?: SummaryFilters['customFilter'];
  releaseFilter?: ReleaseFilter;
}

// A stored choice as a list. Older versions and Summary bars write one name,
// or 'all' for none.
const chosen = (v: string | string[] = []) => [v].flat().filter((x) => x !== 'all');

function loadView(): SavedView {
  try {
    return JSON.parse(localStorage.getItem(VIEW_KEY) || '{}') as SavedView;
  } catch {
    return {};
  }
}

export interface UseListView {
  searchQuery: string;
  setSearchQuery: (v: string) => void;
  characterFilter: string[];
  setCharacterFilter: (v: string[]) => void;
  artistFilter: string[];
  setArtistFilter: (v: string[]) => void;
  themeFilter: string[];
  setThemeFilter: (v: string[]) => void;
  /** The chosen values of each filter; none means all. */
  sourceFilter: string[];
  setSourceFilter: (v: string[]) => void;
  rarityFilter: string[];
  setRarityFilter: (v: string[]) => void;
  vaultQualityFilter: string;
  setVaultQualityFilter: (v: string) => void;
  sortBy: SortOption;
  setSortBy: (v: SortOption) => void;
  releaseFilter: ReleaseFilter;
  showReleaseFilter: boolean;
  setReleaseFilter: (v: ReleaseFilter) => void;
  /** A named filter opened from the Summary page. */
  customFilter: SummaryFilters['customFilter'];
  clearCustomFilter: () => void;
  hasActiveFilters: boolean;
  clearFilters: () => void;
}

/**
 * Filter/sort state for the main list, persisted to localStorage.
 * `activeTabId` is owned by App (so the nav logo can jump tabs directly)
 * but is saved alongside this state, so it's taken as a param rather than
 * managed here.
 */
export function useListView(activeTabId: string): UseListView {
  const [saved] = useState(loadView);
  const [searchQuery, setSearchQuery] = useState(saved.searchQuery ?? '');
  const [characterFilter, setCharacterFilter] = useState(() => chosen(saved.characterFilter));
  const [artistFilter, setArtistFilter] = useState(() => chosen(saved.artistFilter));
  const [themeFilter, setThemeFilter] = useState(() => chosen(saved.themeFilter));
  const [sourceFilter, setSourceFilter] = useState(() => chosen(saved.sourceFilter));
  const [rarityFilter, setRarityFilter] = useState(() => chosen(saved.rarityFilter));
  const [vaultQualityFilter, setVaultQualityFilter] = useState(saved.vaultQualityFilter ?? 'all');
  const [customFilter, setCustomFilter] = useState(saved.customFilter);
  const [releaseFilter, setReleaseFilter] = useState<ReleaseFilter>(saved.releaseFilter ?? 'all');
  const [sortByRaw, setSortBy] = useState<SortOption>(saved.sortBy ?? 'name-asc');
  // Whether this session has already defaulted the Owned tab's sort once.
  // Plain state (not a ref) so the adjustment below stays a pure part of
  // rendering rather than a mutation hidden inside it - see "Adjusting
  // state when a prop changes" in the React docs for this pattern.
  const [hasAutoSortedOwned, setHasAutoSortedOwned] = useState(
    () => sessionStorage.getItem(OWNED_SORTED_KEY) === '1'
  );
  useEffect(() => {
    if (hasAutoSortedOwned) sessionStorage.setItem(OWNED_SORTED_KEY, '1');
  }, [hasAutoSortedOwned]);

  // The first time this session the Owned tab is opened, it should already
  // read "most recently acquired first", regardless of whatever sort was
  // last used or saved - after that, the user's own choice (including
  // picking that same sort again, or switching away from it) is left alone
  // for the rest of the session.
  const isFirstOwnedVisitThisSession = activeTabId === 'owned' && !hasAutoSortedOwned;
  if (isFirstOwnedVisitThisSession) {
    setHasAutoSortedOwned(true);
    if (sortByRaw !== 'date-added') setSortBy('date-added');
  }

  // The acquisition-date sort options only make sense - and only appear in
  // the "Sort by" dropdown at all - on the Owned tab. Derived rather than
  // synced back with an effect, so leaving that tab can't leave the grid
  // sorted by a criterion the dropdown no longer even offers (it'd fall
  // back to showing "Card Name (A-Z)" with a different order actually
  // applied) - and switching back to Owned still remembers the choice.
  const sortBy: SortOption = isFirstOwnedVisitThisSession
    ? 'date-added'
    : activeTabId !== 'owned' && (sortByRaw === 'date-added' || sortByRaw === 'date-added-oldest')
      ? 'name-asc'
      : sortByRaw;

  useEffect(() => {
    const view: SavedView = {
      activeTabId,
      searchQuery,
      characterFilter,
      artistFilter,
      themeFilter,
      sourceFilter,
      rarityFilter,
      vaultQualityFilter,
      sortBy: sortByRaw,
      customFilter,
      releaseFilter,
    };
    try {
      localStorage.setItem(VIEW_KEY, JSON.stringify(view));
    } catch {
      // ignore write failures
    }
  }, [
    activeTabId,
    searchQuery,
    characterFilter,
    artistFilter,
    themeFilter,
    sourceFilter,
    rarityFilter,
    vaultQualityFilter,
    sortByRaw,
    customFilter,
    releaseFilter,
  ]);

  // In Owned everything is out and in Unreleased nothing is: no buttons there,
  // and a choice made elsewhere doesn't apply.
  const showReleaseFilter = activeTabId !== 'owned' && activeTabId !== 'unreleased';
  const release = showReleaseFilter ? releaseFilter : 'all';

  const hasActiveFilters =
    characterFilter.length > 0 ||
    artistFilter.length > 0 ||
    themeFilter.length > 0 ||
    sourceFilter.length > 0 ||
    rarityFilter.length > 0 ||
    vaultQualityFilter !== 'all' ||
    !!searchQuery ||
    !!customFilter ||
    release !== 'all';

  const clearFilters = () => {
    setSearchQuery('');
    setCharacterFilter([]);
    setArtistFilter([]);
    setThemeFilter([]);
    setSourceFilter([]);
    setRarityFilter([]);
    setVaultQualityFilter('all');
    setCustomFilter(undefined);
    setReleaseFilter('all');
  };

  return {
    searchQuery,
    setSearchQuery,
    characterFilter,
    setCharacterFilter,
    artistFilter,
    setArtistFilter,
    themeFilter,
    setThemeFilter,
    sourceFilter,
    setSourceFilter,
    rarityFilter,
    setRarityFilter,
    vaultQualityFilter,
    setVaultQualityFilter,
    sortBy,
    setSortBy,
    releaseFilter: release,
    showReleaseFilter,
    setReleaseFilter,
    customFilter,
    clearCustomFilter: () => setCustomFilter(undefined),
    hasActiveFilters,
    clearFilters,
  };
}
