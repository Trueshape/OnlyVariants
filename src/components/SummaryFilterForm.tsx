import { useMemo, useState, type FormEvent } from 'react';
import type { Variant } from '../types/variant';
import { VAULT_QUALITIES } from '../hooks/useBadgeColors';
import { VAULT_SOURCE_LABEL } from '../utils/vaultFilter';
import type { CustomFilter, SummaryFilters } from '../utils/summaryFilters';

interface SummaryFilterFormProps {
  initial?: CustomFilter;
  variants: Variant[];
  onSave: (name: string, filters: SummaryFilters) => void;
  onCancel: () => void;
}

const unique = (values: (string | undefined)[]) =>
  [...new Set(values.map((v) => v?.trim()).filter((v): v is string => !!v))].sort();

export default function SummaryFilterForm({ initial, variants, onSave, onCancel }: SummaryFilterFormProps) {
  const [name, setName] = useState(initial?.name ?? '');
  const [filters, setFilters] = useState<SummaryFilters>(initial?.filters ?? {});

  const selects = useMemo(
    () =>
      [
        { key: 'characterFilter', label: 'Character', options: unique(variants.map((v) => v.cardName)) },
        { key: 'artistFilter', label: 'Artist', options: unique(variants.flatMap((v) => v.artName?.split(',') ?? [])) },
        { key: 'themeFilter', label: 'Variant', options: unique(variants.map((v) => v.variantName)) },
        { key: 'sourceFilter', label: 'Source', options: [...unique(variants.map((v) => v.source)), VAULT_SOURCE_LABEL] },
        { key: 'rarityFilter', label: 'Rarity', options: ['Rare', 'SuperRare', 'Spotlight', 'Ultimate', 'Unknown'] },
        { key: 'vaultQualityFilter', label: 'Vault quality', options: [...VAULT_QUALITIES] },
      ] as const,
    [variants]
  );

  // An unset filter is left out entirely, so only the chosen ones are stored.
  const set = (key: keyof SummaryFilters, value: string) =>
    setFilters((current) => {
      const next = { ...current, [key]: value };
      if (!value) delete next[key];
      return next;
    });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim()) onSave(name.trim(), filters);
  };

  return (
    <div className="summary-dialog">
      <form onSubmit={submit}>
        <label>
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        </label>
        <label>
          Search text
          <input value={filters.searchQuery ?? ''} onChange={(e) => set('searchQuery', e.target.value)} />
        </label>
        {selects.map(({ key, label, options }) => (
          <label key={key}>
            {label}
            <select value={filters[key] ?? ''} onChange={(e) => set(key, e.target.value)}>
              <option value="">Any</option>
              {options.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </label>
        ))}
        <div className="summary-dialog-actions">
          <button type="button" onClick={onCancel}>
            Cancel
          </button>
          <button type="submit" disabled={!name.trim()}>
            Save
          </button>
        </div>
      </form>
    </div>
  );
}
