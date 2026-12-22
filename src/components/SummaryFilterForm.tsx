import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type { Variant } from '../types/variant';
import { VAULT_QUALITIES } from '../hooks/useBadgeColors';
import { VAULT_SOURCE_LABEL } from '../utils/vaultFilter';
import { toValues, type CustomFilter, type FilterRules } from '../utils/summaryFilters';

interface SummaryFilterFormProps {
  initial?: CustomFilter;
  variants: Variant[];
  lists: { key: string; name: string }[];
  onSave: (name: string, filters: FilterRules) => void;
  onCancel: () => void;
}

const unique = (values: (string | undefined)[]) =>
  [...new Set(values.map((v) => v?.trim()).filter((v): v is string => !!v))].sort();

export default function SummaryFilterForm({ initial, variants, lists, onSave, onCancel }: SummaryFilterFormProps) {
  const [name, setName] = useState(initial?.name ?? '');
  const [filters, setFilters] = useState<FilterRules>(initial?.filters ?? {});

  const selects = useMemo(
    () =>
      [
        { key: 'listFilter', label: 'My list', options: lists.map((l) => l.key) },
        { key: 'characterFilter', label: 'Character', options: unique(variants.map((v) => v.cardName)) },
        { key: 'artistFilter', label: 'Artist', options: unique(variants.flatMap((v) => v.artName?.split(',') ?? [])) },
        { key: 'themeFilter', label: 'Variant', options: unique(variants.map((v) => v.variantName)) },
        { key: 'sourceFilter', label: 'Source', options: [...unique(variants.map((v) => v.source)), VAULT_SOURCE_LABEL] },
        { key: 'rarityFilter', label: 'Rarity', options: ['Rare', 'SuperRare', 'Spotlight', 'Ultimate', 'Unknown'] },
        { key: 'vaultQualityFilter', label: 'Vault quality', options: [...VAULT_QUALITIES] },
      ] as const,
    [variants, lists]
  );

  const optionName = (value: string) => lists.find((l) => l.key === value)?.name ?? value;

  // An unset filter is left out entirely, so only the chosen ones are stored.
  const set = (key: keyof FilterRules, value: string | string[]) =>
    setFilters((current) => {
      const next = { ...current, [key]: value };
      if (!value.length) delete next[key];
      return next;
    });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim()) onSave(name.trim(), filters);
  };

  return (
    <div className="summary-dialog" role="dialog" aria-modal="true" aria-label={initial ? 'Edit filter' : 'New filter'}>
      <form onSubmit={submit}>
        <label>
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        </label>
        <label>
          Search text
          <input value={filters.searchQuery ?? ''} onChange={(e) => set('searchQuery', e.target.value)} />
        </label>
        {selects.map(({ key, label, options }) => {
          const chosen = toValues(filters[key]);
          return (
            <div key={key} className="summary-field">
              <label>
                {label}
                <select value="" onChange={(e) => set(key, [...chosen, e.target.value])}>
                  <option value="">{chosen.length ? 'Add another…' : 'Any'}</option>
                  {options
                    .filter((o) => !chosen.includes(o))
                    .map((o) => (
                      <option key={o} value={o}>
                        {optionName(o)}
                      </option>
                    ))}
                </select>
              </label>
              <div className="summary-chips">
                {chosen.map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-label={`Remove ${optionName(value)}`}
                    onClick={() => set(key, chosen.filter((c) => c !== value))}
                  >
                    {optionName(value)} ×
                  </button>
                ))}
              </div>
            </div>
          );
        })}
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
