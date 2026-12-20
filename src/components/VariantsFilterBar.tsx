import { Search, X } from 'lucide-react';
import type { CardColumns } from '../hooks/useCardColumns';
import type { SortOption } from '../hooks/useListView';
import { VAULT_QUALITIES, type UseBadgeColors } from '../hooks/useBadgeColors';
import { badgeStyle } from '../utils/color';
import { VAULT_SOURCE_LABEL } from '../utils/vaultFilter';
import CardScaleControl from './CardScaleControl';
import MultiSelect from './MultiSelect';

const RARITY_TIERS = ['Rare', 'SuperRare', 'Ultimate', 'Spotlight', 'Unknown'];

// "owned/total", as shown next to a character or artist.
const share = (count?: { owned: number; total: number }) => `${count?.owned ?? 0}/${count?.total ?? 0}`;

interface VariantsFilterBarProps {
  searchQuery: string;
  onSearchQueryChange: (v: string) => void;
  characterFilter: string[];
  onCharacterFilterChange: (v: string[]) => void;
  characterOptions: string[];
  /** Owned and total variants of each character. */
  characterCounts: Map<string, { owned: number; total: number }>;
  artistFilter: string[];
  onArtistFilterChange: (v: string[]) => void;
  artistOptions: string[];
  /** Owned and total variants of each artist. */
  artistCounts: Map<string, { owned: number; total: number }>;
  themeFilter: string[];
  onThemeFilterChange: (v: string[]) => void;
  themeOptions: string[];
  sourceFilter: string[];
  onSourceFilterChange: (v: string[]) => void;
  sourceOptions: string[];
  rarityFilter: string[];
  onRarityFilterChange: (v: string[]) => void;
  vaultQualityFilter: string;
  onVaultQualityFilterChange: (v: string) => void;
  sortBy: SortOption;
  onSortByChange: (v: SortOption) => void;
  isOwnedTab: boolean;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
  filteredCount: number;
  /** Among the filtered cards that are out: how many there are and are owned. */
  filteredOwnership: { owned: number; released: number };
  activeTabTotal: number;
  cardColumns: CardColumns;
  badgeColors: UseBadgeColors;
}

export default function VariantsFilterBar({
  searchQuery,
  onSearchQueryChange,
  characterFilter,
  onCharacterFilterChange,
  characterOptions,
  characterCounts,
  artistFilter,
  onArtistFilterChange,
  artistOptions,
  artistCounts,
  themeFilter,
  onThemeFilterChange,
  themeOptions,
  sourceFilter,
  onSourceFilterChange,
  sourceOptions,
  rarityFilter,
  onRarityFilterChange,
  vaultQualityFilter,
  onVaultQualityFilterChange,
  sortBy,
  onSortByChange,
  isOwnedTab,
  hasActiveFilters,
  onClearFilters,
  filteredCount,
  filteredOwnership,
  activeTabTotal,
  cardColumns,
  badgeColors,
}: VariantsFilterBarProps) {
  return (
    <>
      <div className="filter-bar">
        <div className="filter-bar-grid">
          <div className="filter-field filter-search">
            <label>Search variant or card</label>
            <div className="search-bar">
              <Search size={16} />
              <input
                type="text"
                placeholder="e.g. Spider-Man, Dan Hipp..."
                value={searchQuery}
                onChange={(e) => onSearchQueryChange(e.target.value)}
                className="search-input"
              />
              {searchQuery && (
                <button
                  type="button"
                  className="search-clear"
                  onClick={() => onSearchQueryChange('')}
                  title="Clear search"
                  aria-label="Clear search"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          </div>

          <div className="filter-field">
            <label>Character</label>
            <MultiSelect
              label="Character"
              allLabel="All characters"
              values={characterFilter}
              options={characterOptions.map((name) => ({ value: name, hint: share(characterCounts.get(name)) }))}
              onChange={onCharacterFilterChange}
            />
          </div>

          <div className="filter-field">
            <label>Artist</label>
            <MultiSelect
              label="Artist"
              allLabel="All artists"
              values={artistFilter}
              options={artistOptions.map((name) => ({ value: name, hint: share(artistCounts.get(name)) }))}
              onChange={onArtistFilterChange}
            />
          </div>

          <div className="filter-field">
            <label>Theme</label>
            <MultiSelect
              label="Theme"
              allLabel="All themes"
              values={themeFilter}
              options={themeOptions.map((name) => ({ value: name }))}
              onChange={onThemeFilterChange}
            />
          </div>

          <div className="filter-field">
            <label>Source</label>
            <MultiSelect
              label="Source"
              allLabel="All sources"
              values={sourceFilter}
              options={sourceOptions.map((name) => ({ value: name }))}
              onChange={(values) => {
                onSourceFilterChange(values);
                if (!values.includes(VAULT_SOURCE_LABEL)) onVaultQualityFilterChange('all');
              }}
            />
          </div>

          <div className="filter-field">
            <label>Rarity</label>
            <MultiSelect
              label="Rarity"
              allLabel="All rarities"
              values={rarityFilter}
              options={RARITY_TIERS.map((name) => ({ value: name }))}
              onChange={onRarityFilterChange}
            />
          </div>

          <div className="filter-field">
            <label>Sort by</label>
            <select value={sortBy} onChange={(e) => onSortByChange(e.target.value as SortOption)}>
              <option value="name-asc">Card Name (A-Z)</option>
              <option value="name-desc">Card Name (Z-A)</option>
              <option value="date-newest">Release Date (newest)</option>
              <option value="date-oldest">Release Date (oldest)</option>
              <option value="rarity">Rarity</option>
              <option value="price">Price</option>
              {isOwnedTab && (
                <>
                  <option value="date-added">Acquisition Date (newest)</option>
                  <option value="date-added-oldest">Acquisition Date (oldest)</option>
                </>
              )}
            </select>
          </div>
        </div>

        <div className="rarity-filter-row-inline">
          <div className="rarity-row-content">
            {filteredOwnership.released > 0 && (
              <div className="owned-share">
                You own <strong>{Math.round((filteredOwnership.owned / filteredOwnership.released) * 100)}%</strong> of
                these cards ({filteredOwnership.owned} of {filteredOwnership.released})
              </div>
            )}
            <div className="results-count results-count-full">
              {hasActiveFilters && (
                <button className="clear-filters" onClick={onClearFilters} title="Clear all filters">
                  <X size={14} />
                  Clear filters
                </button>
              )}
              Showing: <strong>{filteredCount}</strong> of {activeTabTotal}
            </div>
            <CardScaleControl cardColumns={cardColumns} />
          </div>
        </div>
      </div>

      {sourceFilter.includes(VAULT_SOURCE_LABEL) && (
        <div className="rarity-filter-row">
          <span className="rarity-filter-label">Filter by Vault quality</span>
          <div className="rarity-chips">
            <button
              className={`rarity-chip vault-chip ${vaultQualityFilter === 'all' ? 'active' : ''}`}
              onClick={() => onVaultQualityFilterChange('all')}
            >
              All
            </button>
            {VAULT_QUALITIES.map((tier) => (
              <button
                key={tier}
                className="rarity-chip"
                style={
                  vaultQualityFilter === tier
                    ? badgeStyle(badgeColors.get(`vault:${tier}`), 0.35, 1)
                    : { color: badgeColors.get(`vault:${tier}`) }
                }
                onClick={() => onVaultQualityFilterChange(tier)}
              >
                {tier}
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
