import { useCallback, useMemo, useState } from 'react';
import type { Variant } from '../types/variant';
import { latestCards } from '../utils/latest';

const KEY = 'marvelSnapLatestSeen';

/** The latest cards, and whether some came after the last visit to their page. */
export function useLatest(all: Variant[]) {
  const { cards, newest, batch } = useMemo(() => latestCards(all), [all]);
  const [seen, setSeen] = useState(() => localStorage.getItem(KEY) ?? '');
  const hasNew = newest > seen;

  const markSeen = useCallback(() => {
    // Never back: this copy of the data can be older than the one last seen.
    if (!hasNew) return;
    localStorage.setItem(KEY, newest);
    setSeen(newest);
  }, [hasNew, newest]);

  return { cards, batch, hasNew, markSeen };
}
