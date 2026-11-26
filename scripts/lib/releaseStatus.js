/**
 * Mark as released every variant whose release date has passed (same rule the
 * scraper applies). Mutates the entries and returns how many changed.
 */
export function releasePastDated(variants, now) {
  let changed = 0;
  for (const v of variants) {
    if (v.releaseStatus !== 'released' && v.releaseDate && Date.parse(v.releaseDate) <= now) {
      v.releaseStatus = 'released';
      changed++;
    }
  }
  return changed;
}
