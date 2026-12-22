import { useCallback, useMemo, useState, useEffect, type CSSProperties } from 'react';
import { BrowserRouter as Router, Navigate, Routes, Route } from 'react-router-dom';
import Navigation from './components/Navigation';
import ScrollToTop from './components/ScrollToTop';
import UndoToast from './components/UndoToast';
import VariantsList from './components/VariantsList';
import UnreleasedCards from './components/UnreleasedCards';
import LatestPage from './components/LatestPage';
import SettingsPage from './components/SettingsPage';
import SummaryPage, { type SummaryFilters } from './components/SummaryPage';
import { useTabHistory } from './hooks/useTabHistory';
import { useTabs } from './hooks/useTabs';
import { useListStore } from './hooks/useListStore';
import { useStatusStyles } from './hooks/useStatusStyles';
import { useBadgeColors } from './hooks/useBadgeColors';
import { useCardColumns } from './hooks/useCardColumns';
import { useCardFrame } from './hooks/useCardFrame';
import { useLatest } from './hooks/useLatest';
import { useVariantsData } from './hooks/useVariantsData';
import { CardConfigProvider } from './contexts/CardConfigContext';
import type { Facet } from './utils/listFilters';
import { getVariantPrice } from './utils/tierPrices';
import './App.css';

function App() {
  const { allVariants, ownedIds, acquisitionDates, loading, loadError, retry } = useVariantsData();

  // Tab config (order, names, which lists exist) + the id-lists themselves.
  const tabs = useTabs();
  const listStore = useListStore(tabs.listKeys);
  const statusStyles = useStatusStyles();
  const badgeColors = useBadgeColors();
  const [cardFrame, setCardFrame] = useCardFrame();
  // Lifted out of VariantsList so the nav logo ("VARIANTS" -> Wishlist) can
  // set it directly, regardless of which route is currently mounted.
  const [activeTabId, setActiveTabId] = useState<string>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('marvelSnapListView') || '{}');
      return saved.activeTabId ?? 'wishlist';
    } catch {
      return 'wishlist';
    }
  });

  const selectTab = useTabHistory(activeTabId, setActiveTabId);

  // Delete a tab and, if it was a list, drop its stored data too.
  const deleteTab = useCallback(
    (id: string) => {
      const tab = tabs.tabs.find((t) => t.id === id);
      tabs.remove(id);
      if (tab?.listKey) listStore.destroy(tab.listKey);
    },
    [tabs, listStore]
  );

  // Opens a tab with only these filters, from another page. The list reads
  // them from storage when it mounts.
  const openTab = useCallback((tabId: string, filters: object) => {
    try {
      const saved = JSON.parse(localStorage.getItem('marvelSnapListView') || '{}');
      localStorage.setItem(
        'marvelSnapListView',
        JSON.stringify({ sortBy: saved.sortBy, activeTabId: tabId, ...filters })
      );
    } catch {
      // ignore storage failures: the tab still opens
    }
    setActiveTabId(tabId);
  }, []);
  // A Summary bar opens the Unowned tab filtered to its group, and like the bar
  // counts only what's out.
  const showMissing = (filters: SummaryFilters) => openTab('unowned', { releaseFilter: 'released', ...filters });
  // Latest and Upcoming have no filters: an enlarged card there opens All.
  const showFiltered = (facet: Facet, value: string) => openTab('all', { [`${facet}Filter`]: [value] });

  const wishlistKey = useMemo(
    () => tabs.tabs.find((t) => t.kind === 'wishlist')?.listKey,
    [tabs.tabs]
  );
  const wishlistCount = wishlistKey ? listStore.list(wishlistKey).size : 0;
  const wishlistIds = wishlistKey ? listStore.list(wishlistKey).ids : undefined;
  const listTabs = useMemo(() => tabs.tabs.filter((t) => t.kind !== 'view'), [tabs.tabs]);

  const summaryLists = useMemo(
    () => listTabs.map((t) => ({ key: t.listKey!, name: t.name, ids: listStore.list(t.listKey!).ids })),
    [listTabs, listStore]
  );

  // Owned and wishlisted are mutually exclusive: adding an owned card to the
  // wishlist is already blocked (VariantCard's context menu), but a card can
  // still cross over on its own - it was wishlisted before you got it, and a
  // fresh collection import (predev, on every start) now marks it owned. Drop it
  // from the wishlist the moment that happens.
  useEffect(() => {
    if (!wishlistKey || !wishlistIds) return;
    const wishlist = listStore.list(wishlistKey);
    for (const id of wishlistIds) {
      if (ownedIds.has(id)) wishlist.remove(id);
    }
  }, [ownedIds, wishlistKey, wishlistIds, listStore]);

  // Total gold/tokens to buy every wishlisted card - confirmed price where
  // known, otherwise its rarity/vault tier's fixed price; cards with
  // neither (unreleased, or a real-money-only source) don't contribute.
  const wishlistCost = useMemo(() => {
    if (!wishlistIds || wishlistIds.length === 0) return { gold: 0, token: 0 };
    const set = new Set(wishlistIds);
    let gold = 0;
    let token = 0;
    for (const variant of allVariants) {
      if (!set.has(variant.id)) continue;
      const price = getVariantPrice(variant);
      if (!price) continue;
      if (price.currency === 'gold') gold += price.amount;
      else token += price.amount;
    }
    return { gold, token };
  }, [allVariants, wishlistIds]);

  // Global toggle (Navigation) to hide the lower part of every card (name,
  // badge, info) across all pages, not just a single card.
  const [hideCardDetails, setHideCardDetails] = useState(() => {
    return localStorage.getItem('marvelSnapHideCardDetails') === '1';
  });
  // Held here (not in a page component) so the grid column count stays
  // applied on both routes; only the All Cards page renders its control.
  const cardColumns = useCardColumns(hideCardDetails);

  useEffect(() => {
    localStorage.setItem('marvelSnapHideCardDetails', hideCardDetails ? '1' : '0');
  }, [hideCardDetails]);

  const latest = useLatest(allVariants);
  const missingCount = allVariants.length - ownedIds.size;

  return (
    <Router>
      <ScrollToTop />
      <div
        className={`app ${hideCardDetails ? 'hide-card-details' : ''} ${cardFrame.background ? 'card-bg' : ''} ${cardFrame.border ? 'card-border' : ''}`}
        style={
          {
            '--ribbon-size': cardFrame.ribbonSize,
            '--bar-width': cardFrame.barWidth,
            '--bar-text-size': cardFrame.barTextSize,
            '--bar-offset': cardFrame.barOffset,
            // Once moved down, the bar goes behind the card art.
            '--bar-layer': cardFrame.barOffset > 0 ? -1 : 2,
            // Past 6% the bar reaches the frame in the art, so its corners are square.
            '--bar-radius': cardFrame.barOffset <= 0.06 ? '4cqw' : '0',
          } as CSSProperties
        }
      >
        <Navigation
          stats={
            loading || loadError
              ? undefined
              : {
                  wishlist: wishlistCount,
                  missing: missingCount,
                  owned: ownedIds.size,
                  wishlistCost,
                }
          }
          hideCardDetails={hideCardDetails}
          onToggleHideCardDetails={() => setHideCardDetails((v) => !v)}
          onRequestTab={setActiveTabId}
          badgeColors={badgeColors}
          latest={latest}
        />
        <main>
          {loadError ? (
            <div className="loading load-error">
              <p>Couldn't load the card data.</p>
              <p className="load-error-hint">
                {import.meta.env.DEV ? (
                  <>
                    Check your connection, or close and reopen <code>Avvia OnlyVariants.bat</code> to rebuild the data.
                  </>
                ) : (
                  'Check your connection and try again.'
                )}
              </p>
              <button onClick={retry}>Retry</button>
            </div>
          ) : loading ? (
            <div className="loading">Loading cards...</div>
          ) : (
            <CardConfigProvider value={{ listTabs, listStore, statusStyles, badgeColors }}>
              <Routes>
                <Route
                  path="/"
                  element={
                    <VariantsList
                      allVariants={allVariants}
                      ownedIds={ownedIds}
                      acquisitionDates={acquisitionDates}
                      tabs={tabs}
                      onDeleteTab={deleteTab}
                      cardColumns={cardColumns}
                      activeTabId={activeTabId}
                      setActiveTabId={selectTab}
                    />
                  }
                />
                <Route
                  path="/latest"
                  element={<LatestPage cards={latest.cards} ownedIds={ownedIds} onSeen={latest.markSeen} onFilter={showFiltered} />}
                />
                <Route
                  path="/unreleased"
                  element={<UnreleasedCards allVariants={allVariants} ownedIds={ownedIds} onFilter={showFiltered} />}
                />
                <Route
                  path="/summary"
                  element={
                    <SummaryPage
                      allVariants={allVariants}
                      ownedIds={ownedIds}
                      lists={summaryLists}
                      onShowMissing={showMissing}
                    />
                  }
                />
                <Route
                  path="/settings"
                  element={
                    <SettingsPage
                      allVariants={allVariants}
                      allTabs={tabs.tabs}
                      listTabs={listTabs}
                      statusStyles={statusStyles}
                      badgeColors={badgeColors}
                      cardFrame={cardFrame}
                      onCardFrameChange={setCardFrame}
                    />
                  }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
              <UndoToast />
            </CardConfigProvider>
          )}
        </main>
      </div>
    </Router>
  );
}

export default App;
