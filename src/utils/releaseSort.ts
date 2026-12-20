type Dated = { releaseStatus: string; releaseDate?: string };

// Released cards come first and unknown dates last in both directions. Among
// upcoming cards "newest" means the next one out, so their order is the reverse
// of the released ones.
export function compareByRelease(a: Dated, b: Dated, newest: boolean): number {
  const isOut = (v: Dated) => v.releaseStatus === 'released';
  if (isOut(a) !== isOut(b)) return isOut(a) ? -1 : 1;
  if (!a.releaseDate || !b.releaseDate) return Number(!a.releaseDate) - Number(!b.releaseDate);
  const dir = newest === isOut(a) ? -1 : 1;
  return dir * (new Date(a.releaseDate).getTime() - new Date(b.releaseDate).getTime());
}
