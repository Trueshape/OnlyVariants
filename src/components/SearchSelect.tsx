import { useId, useState } from 'react';

interface SearchSelectProps {
  value: string;
  allLabel: string;
  options: { value: string; hint?: string }[];
  onChange: (value: string) => void;
}

/** A dropdown you can type in to narrow the choices; 'all' means no choice. */
export default function SearchSelect({ value, allLabel, options, onChange }: SearchSelectProps) {
  const id = useId();
  // What's being typed; null while the box just shows the current choice.
  const [draft, setDraft] = useState<string | null>(null);

  return (
    <>
      <input
        className="search-select"
        aria-label={allLabel}
        list={id}
        placeholder={value === 'all' ? allLabel : value}
        value={draft ?? (value === 'all' ? '' : value)}
        // Emptied on focus, or the browser would only offer the current choice.
        onFocus={() => setDraft('')}
        onBlur={() => setDraft(null)}
        onChange={(e) => {
          const text = e.target.value;
          const match = options.find((o) => o.value.toLowerCase() === text.toLowerCase());
          if (match) {
            onChange(match.value);
            setDraft(null);
            e.target.blur();
          } else setDraft(text);
        }}
      />
      <datalist id={id}>
        {options.map((o) => (
          <option key={o.value} value={o.value} label={o.hint} />
        ))}
      </datalist>
      {value !== 'all' && draft === null && (
        <button type="button" className="search-select-clear" onClick={() => onChange('all')} aria-label={`Clear: ${allLabel}`}>
          ×
        </button>
      )}
    </>
  );
}
