import { Search, X } from 'lucide-react';
import type { CardColumns } from '../hooks/useCardColumns';
import type { SortOption } from '../hooks/useListView';
import { VAULT_QUALITIES, type UseBadgeColors } from '../hooks/useBadgeColors';
import { badgeStyle } from '../utils/color';
import { VAULT_SOURCE_LABEL } from '../utils/vaultFilter';
import type { Facet, FacetOption, ReleaseFilter } from '../utils/listFilters';
import CardScaleControl from './CardScaleControl';
import MultiSelect from './MultiSelect';

const RARITY_TIERS = ['Rare', 'SuperRare', 'Ultimate', 'Spotlight', 'Unknown'];

interface VariantsFilterBarProps {
  /** Entries of each menu, with their numbers for the current filters. */
  options: Record<Facet, FacetOption[]>;
  releaseFilter: ReleaseFilter;
  showReleaseFilter: boolean;
  onReleaseFilterChange: (v: ReleaseFilter) => void;
  searchQuery: string;
  onSearchQueryChange: (v: string) => void;
  characterFilter: string[];
  onCharacterFilterChange: (v: string[]) => void;
  artistFilter: string[];
  onArtistFilterChange: (v: string[]) => void;
  themeFilter: string[];
  onThemeFilterChange: (v: string[]) => void;
  sourceFilter: string[];
  onSourceFilterChange: (v: string[]) => void;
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
  options,
  releaseFilter,
  showReleaseFilter,
  onReleaseFilterChange,
  searchQuery,
  onSearchQueryChange,
  characterFilter,
  onCharacterFilterChange,
  artistFilter,
  onArtistFilterChange,
  themeFilter,
  onThemeFilterChange,
  sourceFilter,
  onSourceFilterChange,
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
            <label htmlFor="list-search">Search variant or card</label>
            <div className="search-bar">
              <Search size={16} />
              <input
                id="list-search"
                type="text"
                placeholder="Search..."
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
              options={options.character}
              onChange={onCharacterFilterChange}
            />
          </div>

          <div className="filter-field">
            <label>Artist</label>
            <MultiSelect
              label="Artist"
              allLabel="All artists"
              values={artistFilter}
              options={options.artist}
              onChange={onArtistFilterChange}
            />
          </div>

          <div className="filter-field">
            <label>Theme</label>
            <MultiSelect
              label="Theme"
              allLabel="All themes"
              values={themeFilter}
              options={options.theme}
              onChange={onThemeFilterChange}
            />
          </div>

          <div className="filter-field">
            <label>Source</label>
            <MultiSelect
              label="Source"
              allLabel="All sources"
              values={sourceFilter}
              options={options.source}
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
              options={RARITY_TIERS.flatMap((t) => options.rarity.filter((o) => o.value === t))}
              onChange={onRarityFilterChange}
            />
          </div>

          <div className="filter-field">
            <label htmlFor="list-sort">Sort by</label>
            <select id="list-sort" value={sortBy} onChange={(e) => onSortByChange(e.target.value as SortOption)}>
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
            {showReleaseFilter && (
              <div className="rarity-chips" role="group" aria-label="Release status">
                {(['all', 'released', 'unreleased'] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    className={`rarity-chip release-chip ${releaseFilter === value ? 'active' : ''}`}
                    aria-pressed={releaseFilter === value}
                    onClick={() => onReleaseFilterChange(value)}
                  >
                    {value[0].toUpperCase() + value.slice(1)}
                  </button>
                ))}
              </div>
            )}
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
