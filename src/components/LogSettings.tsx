import { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { clearLog, getLog, subscribeLog } from '../utils/log';

/** The events and errors of this browser, live. */
export default function LogSettings() {
  const log = useSyncExternalStore(subscribeLog, getLog);
  const box = useRef<HTMLPreElement>(null);
  const atEnd = useRef(true);
  const [copied, setCopied] = useState(false);

  // Follows the last line, unless you scrolled up.
  useLayoutEffect(() => {
    if (box.current && atEnd.current) box.current.scrollTop = box.current.scrollHeight;
  }, [log]);

  const copy = async () => {
    await navigator.clipboard.writeText(log);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <>
      <h2 id="log-title">Log</h2>
      <p className="settings-section-desc">Events and errors on this browser, live.</p>
      <pre
        ref={box}
        className="settings-log"
        role="log"
        tabIndex={0}
        aria-labelledby="log-title"
        onScroll={({ currentTarget: b }) => {
          atEnd.current = b.scrollHeight - b.scrollTop - b.clientHeight < 40;
        }}
      >
        {log || 'Nothing yet.'}
      </pre>
      <div className="settings-backup-actions">
        <button type="button" className="settings-btn" onClick={copy} disabled={!log}>
          {copied ? 'Copied' : 'Copy'}
        </button>
        <button type="button" className="settings-btn" onClick={clearLog} disabled={!log}>
          Clear
        </button>
      </div>
    </>
  );
}
