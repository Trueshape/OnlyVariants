import { useState, useSyncExternalStore } from 'react';
import { getSyncPassword, getSyncProblem, setSyncPassword, subscribeSyncProblem, sync } from '../utils/sync';
import { logError, logEvent } from '../utils/log';

/** Turns syncing on for this device with the owner's password. */
export default function SyncSettings() {
  const [connected, setConnected] = useState(() => !!getSyncPassword());
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const problem = useSyncExternalStore(subscribeSyncProblem, getSyncProblem);

  const connect = async (e: React.FormEvent) => {
    e.preventDefault();
    setSyncPassword(password);
    setMessage('Connecting…');
    try {
      if (await sync()) window.location.reload();
      logEvent('Sync turned on');
      setConnected(true);
      setPassword('');
      setMessage('');
    } catch (err) {
      logError('Sync', err);
      setSyncPassword('');
      setMessage(err instanceof Error ? err.message : String(err));
    }
  };

  const disconnect = () => {
    setSyncPassword('');
    setConnected(false);
    logEvent('Sync turned off');
  };

  return (
    <section className="settings-section">
      <h2>Sync</h2>
      <p className="settings-section-desc">Same lists, settings and owned cards on your PC and online.</p>
      {connected ? (
        <div className="settings-backup-actions">
          {problem ? (
            <span className="settings-sync-state settings-sync-problem" role="status">
              Not syncing: {problem} Your changes are kept in this browser.
            </span>
          ) : (
            <span className="settings-sync-state">Syncing</span>
          )}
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
      {message && <p role="status">{message}</p>}
    </section>
  );
}
