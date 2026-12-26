// Keeps lists, settings and owned cards the same on the PC and the online site.
import { isBackupKey } from './listBackup';
import { DEFAULT_TABS } from '../hooks/useTabs';
import { logError, logEvent } from './log';

const PASSWORD_KEY = 'marvelSnapSyncPassword';
// What both sides held after the last sync: tells apart "changed here" from
// "changed elsewhere".
const BASE_KEY = 'marvelSnapSyncBase';

// The tab and filters you left open stay per device; the settings sync.
const DEVICE_KEYS = ['marvelSnapListView'];

export const isSyncKey = (k: string) =>
  !DEVICE_KEYS.includes(k) && (isBackupKey(k) || k === 'marvelSnapOwned' || k === 'marvelSnapAcquisitionDates');

type Data = Record<string, string>;

const WRONG_PASSWORD = 'Wrong password.';

const API = () =>
  window.location.hostname === 'localhost' ? 'https://only-variants.vercel.app/api/sync' : '/api/sync';

function asList(value: string | undefined): unknown[] | null {
  try {
    const parsed: unknown = JSON.parse(value ?? '[]');
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

const idOf = (item: unknown) =>
  item && typeof item === 'object' && 'id' in item ? String(item.id) : JSON.stringify(item);

/**
 * The value to keep for one key. Lists are merged item by item, so additions
 * and removals from both sides survive; anything else goes to the side that
 * changed. Without a base (first sync) lists are joined and the online value
 * wins the rest.
 */
export function mergeValue(base: string | undefined, local: string | undefined, remote: string | undefined) {
  if (local === remote) return local;
  if (base !== undefined && local === base) return remote;
  if (base !== undefined && remote === base) return local;
  if (local === undefined) return remote;
  if (remote === undefined) return local;
  const [b, l, r] = [asList(base), asList(local), asList(remote)];
  if (!b || !l || !r) return base === undefined ? remote : local;
  const byId = (items: unknown[]) => new Map(items.map((i) => [idOf(i), i]));
  const [bm, lm, rm] = [byId(b), byId(l), byId(r)];
  const merged: unknown[] = [];
  for (const id of new Set([...rm.keys(), ...lm.keys()])) {
    // Known before and now missing on one side: it was removed there.
    if (bm.has(id) && (!lm.has(id) || !rm.has(id))) continue;
    const mine = lm.get(id);
    const changedHere = mine !== undefined && JSON.stringify(mine) !== JSON.stringify(bm.get(id));
    merged.push(changedHere && bm.has(id) ? mine : (rm.get(id) ?? mine));
  }
  return JSON.stringify(merged);
}

function readLocal(): Data {
  const data: Data = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && isSyncKey(key)) data[key] = localStorage.getItem(key)!;
  }
  return data;
}

function readBase(): Data {
  try {
    return JSON.parse(localStorage.getItem(BASE_KEY) ?? '{}');
  } catch {
    return {};
  }
}

export const getSyncPassword = () => localStorage.getItem(PASSWORD_KEY) ?? '';

export function setSyncPassword(password: string) {
  localStorage.removeItem(BASE_KEY);
  if (password) localStorage.setItem(PASSWORD_KEY, password);
  else localStorage.removeItem(PASSWORD_KEY);
}

export const hasLocalChanges = () => {
  const [local, base] = [readLocal(), readBase()];
  return [...new Set([...Object.keys(local), ...Object.keys(base)])].some((k) => local[k] !== base[k]);
};

// Tabs nobody has touched yet: a browser just opened has these.
const UNTOUCHED_TABS = JSON.stringify(DEFAULT_TABS);

/** Pulls, merges and pushes. True when something on this device changed. */
export async function sync(attempt = 1): Promise<boolean> {
  const headers = {
    Authorization: `Bearer ${encodeURIComponent(getSyncPassword())}`,
    'Content-Type': 'application/json',
  };
  const response = await fetch(API(), { headers });
  if (response.status === 429) throw new Error('Too many wrong passwords. Try again in 15 minutes.');
  if (response.status === 401) throw new Error(WRONG_PASSWORD);
  if (!response.ok) throw new Error(`Sync isn't available (${response.status}).`);
  const { data: remote, version }: { data: Data; version?: string } = await response.json();

  const local = readLocal();
  // An empty database must never look like "everything was deleted".
  const base = Object.keys(remote).length ? readBase() : {};
  const next: Data = {};
  const upload: Record<string, string | null> = {};

  for (const key of new Set([...Object.keys(local), ...Object.keys(remote)])) {
    // Untouched tabs aren't a choice: joining them would bring back a default
    // tab deleted elsewhere.
    const untouched = key === 'marvelSnapTabs' && !(key in base) && key in remote && local[key] === UNTOUCHED_TABS;
    const value = untouched ? remote[key] : mergeValue(base[key], local[key], remote[key]);
    if (value !== undefined) next[key] = value;
    if (value !== remote[key]) upload[key] = value ?? null;
  }

  if (Object.keys(upload).length) {
    const saved = await fetch(API(), { method: 'PUT', headers, body: JSON.stringify({ data: upload, version }) });
    // Another device saved in the meantime: start again from what it wrote.
    if (saved.status === 409 && attempt < 4) return sync(attempt + 1);
    if (!saved.ok) throw new Error(`Sync couldn't save (${saved.status}).`);
    logEvent('Sync: changes sent');
  }

  // Only now touch this device, all at once: a failed upload changes nothing
  // here, and what changed during the upload is merged in, not overwritten.
  let changedHere = false;
  const now = readLocal();
  for (const key of new Set([...Object.keys(local), ...Object.keys(remote)])) {
    const value = mergeValue(local[key], now[key], next[key]);
    if (value === now[key]) continue;
    changedHere = true;
    if (value === undefined) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  }
  localStorage.setItem(BASE_KEY, JSON.stringify(next));
  if (changedHere) logEvent('Sync: changes received');
  return changedHere;
}

// Why the last sync failed; empty while it works.
let problem = '';
const listeners = new Set<() => void>();
const setProblem = (next: string) => {
  if (next && next !== problem) logError('Sync', next);
  if (!next && problem) logEvent('Sync works again');
  problem = next;
  listeners.forEach((l) => l());
};
export const getSyncProblem = () => problem;
export const subscribeSyncProblem = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/**
 * Syncs when the app opens or gets the focus back, and shortly after a change.
 * The page reloads when something arrived from elsewhere.
 */
export function startSync() {
  let busy = false;
  // Not tried again until it's changed.
  let refused = '';
  const go = async () => {
    const password = getSyncPassword();
    if (busy || !password || password === refused) return;
    busy = true;
    try {
      const changed = await sync();
      setProblem('');
      if (changed) window.location.reload();
    } catch (err) {
      // Everything keeps working from this browser; Settings says why.
      const message = err instanceof TypeError ? "Can't reach the online copy." : (err as Error).message;
      if (message === WRONG_PASSWORD) refused = password;
      setProblem(message);
    } finally {
      busy = false;
    }
  };
  // The owned cards are written while the app loads, so look again shortly.
  void go();
  window.addEventListener('focus', () => void go());
  window.setInterval(() => getSyncPassword() && hasLocalChanges() && void go(), 5000);
}
