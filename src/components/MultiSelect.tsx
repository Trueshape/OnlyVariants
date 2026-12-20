import { useCallback, useEffect, useRef, useState } from 'react';
import { usePressOutside } from '../hooks/usePressOutside';

interface MultiSelectProps {
  label: string;
  allLabel: string;
  values: string[];
  options: { value: string; hint?: string }[];
  onChange: (values: string[]) => void;
}

/**
 * A dropdown with checkboxes; no value chosen means all. Ten rows tall, then it
 * scrolls; longer lists can be typed into to narrow them.
 */
export default function MultiSelect({ label, allLabel, values, options, onChange }: MultiSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const ref = useRef<HTMLDivElement | null>(null);
  const close = useCallback(() => {
    setOpen(false);
    setQuery('');
  }, []);
  usePressOutside(ref, close, open);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, close]);

  const toggle = (value: string) =>
    onChange(values.includes(value) ? values.filter((v) => v !== value) : [...values, value]);

  return (
    <div className="multi-select" ref={ref}>
      <button type="button" className="multi-select-open" aria-label={label} aria-expanded={open} onClick={() => (open ? close() : setOpen(true))}>
        <span>{values.length === 0 ? allLabel : values.length === 1 ? values[0] : `${values.length} selected`}</span>
        <span aria-hidden="true">▾</span>
      </button>
      {open && (
        <div className="multi-select-panel">
          {options.length > 10 && (
            <input
              type="text"
              className="multi-select-search"
              aria-label={`Search ${label}`}
              placeholder="Type to search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoFocus
            />
          )}
          <div className="multi-select-list">
            {values.length > 0 && (
              <button type="button" className="multi-select-clear" onClick={() => onChange([])}>
                {allLabel}
              </button>
            )}
            {options
              .filter((o) => o.value.toLowerCase().includes(query.toLowerCase()))
              .map((o) => (
                <label key={o.value}>
                  <input type="checkbox" checked={values.includes(o.value)} onChange={() => toggle(o.value)} />
                  <span>{o.value}</span>
                  <small>{o.hint}</small>
                </label>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
