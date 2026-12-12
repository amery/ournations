// data/divisions/ → public/data/<key>.geojson (served; published to R2) and
// data/manifest.json (bundled into the app). Needs only the committed rows,
// not data-raw/, except for mapshaper scratch space.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import {
  checkRows,
  MANIFEST,
  OUT,
  readRows,
  timeline,
  TMP,
  writeCollection,
} from './common.mjs';
import { MODULES } from './divisions/index.mjs';

rmSync(OUT, { force: true, recursive: true });
mkdirSync(TMP, { recursive: true });

const manifest = {};
for (const module of MODULES) {
  const rows = checkRows(module.key, readRows(module.key));
  const served = module.build ? await module.build(rows) : rows;
  writeCollection(path.join(OUT, `${module.key}.geojson`), served);
  const years = timeline(rows);
  if (years.length > 0) manifest[module.key] = { timeline: years };
  console.log(`built ${module.key}: ${served.length} features`);
}

// No timestamp: identical rows give identical output (and release hash).
writeFileSync(MANIFEST, `${JSON.stringify(manifest, undefined, 2)}\n`);
writeFileSync(path.join(OUT, 'ATTRIBUTION.txt'), [
  'Our Nations data — https://ournations.earth',
  '',
  ...MODULES.map((module) => module.attribution),
  '',
].join('\n'));
