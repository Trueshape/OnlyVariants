import { useMemo } from 'react';
import { CardConfigProvider } from '../contexts/CardConfigContext';
import { useCardConfig } from '../hooks/useCardConfig';
import { DEFAULT_STYLE } from '../hooks/useStatusStyles';
import type { Variant } from '../types/variant';
import VariantCard from './VariantCard';

interface CardStylePreviewProps {
  allVariants: Variant[];
  statuses: { key: string; label: string }[];
  /** The status the sample card is shown in. */
  statusKey: string;
  onStatusChange: (key: string) => void;
}

// A real VariantCard, given a config in which the sample card has exactly one
// status, so what shows here is what that row does on the actual pages.
export default function CardStylePreview({ allVariants, statuses, statusKey, onStatusChange }: CardStylePreviewProps) {
  const config = useCardConfig();

  const variant = useMemo(() => {
    const sample =
      (statusKey === 'unreleased'
        ? // A dated one, so the release date / days left can be seen.
          allVariants.find((v) => v.releaseStatus === 'unreleased' && v.releaseDate)
        : allVariants.find((v) => v.releaseStatus === 'released')) ?? allVariants[0];
    return sample && { ...sample, sourceUrl: undefined };
  }, [allVariants, statusKey]);

  const previewConfig = useMemo(
    () => ({
      ...config,
      listTabs: config.listTabs.filter((t) => t.id === statusKey),
      listStore: {
        list: () => ({ has: () => true, add: () => {}, remove: () => {}, size: 0, ids: [] }),
        destroy: () => {},
      },
      statusStyles: {
        ...config.statusStyles,
        get: (key: string) => (key === statusKey ? config.statusStyles.get(key) : DEFAULT_STYLE),
      },
    }),
    [config, statusKey]
  );

  if (!variant) return null;

  return (
    <aside className="css-live-preview">
      <label>
        Live preview
        <select className="css-style-select" value={statusKey} onChange={(e) => onStatusChange(e.target.value)}>
          {statuses.map((s) => (
            <option key={s.key} value={s.key}>
              {s.label}
            </option>
          ))}
        </select>
      </label>
      <div className="css-live-preview-card">
        <CardConfigProvider value={previewConfig}>
          <VariantCard variant={variant} isOwned={statusKey === 'owned'} />
        </CardConfigProvider>
      </div>
    </aside>
  );
}
