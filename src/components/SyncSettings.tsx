import { useState } from 'react';
import { getSyncPassword, setSyncPassword, sync } from '../utils/sync';

/** Turns syncing on for this device with the owner's password. */
export default function SyncSettings() {
  const [connected, setConnected] = useState(() => !!getSyncPassword());
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');

  const connect = async (e: React.FormEvent) => {
    e.preventDefault();
    setSyncPassword(password);
    setMessage('Connecting…');
    try {
      if (await sync()) window.location.reload();
      setConnected(true);
      setPassword('');
      setMessage('');
    } catch (err) {
      setSyncPassword('');
      setMessage(err instanceof Error ? err.message : String(err));
    }
  };

  const disconnect = () => {
    setSyncPassword('');
    setConnected(false);
  };

  return (
    <section className="settings-section">
      <h2>Sync</h2>
      <div className="settings-sync-row">
        <p className="settings-section-desc">Same lists, settings and owned cards on your PC and online.</p>
        {connected ? (
          <div className="settings-backup-actions">
            <span className="settings-sync-state">Syncing</span>
            <button type="button" className="settings-btn" onClick={disconnect}>
              Disconnect
            </button>
          </div>
        ) : (
          <form className="settings-backup-actions" onSubmit={connect}>
            <input
              type="password"
              className="settings-input"
              aria-label="Sync password"
              placeholder="Sync password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button type="submit" className="settings-btn" disabled={!password}>
              Connect
            </button>
          </form>
        )}
      </div>
      {message && <p role="status">{message}</p>}
    </section>
  );
}
