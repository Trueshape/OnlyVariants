import type { Variant } from '../types/variant';

const DAYS = 30;

/**
 * The cards still to come out that were added to the database in the last 30
 * days, newest first; with none, the last ones added, so there's always something to see. `batch` is how many
 * came with the most recent update.
 */
export function latestCards(all: Variant[], now = Date.now()) {
  const upcoming = all.filter((v) => v.releaseStatus !== 'released');
  const newest = upcoming.reduce((max, v) => (v.addedDate > max ? v.addedDate : max), '');
  const day = newest.slice(0, 10);
  const since = new Date(now - DAYS * 86_400_000).toISOString();
  const cards = upcoming
    .filter((v) => v.addedDate >= since || v.addedDate.slice(0, 10) === day)
    .sort(
      (a, b) =>
        b.addedDate.slice(0, 10).localeCompare(a.addedDate.slice(0, 10)) || a.cardName.localeCompare(b.cardName)
    );
  return { cards, newest, batch: cards.filter((v) => v.addedDate.slice(0, 10) === day).length };
}
