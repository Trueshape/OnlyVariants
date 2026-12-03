import fs from 'fs';

// A scrape that suddenly yields far fewer variants than last time means the
// source changed format or returned partial data, not that cards vanished.
// Refuse it instead of overwriting the good data the app loads.
export function assertPlausibleCount(count, previousCount) {
  if (count === 0) {
    throw new Error('Nessuna variante decodificata: i dati esistenti non vengono toccati');
  }
  if (previousCount > 0 && count < previousCount * 0.9) {
    throw new Error(
      `Solo ${count} varianti contro ${previousCount} dell'ultimo import: i dati esistenti non vengono toccati`
    );
  }
}

// Write to a temp file, then rename over the target, so a crash mid-write
// never leaves a truncated file behind.
export function writeFileAtomic(file, content) {
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, content);
  fs.renameSync(tmp, file);
}
