import { memo, useState, type KeyboardEvent } from 'react';
import { MoreHorizontal, User, Palette, Sparkles, Package, Coins } from 'lucide-react';
import type { Variant } from '../types/variant';
import type { TabDef } from '../hooks/useTabs';
import type { BadgeKey, UseBadgeColors } from '../hooks/useBadgeColors';
import type { StatusStyle, UseStatusStyles } from '../hooks/useStatusStyles';
import { useCardConfig } from '../hooks/useCardConfig';
import { offerUndo } from './undoStore';
import ArtistMore from './ArtistMore';
import CardContextMenu, { type CardContextMenuItem } from './CardContextMenu';
import { CARD_PLACEHOLDER } from '../utils/placeholder';
import { hexToRgba, badgeStyle } from '../utils/color';
import { getVariantPrice } from '../utils/tierPrices';
import '../styles/VariantCard.css';

interface VariantCardProps {
  variant: Variant;
  isOwned: boolean;
  // Click the card image to open the full-size lightbox.
  onZoom?: (variant: Variant) => void;
  // Id of the tab currently being viewed (or a stand-in id for a page with
  // no tab, e.g. the Upcoming page). A status whose hiddenOnTabs
  // (Card styles settings) includes this id shows neither its border nor
  // its indicator here - e.g. "Owned" is hidden by default while viewing
  // the Owned tab, since every card there already matches it.
  activeViewId?: string;
  // Optional: when provided, the matching badge becomes clickable and acts
  // as a shortcut to filter the list by that value (used on the main list
  // page; omitted where there's no filter bar, e.g. the unreleased timeline).
  onFilterRarity?: (rarity: string) => void;
  onFilterSource?: (source: string) => void;
  onFilterArtist?: (artist: string) => void;
  onFilterTheme?: (theme: string) => void;
  onFilterVaultQuality?: (quality: string) => void;
}

// Props that make an element work as a button, with the mouse and with
// Enter/Space; none when there's nothing to do.
function pressable(action: (() => void) | undefined) {
  if (!action) return {};
  return {
    role: 'button',
    tabIndex: 0,
    onClick: action,
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      action();
    },
  };
}

// Text of the Unreleased indicator. With a known release day it's either the date
// (year only when it isn't the current one) or the calendar days still to go.
// Only the bar has room for the label next to the date.
function unreleasedText(label: string, iso: string | undefined, { indicator, releaseInfo }: StatusStyle) {
  const date = new Date(iso || '');
  if (isNaN(date.getTime())) return label;
  const today = new Date();
  if (releaseInfo === 'countdown') {
    // Rounded, so a 23 or 25 hour day (DST) still counts as one.
    const days = Math.round((new Date(date).setHours(0, 0, 0, 0) - new Date(today).setHours(0, 0, 0, 0)) / 86_400_000);
    if (days < 0) return label;
    if (days === 0) return 'Today';
    return `In ${days} ${days === 1 ? 'day' : 'days'}`;
  }
  const day = date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() === today.getFullYear() ? undefined : 'numeric',
  });
  return indicator.style === 'ribbon' ? day : `${label} · ${day}`;
}

// Reads the shared card config and hands the view only what it needs, so a
// list change re-renders just the card whose membership changed instead of
// every card in the grid (there can be thousands).
export default function VariantCard(props: VariantCardProps) {
  const { listTabs, listStore, statusStyles, badgeColors } = useCardConfig();
  const inLists = listTabs
    .filter((tab) => !!tab.listKey && listStore.list(tab.listKey).has(props.variant.id))
    .map((tab) => tab.id)
    .join('|');
  return (
    <VariantCardView
      {...props}
      listTabs={listTabs}
      inLists={inLists}
      statusGet={statusStyles.get}
      badgeGet={badgeColors.get}
    />
  );
}

interface VariantCardViewProps extends VariantCardProps {
  listTabs: TabDef[];
  /** Ids of the list tabs this card is in, joined with '|'. */
  inLists: string;
  statusGet: UseStatusStyles['get'];
  badgeGet: UseBadgeColors['get'];
}

const VariantCardView = memo(function VariantCardView({
  variant,
  isOwned,
  onZoom,
  activeViewId,
  onFilterRarity,
  onFilterSource,
  onFilterArtist,
  onFilterTheme,
  onFilterVaultQuality,
  listTabs,
  inLists,
  statusGet,
  badgeGet,
}: VariantCardViewProps) {
  const inListIds = inLists ? inLists.split('|') : [];
  const inList = (tab: TabDef) => inListIds.includes(tab.id);

  // 'unknown' = variant datamined/leaked but with no confirmed release date:
  // just as much "not released" as the dated ones, we just don't know when.
  const isUnreleased = variant.releaseStatus === 'unreleased' || variant.releaseStatus === 'unknown';

  const price = getVariantPrice(variant);

  const isHiddenHere = (key: string) =>
    !!activeViewId && statusGet(key).hiddenOnTabs.includes(activeViewId);

  // At most one indicator (ribbon or bar) shows at a time. List tabs are
  // checked first, in tab-bar order (the user's own drag-and-drop ordering
  // already expresses their priority), then "unreleased"; the first one
  // that's both active for this card and configured to something other than
  // "none" wins. A status hidden on the currently-viewed tab never becomes a
  // candidate at all, so a differently-configured status further down the
  // list can still show.
  const indicatorCandidates = [
    ...listTabs.map((tab) => ({ key: tab.id, label: tab.name, active: inList(tab) && !isHiddenHere(tab.id) })),
    // Never on the Upcoming page: its cards are already grouped by release day.
    {
      key: 'unreleased',
      label: 'Unreleased',
      active: isUnreleased && activeViewId !== 'upcoming' && !isHiddenHere('unreleased'),
    },
  ];
  const activeIndicator = indicatorCandidates
    .filter((c) => c.active)
    .map((c) => ({ ...c, config: statusGet(c.key).indicator }))
    .find((c) => c.config.style !== 'none');
  const indicatorText =
    activeIndicator?.key === 'unreleased'
      ? unreleasedText(activeIndicator.label, variant.releaseDate, statusGet('unreleased'))
      : activeIndicator?.label;

  // Same one-at-a-time rule for the card border, with "unreleased" and then owned/unowned as
  // the fallback after every list: a card that also matches an enabled list
  // border (e.g. Wishlist) shows that instead of the generic owned/unowned
  // color, since list membership is the more specific signal.
  const borderCandidates = [
    ...listTabs.map((tab) => ({ key: tab.id, active: inList(tab) && !isHiddenHere(tab.id) })),
    { key: 'unreleased', active: isUnreleased && !isHiddenHere('unreleased') },
    { key: 'owned', active: isOwned && !isHiddenHere('owned') },
    { key: 'unowned', active: !isOwned && !isHiddenHere('unowned') },
  ];
  const activeBorder = borderCandidates
    .filter((c) => c.active)
    .map((c) => ({ ...c, config: statusGet(c.key).border }))
    .find((c) => c.config.enabled);

  // ---------- Right-click / long-press context menu ----------
  // Every list add/remove goes through this one menu. `contextmenu` also
  // fires on touch long-press, so no separate touch handler is needed.
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);

  const openMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    setMenu({ x: e.clientX, y: e.clientY });
  };
  const closeMenu = () => setMenu(null);

  // "(Inker)" role suffixes aren't shown, same as "(Colorist)" already
  // isn't (per product decision) - just the plain name.
  const artistNames = variant.artName
    ? variant.artName
        .split(',')
        .map((n) => n.trim().replace(/\s*\(inker\)\s*$/i, ''))
        .filter(Boolean)
    : [];

  // A card without a source has nothing to filter by.
  const { source } = variant;
  const filterSource = onFilterSource && source ? () => onFilterSource(source) : undefined;

  return (
    <div
      className={`variant-card ${isUnreleased ? 'unreleased' : ''}`}
      style={activeBorder ? { borderColor: activeBorder.config.color } : undefined}
      onContextMenu={openMenu}
    >
      <div
        className={`card-hero ${onZoom ? 'card-hero-zoomable' : ''}`}
        {...pressable(onZoom ? () => onZoom(variant) : undefined)}
        title={onZoom ? 'Click to enlarge' : undefined}
      >
        <img
          loading="lazy"
          decoding="async"
          src={variant.imageUrl || CARD_PLACEHOLDER}
          alt={`${variant.cardName} - ${variant.variantName}`}
          onError={(e) => {
            const img = e.target as HTMLImageElement;
            if (img.src !== CARD_PLACEHOLDER) img.src = CARD_PLACEHOLDER;
          }}
        />

        {activeIndicator && (
          <div
            className={activeIndicator.config.style === 'ribbon' ? 'card-hero-ribbon' : 'card-hero-status-bar'}
            style={{ background: hexToRgba(activeIndicator.config.color, activeIndicator.config.opacity) }}
            title={indicatorText}
          >
            <span>{indicatorText}</span>
          </div>
        )}
      </div>

      <button
        type="button"
        className="card-more"
        aria-label={`Lists for ${variant.cardName}`}
        aria-haspopup="menu"
        title="Add to a list"
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setMenu({ x: r.left, y: r.bottom + 4 });
        }}
      >
        <MoreHorizontal />
      </button>

      <div className="card-body">
        <h3 className="card-title">
          {variant.sourceUrl ? (
            <a
              href={variant.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Open on SnapComplete"
            >
              {variant.cardName}
            </a>
          ) : (
            variant.cardName
          )}
        </h3>

        <div className="chip-row">
          <span
            className={`chip chip-source ${filterSource ? 'chip-clickable' : ''}`}
            style={badgeStyle(badgeGet('source'))}
            {...pressable(filterSource)}
            title={filterSource ? `Filter by source: ${variant.source}` : undefined}
          >
            {variant.source || 'Unknown'}
          </span>
          {variant.rarity && variant.rarity !== 'Unknown' && (
            <span
              className={`chip chip-rarity ${onFilterRarity ? 'chip-clickable' : ''}`}
              style={badgeStyle(badgeGet(`rarity:${variant.rarity}` as BadgeKey))}
              {...pressable(onFilterRarity ? () => onFilterRarity(variant.rarity!) : undefined)}
              title={onFilterRarity ? `Filter by rarity: ${variant.rarity}` : undefined}
            >
              {variant.rarity}
            </span>
          )}
        </div>

        <div className="info-rows">
          {artistNames.length > 0 && (
            <div className="info-row">
              <User size={13} />
              <span className="info-label">Artist:</span>
              <span className="info-value-group">
                {/* One line for every card: the first artist, the rest on hover. */}
                <span
                  className={`info-value ${onFilterArtist ? 'info-value-clickable' : ''}`}
                  style={badgeStyle(badgeGet('artist'), 0.06, 0.1)}
                  {...pressable(onFilterArtist ? () => onFilterArtist(artistNames[0]) : undefined)}
                  title={onFilterArtist ? `Filter by artist: ${artistNames[0]}` : undefined}
                >
                  {artistNames[0]}
                </span>
                {artistNames.length > 1 && (
                  <ArtistMore names={artistNames} style={badgeStyle(badgeGet('artist'), 0.06, 0.1)} />
                )}
              </span>
            </div>
          )}
          {variant.variantName && variant.variantName !== 'Unknown Variant' && (
            <div className="info-row">
              <Palette size={13} />
              <span className="info-label">Theme:</span>
              <span
                className={`info-value ${onFilterTheme ? 'info-value-clickable' : ''}`}
                style={badgeStyle(badgeGet('theme'), 0.06, 0.1)}
                {...pressable(onFilterTheme ? () => onFilterTheme(variant.variantName) : undefined)}
                title={onFilterTheme ? `Filter by theme: ${variant.variantName}` : undefined}
              >
                {variant.variantName}
              </span>
            </div>
          )}
          {variant.vaultQuality && (
            <div className="info-row">
              <Sparkles size={13} />
              <span className="info-label">Vault Quality:</span>
              <span
                className={`info-value info-value-vault ${onFilterVaultQuality ? 'info-value-clickable' : ''}`}
                style={badgeStyle(badgeGet(`vault:${variant.vaultQuality}` as BadgeKey), 0.2, 0.45)}
                {...pressable(onFilterVaultQuality ? () => onFilterVaultQuality(variant.vaultQuality!) : undefined)}
                title={onFilterVaultQuality ? `Filter by Vault quality: ${variant.vaultQuality}` : undefined}
              >
                {variant.vaultQuality}
              </span>
            </div>
          )}
          {price && (
            <div className="info-row">
              <Coins size={13} />
              <span className="info-label">Price:</span>
              <span className="info-value" style={badgeStyle(badgeGet(`price:${price.currency}`), 0.06, 0.1)}>
                {price.amount.toLocaleString()} {price.currency === 'gold' ? 'Gold' : 'Tokens'}
              </span>
            </div>
          )}
          {variant.bundleName && (
            <div className="info-row">
              <Package size={13} />
              <span className="info-label">Bundle:</span>
              <span className="info-value" style={badgeStyle(badgeGet('bundle'), 0.06, 0.1)}>
                {variant.bundleName}
              </span>
            </div>
          )}
        </div>
      </div>

      {menu && (
        <CardMenu variant={variant} isOwned={isOwned} x={menu.x} y={menu.y} onClose={closeMenu} />
      )}
    </div>
  );
});

// Built only while the menu is open, and reads the lists itself so the card
// view doesn't depend on them.
function CardMenu({
  variant,
  isOwned,
  x,
  y,
  onClose,
}: {
  variant: Variant;
  isOwned: boolean;
  x: number;
  y: number;
  onClose: () => void;
}) {
  const { listTabs, listStore } = useCardConfig();
  const id = variant.id;

  const iconFor = (tab: TabDef): CardContextMenuItem['icon'] =>
    tab.kind === 'wishlist' ? 'wishlist' : tab.role === 'favorites' ? 'favorites' : tab.role === 'disliked' ? 'disliked' : 'list';

  const menuItems: CardContextMenuItem[] = listTabs
    .filter((tab) => !!tab.listKey)
    .map((tab) => {
      const list = listStore.list(tab.listKey as string);
      const checked = list.has(id);
      return {
        key: tab.id,
        label: tab.name,
        icon: iconFor(tab),
        checked,
        // Owned cards can't be wishlisted - but if one already is (added
        // before being obtained), still allow removing it.
        disabled: tab.kind === 'wishlist' && isOwned && !checked,
        onSelect: () => {
          if (!checked) return list.add(id);
          list.remove(id);
          offerUndo({ message: `${variant.cardName} removed from ${tab.name}`, run: () => list.add(id) });
        },
      };
    });
  if (variant.sourceUrl) {
    menuItems.push({
      key: 'external',
      label: 'Open on SnapComplete',
      icon: 'external',
      closeOnSelect: true,
      onSelect: () => window.open(variant.sourceUrl, '_blank', 'noopener,noreferrer'),
    });
  }

  return <CardContextMenu x={x} y={y} items={menuItems} onClose={onClose} />;
}
