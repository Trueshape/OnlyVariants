import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import type { Variant } from '../types/variant';
import { VAULT_QUALITIES } from '../hooks/useBadgeColors';
import { VAULT_SOURCE_LABEL } from '../utils/vaultFilter';
import '../styles/SummaryPage.css';

/** The list filters a bar stands for. */
export interface SummaryFilters {
  sourceFilter?: string;
  rarityFilter?: string;
  vaultQualityFilter?: string;
}

interface SummaryPageProps {
  allVariants: Variant[];
  ownedIds: Set<string>;
  onShowMissing: (filters: SummaryFilters) => void;
}

const RARITIES = ['Rare', 'SuperRare', 'Spotlight', 'Ultimate', 'Unknown'];

export default function SummaryPage({ allVariants, ownedIds, onShowMissing }: SummaryPageProps) {
  const sections = useMemo(() => {
    // Cards that aren't out yet can't be owned, so they don't count.
    const released = allVariants.filter((v) => v.releaseStatus === 'released');
    const bar = (label: string, filters: SummaryFilters, match: (v: Variant) => boolean) => {
      const cards = released.filter(match);
      return { label, filters, total: cards.length, owned: cards.filter((v) => ownedIds.has(v.id)).length };
    };
    const sources = [...new Set(released.map((v) => v.source).filter((s): s is string => !!s))];
    return [
      { title: 'All variants', bars: [bar('All variants', {}, () => true)] },
      {
        title: 'Rarity',
        bars: RARITIES.map((r) => bar(r, { rarityFilter: r }, (v) => (v.rarity || 'Unknown') === r)),
      },
      {
        title: "Collector's Vault",
        bars: VAULT_QUALITIES.map((q) =>
          bar(q, { sourceFilter: VAULT_SOURCE_LABEL, vaultQualityFilter: q }, (v) => v.vaultQuality === q)
        ),
      },
      {
        title: 'Source',
        bars: sources
          .map((s) => bar(s, { sourceFilter: s }, (v) => v.source === s))
          .sort((a, b) => b.total - a.total),
      },
    ];
  }, [allVariants, ownedIds]);

  return (
    <div className="summary">
      {sections.map((section) => (
        <section key={section.title}>
          <h2>{section.title}</h2>
          <div className="summary-grid">
            {section.bars
              .filter((b) => b.total > 0)
              .map((b) => {
                const percent = Math.round((b.owned / b.total) * 100);
                return (
                  <Link
                    key={b.label}
                    to="/"
                    className="summary-card"
                    title="Show the ones you're missing"
                    onClick={() => onShowMissing(b.filters)}
                  >
                    <span className="summary-label">{b.label}</span>
                    <span className="summary-count">{b.owned}/{b.total}</span>
                    <strong className="summary-percent">{percent}%</strong>
                    <span className="summary-track">
                      <span style={{ width: `${percent}%` }} />
                    </span>
                  </Link>
                );
              })}
          </div>
        </section>
      ))}
    </div>
  );
}
