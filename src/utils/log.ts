// Events and errors of this browser, shown live in Settings.
const LOG_KEY = 'marvelSnapLog';
const LIMIT = 100_000; // characters: past this, the oldest lines go

const listeners = new Set<() => void>();

export const getLog = () => localStorage.getItem(LOG_KEY) ?? '';

function save(text: string) {
  try {
    localStorage.setItem(LOG_KEY, text);
  } catch {
    // The log must never stop the app.
  }
  listeners.forEach((l) => l());
}

function write(text: string) {
  const now = new Date();
  const time = `${now.toLocaleDateString('sv')} ${now.toTimeString().slice(0, 8)}`;
  let log = `${getLog()}${time}  ${text}\n`;
  if (log.length > LIMIT) log = log.slice(log.indexOf('\n', log.length - LIMIT / 2) + 1);
  save(log);
}

export const logEvent = (text: string) => write(text);
export const logError = (where: string, error: unknown) =>
  write(`ERROR ${where}: ${error instanceof Error ? error.message : error}`);
export const clearLog = () => save('');

export function subscribeLog(listener: () => void) {
  listeners.add(listener);
  window.addEventListener('storage', listener); // written by another tab
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

/** Also records the errors nobody handles. */
export function startLog() {
  window.addEventListener('error', (e) => logError('Page', e.error ?? e.message));
  window.addEventListener('unhandledrejection', (e) => logError('Page', e.reason));
  logEvent('App opened');
}
