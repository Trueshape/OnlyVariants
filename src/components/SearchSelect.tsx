import { useCallback, useRef, useState } from 'react';
import { usePressOutside } from '../hooks/usePressOutside';

interface SearchSelectProps {
  value: string;
  allLabel: string;
  options: { value: string; hint?: string }[];
  onChange: (value: string) => void;
}

/**
 * A dropdown you can type in to narrow the choices; 'all' means no choice.
 * The list is ten rows tall and scrolls.
 */
export default function SearchSelect({ value, allLabel, options, onChange }: SearchSelectProps) {
  // What's been typed; null while the list is closed.
  const [query, setQuery] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement | null>(null);
  const close = useCallback(() => setQuery(null), []);
  usePressOutside(ref, close, query !== null);

  const shown =
    query === null ? [] : options.filter((o) => o.value.toLowerCase().includes(query.toLowerCase()));

  const pick = (next: string) => {
    onChange(next);
    close();
  };

  return (
    <div className="search-select" ref={ref}>
      <input
        aria-label={allLabel}
        placeholder={allLabel}
        value={query ?? (value === 'all' ? '' : value)}
        onFocus={() => setQuery('')}
        onClick={() => query === null && setQuery('')}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape' || e.key === 'Tab') close();
          if (e.key === 'Enter' && shown.length) pick(shown[0].value);
        }}
      />
      {value !== 'all' && query === null && (
        <button type="button" className="search-select-clear" onClick={() => pick('all')} aria-label={`Clear: ${allLabel}`}>
          ×
        </button>
      )}
      {query !== null && (
        <ul className="search-select-list">
          {[{ value: 'all', hint: undefined }, ...shown].map((o) => (
            <li key={o.value}>
              <button type="button" tabIndex={-1} onClick={() => pick(o.value)}>
                <span>{o.value === 'all' ? allLabel : o.value}</span>
                <small>{o.hint}</small>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
