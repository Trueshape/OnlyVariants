// The release status is computed when the list is scraped, so it goes stale as
// dates pass (or when the scrape fails). Recompute it from the saved data -
// no network needed - before the app starts.
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { releasePastDated } from './lib/releaseStatus.js';

const publicDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '../public');
const variants = JSON.parse(fs.readFileSync(path.join(publicDir, 'variants.json'), 'utf-8'));
const changed = releasePastDated(variants, Date.now());

if (changed > 0) {
  const json = JSON.stringify(variants, null, 2);
  fs.writeFileSync(path.join(publicDir, 'variants.json'), json);
  fs.writeFileSync(path.join(publicDir, 'variants-complete.json'), json);
  // A new version makes the app drop its cached copy.
  const meta = {
    version: crypto.createHash('sha256').update(json).digest('hex').slice(0, 16),
    count: variants.length,
    generatedAt: new Date().toISOString(),
  };
  fs.writeFileSync(path.join(publicDir, 'variants-meta.json'), JSON.stringify(meta, null, 2));
}

console.log(`✅ Stato di rilascio controllato: ${changed} varianti passate a "released"\n`);
