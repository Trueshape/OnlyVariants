import { useRef } from 'react';
import { Download, Upload } from 'lucide-react';
import type { Variant } from '../types/variant';
import type { TabDef } from '../hooks/useTabs';
import type { UseStatusStyles } from '../hooks/useStatusStyles';
import type { UseBadgeColors } from '../hooks/useBadgeColors';
import type { CardFrame } from '../hooks/useCardFrame';
import { exportLists, importLists } from '../utils/listBackup';
import SyncSettings from './SyncSettings';
import CardStyleSettings from './CardStyleSettings';
import BadgeColorSettings from './BadgeColorSettings';
import LogSettings from './LogSettings';
import { logError } from '../utils/log';
import '../styles/SettingsPage.css';

interface SettingsPageProps {
  allVariants: Variant[];
  allTabs: TabDef[];
  listTabs: TabDef[];
  statusStyles: UseStatusStyles;
  badgeColors: UseBadgeColors;
  cardFrame: CardFrame;
  onCardFrameChange: (frame: CardFrame) => void;
}

export default function SettingsPage({
  allVariants,
  allTabs,
  listTabs,
  statusStyles,
  badgeColors,
  cardFrame,
  onCardFrameChange,
}: SettingsPageProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const onPickFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // allow re-picking the same file
    if (!file) return;
    if (!window.confirm('Replace your lists, tabs and settings with the ones in the file?')) return;
    try {
      await importLists(file);
    } catch (err) {
      logError('Import', err);
      window.alert(`Import failed: ${err instanceof Error ? err.message : err}`);
    }
  };

  return (
    <div className="settings-page">
      <h1>Settings</h1>

      <div className="settings-top">
        <SyncSettings />
        <div className="settings-divider" />
        <section className="settings-section">
          <h2>Backup</h2>
          <p className="settings-section-desc">Save your lists, tabs and settings to a file to restore them elsewhere.</p>
          <div className="settings-backup-actions">
            <button type="button" className="settings-btn" onClick={exportLists}>
              <Download size={16} />
              Export to file
            </button>
            <button type="button" className="settings-btn" onClick={() => fileInputRef.current?.click()}>
              <Upload size={16} />
              Import from file
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={onPickFile}
            />
          </div>
        </section>
      </div>

      <section className="settings-section">
        <CardStyleSettings
          allVariants={allVariants}
          allTabs={allTabs}
          listTabs={listTabs}
          statusStyles={statusStyles}
          cardFrame={cardFrame}
          onCardFrameChange={onCardFrameChange}
        />
      </section>

      <section className="settings-section">
        <BadgeColorSettings badgeColors={badgeColors} />
      </section>

      <section className="settings-section">
        <LogSettings />
      </section>
    </div>
  );
}
