import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { Variant } from '../types/variant';
import type { TabDef } from '../hooks/useTabs';
import type { IndicatorStyle, StatusStyle, UseStatusStyles } from '../hooks/useStatusStyles';
import {
  BAR_OFFSET_MAX,
  BAR_TEXT_MAX,
  BAR_TEXT_MIN,
  BAR_WIDTH_MIN,
  RIBBON_SIZE_MAX,
  RIBBON_SIZE_MIN,
  type CardFrame,
} from '../hooks/useCardFrame';
import { usePressOutside } from '../hooks/usePressOutside';
import CardStylePreview from './CardStylePreview';
import '../styles/CardStyleSettings.css';

interface CardStyleSettingsProps {
  allVariants: Variant[];
  /** Every tab (view + list), for the "show on" checklist. */
  allTabs: TabDef[];
  listTabs: TabDef[];
  statusStyles: UseStatusStyles;
  cardFrame: CardFrame;
  onCardFrameChange: (frame: CardFrame) => void;
}

export default function CardStyleSettings({
  allVariants,
  allTabs,
  listTabs,
  statusStyles,
  cardFrame,
  onCardFrameChange,
}: CardStyleSettingsProps) {
  const rows = useMemo(
    () => [
      { key: 'owned', label: 'Owned' },
      { key: 'unowned', label: 'Unowned' },
      { key: 'unreleased', label: 'Unreleased' },
      ...listTabs.map((t) => ({ key: t.id, label: t.name })),
    ],
    [listTabs]
  );
  // The preview follows the row being edited.
  const [previewKey, setPreviewKey] = useState('unreleased');

  return (
    <div className="card-style-settings">
      <div className="css-header">
        <h2>Card styles</h2>
      </div>

      <div className="css-frame-options">
        <label className="css-checkbox">
          <input
            type="checkbox"
            checked={cardFrame.background}
            onChange={(e) => onCardFrameChange({ ...cardFrame, background: e.target.checked })}
          />
          Card background
        </label>
        <label className="css-checkbox">
          <input
            type="checkbox"
            checked={cardFrame.border}
            onChange={(e) => onCardFrameChange({ ...cardFrame, border: e.target.checked })}
          />
          Card border
        </label>
        <SizeSlider
          label="Ribbon size"
          min={RIBBON_SIZE_MIN}
          max={RIBBON_SIZE_MAX}
          value={cardFrame.ribbonSize}
          onChange={(ribbonSize) => onCardFrameChange({ ...cardFrame, ribbonSize })}
        />
        <SizeSlider
          label="Bar width"
          min={BAR_WIDTH_MIN}
          max={1}
          value={cardFrame.background ? 1 : cardFrame.barWidth}
          onChange={(barWidth) => onCardFrameChange({ ...cardFrame, barWidth })}
          disabledReason={cardFrame.background ? 'Turn off Card background to change the bar width' : undefined}
        />
        <SizeSlider
          label="Bar text size"
          min={BAR_TEXT_MIN}
          max={BAR_TEXT_MAX}
          value={cardFrame.barTextSize}
          onChange={(barTextSize) => onCardFrameChange({ ...cardFrame, barTextSize })}
        />
        <SizeSlider
          label="Bar offset"
          min={0}
          max={BAR_OFFSET_MAX}
          step={0.005}
          value={cardFrame.barOffset}
          onChange={(barOffset) => onCardFrameChange({ ...cardFrame, barOffset })}
        />
      </div>

      <div className="css-layout">
        <div className="css-table">
          <div className="css-row css-row-head">
            <span>Status</span>
            <span>Border</span>
            <span>Indicator</span>
            <span>Show on</span>
            <span />
          </div>
          {rows.map((row) => (
            <StatusRowEditor
              key={row.key}
              rowKey={row.key}
              label={row.label}
              allTabs={allTabs}
              statusStyles={statusStyles}
              onInteract={() => setPreviewKey(row.key)}
            />
          ))}
        </div>
        <CardStylePreview
          allVariants={allVariants}
          statuses={rows}
          statusKey={previewKey}
          onStatusChange={setPreviewKey}
        />
      </div>
    </div>
  );
}

interface SizeSliderProps {
  label: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  onChange: (value: number) => void;
  /** Set to disable the slider; shown as its tooltip. */
  disabledReason?: string;
}

function SizeSlider({ label, min, max, step = 0.01, value, onChange, disabledReason }: SizeSliderProps) {
  return (
    <label className="css-checkbox" title={disabledReason}>
      {label}
      <input
        type="range"
        className="css-opacity-slider"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={!!disabledReason}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <span className="css-opacity-value">{Number((value * 100).toFixed(1))}%</span>
    </label>
  );
}

interface StatusRowEditorProps {
  rowKey: string;
  label: string;
  allTabs: TabDef[];
  statusStyles: UseStatusStyles;
  /** Any click or change in the row. */
  onInteract: () => void;
}

function StatusRowEditor({ rowKey, label, allTabs, statusStyles, onInteract }: StatusRowEditorProps) {
  const style = statusStyles.get(rowKey);
  const customized = statusStyles.isCustomized(rowKey);

  const showOnRef = useRef<HTMLDetailsElement | null>(null);
  const [showOnOpen, setShowOnOpen] = useState(false);
  const closeShowOn = useCallback(() => setShowOnOpen(false), [setShowOnOpen]);
  usePressOutside(showOnRef, closeShowOn, showOnOpen);
  useEffect(() => {
    if (!showOnOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeShowOn();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showOnOpen, closeShowOn]);

  const shownOn = allTabs.filter((t) => !style.hiddenOnTabs.includes(t.id));

  const update = (patch: Partial<StatusStyle>) => {
    statusStyles.set(rowKey, { ...style, ...patch });
  };

  return (
    <div className="css-row" onClick={onInteract} onChange={onInteract}>
      <span className="css-label">{label}</span>

      <div className="css-cell css-border-cell">
        <label className="css-checkbox">
          <input
            type="checkbox"
            checked={style.border.enabled}
            onChange={(e) => update({ border: { ...style.border, enabled: e.target.checked } })}
          />
          Border
        </label>
        <input
          type="color"
          className="css-color-input"
          value={style.border.color}
          disabled={!style.border.enabled}
          onChange={(e) => update({ border: { ...style.border, color: e.target.value } })}
          aria-label={`${label} border color`}
        />
      </div>

      <div className="css-cell css-indicator-cell">
        <select
          className="css-style-select"
          value={style.indicator.style}
          onChange={(e) =>
            update({ indicator: { ...style.indicator, style: e.target.value as IndicatorStyle } })
          }
          aria-label={`${label} indicator style`}
        >
          <option value="none">None</option>
          <option value="ribbon">Ribbon</option>
          <option value="bar">Bar</option>
        </select>
        <input
          type="color"
          className="css-color-input"
          value={style.indicator.color}
          disabled={style.indicator.style === 'none'}
          onChange={(e) => update({ indicator: { ...style.indicator, color: e.target.value } })}
          aria-label={`${label} indicator color`}
        />
        <input
          type="range"
          className="css-opacity-slider"
          min={0}
          max={1}
          step={0.05}
          value={style.indicator.opacity}
          disabled={style.indicator.style === 'none'}
          onChange={(e) => update({ indicator: { ...style.indicator, opacity: Number(e.target.value) } })}
          aria-label={`${label} indicator opacity`}
        />
        <span className="css-opacity-value">{Math.round(style.indicator.opacity * 100)}%</span>
        {rowKey === 'unreleased' && style.indicator.style !== 'none' && (
          <select
            className="css-style-select"
            value={style.releaseInfo ?? 'date'}
            onChange={(e) => update({ releaseInfo: e.target.value as StatusStyle['releaseInfo'] })}
            aria-label={`${label} release info`}
          >
            <option value="date">Release date</option>
            <option value="countdown">Days left</option>
          </select>
        )}
      </div>

      <div className="css-cell css-hide-cell">
        <details
          ref={showOnRef}
          className="css-hide-details"
          open={showOnOpen}
          onToggle={(e) => setShowOnOpen(e.currentTarget.open)}
        >
          <summary>
            {shownOn.length === allTabs.length ? 'All tabs' : shownOn.length === 1 ? shownOn[0].name : `${shownOn.length} tabs`}
          </summary>
          <div className="css-hide-options">
            <div className="css-hide-actions">
              <button type="button" onClick={() => update({ hiddenOnTabs: [] })}>
                All
              </button>
              <button type="button" onClick={() => update({ hiddenOnTabs: allTabs.map((t) => t.id) })}>
                None
              </button>
            </div>
            {allTabs.map((tab) => (
              <label key={tab.id} className="css-hide-option">
                <input
                  type="checkbox"
                  checked={!style.hiddenOnTabs.includes(tab.id)}
                  onChange={(e) =>
                    update({
                      hiddenOnTabs: !e.target.checked
                        ? [...style.hiddenOnTabs, tab.id]
                        : style.hiddenOnTabs.filter((id) => id !== tab.id),
                    })
                  }
                />
                {tab.name}
              </label>
            ))}
          </div>
        </details>
      </div>

      <div className="css-cell css-reset-cell">
        <button
          type="button"
          className="css-reset-btn"
          onClick={() => statusStyles.reset(rowKey)}
          disabled={!customized}
          title={customized ? `Reset ${label} to its default style` : `${label} already uses its default style`}
        >
          <RotateCcw size={18} />
        </button>
      </div>
    </div>
  );
}
