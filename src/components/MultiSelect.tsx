import { useCallback, useEffect, useRef, useState } from 'react';
import { usePressOutside } from '../hooks/usePressOutside';

interface MultiSelectProps {
  label: string;
  allLabel: string;
  values: string[];
  options: string[];
  onChange: (values: string[]) => void;
}

/** A dropdown with checkboxes; no value chosen means all. */
export default function MultiSelect({ label, allLabel, values, options, onChange }: MultiSelectProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  const close = useCallback(() => setOpen(false), []);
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
      <button type="button" className="multi-select-open" aria-label={label} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span>{values.length === 0 ? allLabel : values.length === 1 ? values[0] : `${values.length} selected`}</span>
        <span aria-hidden="true">▾</span>
      </button>
      {open && (
        <div className="multi-select-list">
          {options.map((option) => (
            <label key={option}>
              <input type="checkbox" checked={values.includes(option)} onChange={() => toggle(option)} />
              {option}
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
