import { useLayoutEffect, useMemo, useRef, useState } from 'react';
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

// Width of one card in the card grid right now (see VariantsList.css).
function gridCardWidth() {
  const root = document.documentElement;
  const cols = Number(root.dataset.cardCols) || 4;
  const gap = document.querySelector('.app.hide-card-details') ? 12 : 24;
  return (Math.min(root.clientWidth, 2100) - 40 - gap * (cols - 1)) / cols;
}

// A real VariantCard, given a config in which the sample card has exactly one
// status, so what shows here is what that row does on the actual pages.
export default function CardStylePreview({ allVariants, statuses, statusKey, onStatusChange }: CardStylePreviewProps) {
  const config = useCardConfig();
  // The ribbon and text have fixed pixel sizes, so the sample is laid out at
  // the grid's card width and zoomed as a whole to keep the same proportions.
  const boxRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ width: number; zoom: number }>();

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

  const hasVariant = !!variant;
  useLayoutEffect(() => {
    const fit = () => {
      const available = boxRef.current?.clientWidth ?? 0;
      const width = gridCardWidth();
      setSize(available > 0 && width > 0 ? { width, zoom: available / width } : undefined);
    };
    fit();
    window.addEventListener('resize', fit);
    // Cards per row is updated after the resize event, so watch it too.
    const columns = new MutationObserver(fit);
    columns.observe(document.documentElement, { attributeFilter: ['data-card-cols'] });
    return () => {
      window.removeEventListener('resize', fit);
      columns.disconnect();
    };
  }, [hasVariant]);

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
      <div className="css-live-preview-card" ref={boxRef}>
        <div style={size}>
          <CardConfigProvider value={previewConfig}>
            <VariantCard variant={variant} isOwned={statusKey === 'owned'} />
          </CardConfigProvider>
        </div>
      </div>
    </aside>
  );
}
