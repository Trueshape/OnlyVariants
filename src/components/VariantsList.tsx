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
import { matchesFilters } from '../utils/summaryFilters';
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

  // Build the dropdown option lists from the actual data
  const characterOptions = useMemo(
    () => [...new Set(allVariants.map((v) => v.cardName))].sort(),
    [allVariants]
  );

  const characterCounts = useMemo(() => {
    const counts = new Map<string, { owned: number; total: number }>();
    for (const v of allVariants) {
      // Cards that aren't out yet can't be owned, so they don't count.
      if (v.releaseStatus !== 'released') continue;
      const count = counts.get(v.cardName) ?? { owned: 0, total: 0 };
      count.total += 1;
      if (ownedIds.has(v.id)) count.owned += 1;
      counts.set(v.cardName, count);
    }
    return counts;
  }, [allVariants, ownedIds]);

  const artistCounts = useMemo(() => {
    const counts = new Map<string, { owned: number; total: number }>();
    for (const v of allVariants) {
      if (v.releaseStatus !== 'released') continue;
      for (const name of new Set(v.artName?.split(',').map((n) => n.trim()).filter(Boolean))) {
        const count = counts.get(name) ?? { owned: 0, total: 0 };
        count.total += 1;
        if (ownedIds.has(v.id)) count.owned += 1;
        counts.set(name, count);
      }
    }
    return counts;
  }, [allVariants, ownedIds]);

  const artistOptions = useMemo(() => {
    const names = new Set<string>();
    allVariants.forEach((v) => {
      v.artName
        ?.split(',')
        .map((n) => n.trim())
        .filter(Boolean)
        .forEach((n) => names.add(n));
    });
    return [...names].sort();
  }, [allVariants]);

  const themeOptions = useMemo(
    () =>
      [...new Set(allVariants.map((v) => v.variantName).filter((n) => n && n !== 'Unknown Variant'))].sort(),
    [allVariants]
  );

  const sourceOptions = useMemo(() => {
    const options = [...new Set(allVariants.map((v) => v.source).filter((s): s is string => !!s))].sort();
    if (allVariants.some((v) => !!v.vaultQuality)) {
      options.push(VAULT_SOURCE_LABEL);
    }
    return options;
  }, [allVariants]);

  // The set of variant ids in the active tab's list (null for view tabs).
  const activeListIds =
    activeTab.kind === 'view' || !activeTab.listKey
      ? null
      : listStore.list(activeTab.listKey).ids;

  const isOwnedTab = activeTab.id === 'owned';

  // The filter bar's choices, applied to any set of cards.
  const applyFilters = useCallback(
    (cards: Variant[]) => {
      let variants = cards;

      if (characterFilter.length) {
        variants = variants.filter((v) => characterFilter.includes(v.cardName));
      }
      if (artistFilter.length) {
        variants = variants.filter((v) =>
          v.artName?.split(',').some((n) => artistFilter.includes(n.trim()))
        );
      }
      if (themeFilter.length) {
        variants = variants.filter((v) => themeFilter.includes(v.variantName));
      }
      if (sourceFilter.length) {
        variants = variants.filter((v) =>
          sourceFilter.some((s) => (s === VAULT_SOURCE_LABEL ? !!v.vaultQuality : v.source === s))
        );
      }
      if (rarityFilter.length) {
        variants = variants.filter((v) => rarityFilter.includes(v.rarity || 'Unknown'));
      }
      if (vaultQualityFilter !== 'all') {
        variants = variants.filter(
          (v) => v.vaultQuality === vaultQualityFilter || (!!v.source && sourceFilter.includes(v.source))
        );
      }

      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        variants = variants.filter(
          (v) =>
            v.cardName.toLowerCase().includes(q) ||
            v.variantName.toLowerCase().includes(q) ||
            v.artName?.toLowerCase().includes(q)
        );
      }

      if (customFilter) {
        const inList = (key: string, id: string) => listStore.list(key).has(id);
        variants = variants.filter((v) => matchesFilters(v, customFilter.filters, inList));
      }

      return variants;
    },
    [characterFilter, artistFilter, themeFilter, sourceFilter, rarityFilter, vaultQualityFilter, searchQuery, customFilter, listStore]
  );

  const filteredVariants = useMemo(() => {
    let variants = allVariants;

    if (activeTab.id === 'owned') {
      variants = ownedVariants;
    } else if (activeTab.id === 'unowned') {
      variants = unownedVariants;
    } else if (activeTab.id === 'unreleased') {
      variants = unreleasedVariants;
    } else if (activeTab.id === 'all') {
      variants = allVariants;
    } else if (activeListIds) {
      const set = new Set(activeListIds);
      variants = allVariants.filter((v) => set.has(v.id));
    }

    variants = applyFilters(variants);

    const sorted = [...variants];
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
  }, [
    allVariants,
    ownedVariants,
    unownedVariants,
    unreleasedVariants,
    activeTab,
    activeListIds,
    acquisitionDates,
    applyFilters,
    sortBy,
  ]);

  const filteredOwnership = useMemo(() => {
    // Owned and Unowned would always read 100% and 0%: there the share is
    // taken over every card the filters match.
    const counted = isOwnedTab || activeTab.id === 'unowned' ? applyFilters(allVariants) : filteredVariants;
    const released = counted.filter((v) => v.releaseStatus === 'released');
    return { owned: released.filter((v) => ownedIds.has(v.id)).length, released: released.length };
  }, [filteredVariants, ownedIds, isOwnedTab, activeTab.id, applyFilters, allVariants]);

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
        characterOptions={characterOptions}
        characterCounts={characterCounts}
        artistFilter={artistFilter}
        onArtistFilterChange={view.setArtistFilter}
        artistOptions={artistOptions}
        artistCounts={artistCounts}
        themeFilter={themeFilter}
        onThemeFilterChange={view.setThemeFilter}
        themeOptions={themeOptions}
        sourceFilter={sourceFilter}
        onSourceFilterChange={setSourceFilter}
        sourceOptions={sourceOptions}
        rarityFilter={rarityFilter}
        onRarityFilterChange={view.setRarityFilter}
        vaultQualityFilter={vaultQualityFilter}
        onVaultQualityFilterChange={setVaultQualityFilter}
        sortBy={sortBy}
        onSortByChange={view.setSortBy}
        isOwnedTab={isOwnedTab}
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
            <p>No variants found</p>
          </div>
        )}
      </div>

      <LightboxHost />
    </div>
  );
}
