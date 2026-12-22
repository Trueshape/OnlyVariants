import { useCallback, useEffect, useMemo, useRef } from 'react';
import type { Variant } from '../types/variant';
import type { UseTabs, TabDef } from '../hooks/useTabs';
import { useCardConfig } from '../hooks/useCardConfig';
import { useListView } from '../hooks/useListView';
import TabBar from './TabBar';
import VariantCard from './VariantCard';
import VariantsFilterBar from './VariantsFilterBar';
import { compareByPrice } from '../utils/tierPrices';
import { compareByRelease } from '../utils/releaseSort';
import { VAULT_SOURCE_LABEL } from '../utils/vaultFilter';
import { applyListFilters, facetOptions, type Facet, type ListFilters } from '../utils/listFilters';
import LightboxHost from './LightboxHost';
import { openLightbox } from './lightboxStore';
import type { CardColumns } from '../hooks/useCardColumns';
import '../styles/VariantsList.css';

interface VariantsListProps {
  allVariants: Variant[];
  ownedIds: Set<string>;
  acquisitionDates: Record<string, string>;
  tabs: UseTabs;
  /** Delete a tab AND wipe its list data (App wires this up). */
  onDeleteTab: (id: string) => void;
  cardColumns: CardColumns;
  /** Lifted to App so the nav logo can jump straight to a tab (e.g. "wishlist"). */
  activeTabId: string;
  setActiveTabId: (id: string) => void;
}

const RARITY_ORDER: Record<string, number> = {
  Spotlight: 0,
  Ultimate: 1,
  SuperRare: 2,
  Rare: 3,
  Unknown: 4,
};

export default function VariantsList({
  allVariants,
  ownedIds,
  acquisitionDates,
  tabs,
  onDeleteTab,
  cardColumns,
  activeTabId,
  setActiveTabId,
}: VariantsListProps) {
  const { listStore, badgeColors } = useCardConfig();
  const view = useListView(activeTabId);
  const {
    searchQuery,
    characterFilter,
    artistFilter,
    themeFilter,
    sourceFilter,
    rarityFilter,
    vaultQualityFilter,
    sortBy,
    setSourceFilter,
    setVaultQualityFilter,
    customFilter,
    releaseFilter,
  } = view;
  const activeTab: TabDef = tabs.tabs.find((t) => t.id === activeTabId) ?? tabs.tabs[0];

  const ownedVariants = useMemo(
    () => allVariants.filter((v) => ownedIds.has(v.id)),
    [allVariants, ownedIds]
  );

  const unownedVariants = useMemo(
    () => allVariants.filter((v) => !ownedIds.has(v.id)),
    [allVariants, ownedIds]
  );

  // Not out yet: a confirmed future date, or datamined with no date at all.
  const unreleasedVariants = useMemo(
    () =>
      allVariants.filter(
        (v) => v.releaseStatus === 'unreleased' || v.releaseStatus === 'unknown'
      ),
    [allVariants]
  );

  // The set of variant ids in the active tab's list (null for view tabs).
  const activeListIds =
    activeTab.kind === 'view' || !activeTab.listKey
      ? null
      : listStore.list(activeTab.listKey).ids;

  const isOwnedTab = activeTab.id === 'owned';

  // The cards of the tab, before any filter.
  const tabVariants = useMemo(() => {
    if (activeTab.id === 'owned') return ownedVariants;
    if (activeTab.id === 'unowned') return unownedVariants;
    if (activeTab.id === 'unreleased') return unreleasedVariants;
    if (activeTab.id === 'all' || !activeListIds) return allVariants;
    const set = new Set(activeListIds);
    return allVariants.filter((v) => set.has(v.id));
  }, [allVariants, ownedVariants, unownedVariants, unreleasedVariants, activeTab, activeListIds]);

  const filters = useMemo<ListFilters>(
    () => ({
      search: searchQuery,
      character: characterFilter,
      artist: artistFilter,
      theme: themeFilter,
      source: sourceFilter,
      rarity: rarityFilter,
      vaultQuality: vaultQualityFilter,
      custom: customFilter,
      release: releaseFilter,
      inList: (key, id) => listStore.list(key).has(id),
    }),
    [searchQuery, characterFilter, artistFilter, themeFilter, sourceFilter, rarityFilter, vaultQualityFilter, releaseFilter, customFilter, listStore]
  );

  // In these tabs every card is owned, or none is: one number says it all.
  const plainCounts = ['owned', 'unowned', 'wishlist', 'unreleased'].includes(activeTab.id);

  const options = useMemo(() => {
    const of = (facet: Facet) => facetOptions(tabVariants, filters, facet, plainCounts ? undefined : ownedIds);
    return {
      character: of('character'),
      artist: of('artist'),
      theme: of('theme'),
      source: of('source'),
      rarity: of('rarity'),
    };
  }, [tabVariants, filters, plainCounts, ownedIds]);

  const filteredVariants = useMemo(() => {
    const sorted = applyListFilters(tabVariants, filters);
    switch (sortBy) {
      case 'name-asc':
        sorted.sort((a, b) => a.cardName.localeCompare(b.cardName));
        break;
      case 'name-desc':
        sorted.sort((a, b) => b.cardName.localeCompare(a.cardName));
        break;
      case 'date-newest':
      case 'date-oldest':
        sorted.sort((a, b) => compareByRelease(a, b, sortBy === 'date-newest'));
        break;
      case 'rarity':
        sorted.sort(
          (a, b) =>
            (RARITY_ORDER[a.rarity || 'Unknown'] ?? 5) - (RARITY_ORDER[b.rarity || 'Unknown'] ?? 5)
        );
        break;
      case 'price':
        sorted.sort(compareByPrice);
        break;
      case 'date-added': {
        // Vera data di acquisizione in gioco (da CollectionState.json), non
        // quando la carta e' stata aggiunta a una lista nell'app.
        sorted.sort((a, b) => {
          const aTime = acquisitionDates[a.id] ? new Date(acquisitionDates[a.id]).getTime() : 0;
          const bTime = acquisitionDates[b.id] ? new Date(acquisitionDates[b.id]).getTime() : 0;
          return bTime - aTime; // descending, newest first
        });
        break;
      }
      case 'date-added-oldest': {
        sorted.sort((a, b) => {
          const aTime = acquisitionDates[a.id] ? new Date(acquisitionDates[a.id]).getTime() : 0;
          const bTime = acquisitionDates[b.id] ? new Date(acquisitionDates[b.id]).getTime() : 0;
          return aTime - bTime; // ascending, oldest first
        });
        break;
      }
    }

    return sorted;
  }, [tabVariants, filters, acquisitionDates, sortBy]);

  const filteredOwnership = useMemo(() => {
    // Owned would always read 100%, Unowned and Wishlist 0%: no share there.
    const counted = isOwnedTab || activeTab.id === 'unowned' || activeTab.id === 'wishlist' ? [] : filteredVariants;
    const released = counted.filter((v) => v.releaseStatus === 'released');
    return { owned: released.filter((v) => ownedIds.has(v.id)).length, released: released.length };
  }, [filteredVariants, ownedIds, isOwnedTab, activeTab.id]);

  // Stable callbacks for the cards (VariantCard is memoized): a new function
  // per render would make every card re-render on any change here.
  const filteredRef = useRef(filteredVariants);
  useEffect(() => {
    filteredRef.current = filteredVariants;
  });
  const zoom = useCallback((variant: Variant) => {
    const list = filteredRef.current;
    openLightbox(list, list.indexOf(variant));
  }, []);
  const filterBySource = useCallback(
    (source: string) => {
      setSourceFilter([source]);
      setVaultQualityFilter('all');
    },
    [setSourceFilter, setVaultQualityFilter]
  );
  const filterByVaultQuality = useCallback(
    (quality: string) => {
      setSourceFilter([VAULT_SOURCE_LABEL]);
      setVaultQualityFilter(quality);
    },
    [setSourceFilter, setVaultQualityFilter]
  );

  const { setRarityFilter, setArtistFilter, setThemeFilter } = view;
  const filterByRarity = useCallback((v: string) => setRarityFilter([v]), [setRarityFilter]);
  const filterByArtist = useCallback((v: string) => setArtistFilter([v]), [setArtistFilter]);
  const filterByTheme = useCallback((v: string) => setThemeFilter([v]), [setThemeFilter]);

  const { setCharacterFilter } = view;
  const filterFromLightbox = (facet: Facet, value: string) => {
    if (facet === 'character') setCharacterFilter([value]);
    else if (facet === 'artist') filterByArtist(value);
    else if (facet === 'theme') filterByTheme(value);
    else if (facet === 'source') filterBySource(value);
  };

  const tabCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const tab of tabs.tabs) {
      if (tab.id === 'all') counts[tab.id] = allVariants.length;
      else if (tab.id === 'owned') counts[tab.id] = ownedVariants.length;
      else if (tab.id === 'unowned') counts[tab.id] = unownedVariants.length;
      else if (tab.id === 'unreleased') counts[tab.id] = unreleasedVariants.length;
      else if (tab.listKey) counts[tab.id] = listStore.list(tab.listKey).size;
      else counts[tab.id] = 0;
    }
    return counts;
  }, [
    tabs.tabs,
    allVariants.length,
    ownedVariants.length,
    unownedVariants.length,
    unreleasedVariants.length,
    listStore,
  ]);

  const activeTabTotal = tabCounts[activeTab.id] ?? filteredVariants.length;

  return (
    <div className="variants-list-container">
      <h1 className="sr-only">{activeTab.name}</h1>
      <TabBar
        tabs={tabs.tabs}
        activeId={activeTab.id}
        counts={tabCounts}
        onSelect={setActiveTabId}
        canRename={tabs.canRename}
        canDelete={tabs.canDelete}
        onRename={tabs.rename}
        onMove={tabs.move}
        onAddList={tabs.addList}
        onDelete={onDeleteTab}
      />

      <VariantsFilterBar
        searchQuery={searchQuery}
        onSearchQueryChange={view.setSearchQuery}
        characterFilter={characterFilter}
        onCharacterFilterChange={view.setCharacterFilter}
        options={options}
        artistFilter={artistFilter}
        onArtistFilterChange={view.setArtistFilter}
        themeFilter={themeFilter}
        onThemeFilterChange={view.setThemeFilter}
        sourceFilter={sourceFilter}
        onSourceFilterChange={setSourceFilter}
        rarityFilter={rarityFilter}
        onRarityFilterChange={view.setRarityFilter}
        vaultQualityFilter={vaultQualityFilter}
        onVaultQualityFilterChange={setVaultQualityFilter}
        sortBy={sortBy}
        onSortByChange={view.setSortBy}
        isOwnedTab={isOwnedTab}
        releaseFilter={releaseFilter}
        showReleaseFilter={view.showReleaseFilter}
        onReleaseFilterChange={view.setReleaseFilter}
        hasActiveFilters={view.hasActiveFilters}
        onClearFilters={view.clearFilters}
        filteredCount={filteredVariants.length}
        filteredOwnership={filteredOwnership}
        activeTabTotal={activeTabTotal}
        cardColumns={cardColumns}
        badgeColors={badgeColors}
      />

      {customFilter && (
        <button type="button" className="custom-filter-chip" onClick={view.clearCustomFilter}>
          My filter: {customFilter.name} ×
        </button>
      )}

      <div className="variants-grid">
        {filteredVariants.length > 0 ? (
          filteredVariants.map((variant) => (
            <VariantCard
              key={variant.id}
              variant={variant}
              isOwned={ownedIds.has(variant.id)}
              onZoom={zoom}
              activeViewId={activeTab.id}
              onFilterRarity={filterByRarity}
              onFilterSource={filterBySource}
              onFilterArtist={filterByArtist}
              onFilterTheme={filterByTheme}
              onFilterVaultQuality={filterByVaultQuality}
            />
          ))
        ) : (
          <div className="empty-state">
            {view.hasActiveFilters && activeTabTotal > 0 ? (
              <>
                <p>No cards match these filters.</p>
                <button type="button" className="clear-filters" onClick={view.clearFilters}>
                  Clear filters
                </button>
              </>
            ) : (
              <p>{activeTab.listKey ? 'This list is empty. Right-click a card to add it.' : 'No cards here.'}</p>
            )}
          </div>
        )}
      </div>

      <LightboxHost onFilter={filterFromLightbox} />
    </div>
  );
}
