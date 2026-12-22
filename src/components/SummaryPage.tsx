import { Fragment, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, X } from 'lucide-react';
import type { Variant } from '../types/variant';
import { VAULT_QUALITIES } from '../hooks/useBadgeColors';
import { VAULT_SOURCE_LABEL } from '../utils/vaultFilter';
import {
  loadCustomFilters,
  matchesFilters,
  saveCustomFilters,
  type CustomFilter,
  type FilterRules,
  type SummaryFilters,
} from '../utils/summaryFilters';
import SummaryFilterForm from './SummaryFilterForm';
import '../styles/SummaryPage.css';

export type { SummaryFilters };

interface SummaryPageProps {
  allVariants: Variant[];
  ownedIds: Set<string>;
  lists: { key: string; name: string; ids: string[] }[];
  onShowMissing: (filters: SummaryFilters) => void;
}

const RARITIES = ['Rare', 'SuperRare', 'Spotlight', 'Ultimate', 'Unknown'];

export default function SummaryPage({ allVariants, ownedIds, lists, onShowMissing }: SummaryPageProps) {
  const [custom, setCustom] = useState(loadCustomFilters);
  // The filter being written: a new one, an existing one, or none.
  const [editing, setEditing] = useState<CustomFilter | 'new' | null>(null);

  // Cards that aren't out yet can't be owned, so they don't count.
  const released = useMemo(() => allVariants.filter((v) => v.releaseStatus === 'released'), [allVariants]);

  const listSets = new Map(lists.map((l) => [l.key, new Set(l.ids)]));
  const inList = (key: string, id: string) => !!listSets.get(key)?.has(id);
  // The custom bar being dragged.
  const [dragged, setDragged] = useState<string | null>(null);

  // Dropping a bar on another one gives it that position.
  const moveTo = (targetId: string) => {
    const from = custom.findIndex((c) => c.id === dragged);
    const to = custom.findIndex((c) => c.id === targetId);
    if (from === -1 || to === -1 || from === to) return;
    const next = custom.slice();
    next.splice(to, 0, ...next.splice(from, 1));
    update(next);
  };

  const count = (label: string, filters: SummaryFilters, match: (v: Variant) => boolean) => {
    const cards = released.filter(match);
    return { label, filters, total: cards.length, owned: cards.filter((v) => ownedIds.has(v.id)).length };
  };

  const update = (list: CustomFilter[]) => {
    setCustom(list);
    saveCustomFilters(list);
  };

  const save = (name: string, filters: FilterRules) => {
    update(
      editing && editing !== 'new'
        ? custom.map((c) => (c.id === editing.id ? { ...c, name, filters } : c))
        : [...custom, { id: crypto.randomUUID(), name, filters }]
    );
    setEditing(null);
  };

  const remove = (filter: CustomFilter) => {
    if (window.confirm(`Delete the filter "${filter.name}"?`)) update(custom.filter((c) => c.id !== filter.id));
  };

  const card = (b: ReturnType<typeof count>) => {
    const percent = b.total ? Math.round((b.owned / b.total) * 100) : 0;
    return (
      <Link
        to="/"
        className="summary-card"
        draggable={false}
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
  };

  const sections = useMemo(() => {
    const bar = (label: string, filters: SummaryFilters, match: (v: Variant) => boolean) => {
      const cards = released.filter(match);
      return { label, filters, total: cards.length, owned: cards.filter((v) => ownedIds.has(v.id)).length };
    };
    const sources = [...new Set(released.map((v) => v.source).filter((s): s is string => !!s))];
    return [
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
  }, [released, ownedIds]);

  return (
    <div className="summary">
      <h1 className="sr-only">Summary</h1>
      <section>
        <h2>My filters</h2>
        <div className="summary-grid">
          {custom.map((c) => (
            <div
              key={c.id}
              className="summary-custom"
              draggable
              onDragStart={(e) => {
                e.dataTransfer?.setData('text/plain', c.id);
                setDragged(c.id);
              }}
              onDragOver={(e) => dragged && e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                moveTo(c.id);
              }}
              onDragEnd={() => setDragged(null)}
            >
              {card(
                count(c.name, { customFilter: { name: c.name, filters: c.filters } }, (v) =>
                  matchesFilters(v, c.filters, inList)
                )
              )}
              <div className="summary-tools">
                <button type="button" aria-label={`Edit ${c.name}`} title="Edit" onClick={() => setEditing(c)}>
                  <Pencil />
                </button>
                <button type="button" aria-label={`Delete ${c.name}`} title="Delete" onClick={() => remove(c)}>
                  <X />
                </button>
              </div>
            </div>
          ))}
          <button type="button" className="summary-card summary-add" onClick={() => setEditing('new')}>
            + New filter
          </button>
        </div>
      </section>
      {sections.map((section) => (
        <section key={section.title}>
          <h2>{section.title}</h2>
          <div className="summary-grid">
            {section.bars
              .filter((b) => b.total > 0)
              .map((b) => (
                <Fragment key={b.label}>{card(b)}</Fragment>
              ))}
          </div>
        </section>
      ))}
      {editing && (
        <SummaryFilterForm
          initial={editing === 'new' ? undefined : editing}
          variants={allVariants}
          lists={lists}
          onSave={save}
          onCancel={() => setEditing(null)}
        />
      )}
    </div>
  );
}
