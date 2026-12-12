// data-raw/ → data/divisions/<key>.geojsonl: the committed dataset, one row
// per line. Run after `npm run data:fetch`; then `npm run data:build`.
//
//   npm run data:import               every division
//   npm run data:import -- historical only the named ones
import { mkdirSync } from 'node:fs';

import { TMP, writeRows } from './common.mjs';
import { MODULES } from './divisions/index.mjs';

const only = process.argv.slice(2);
const unknown = only.filter((key) => !MODULES.some((module) => module.key === key));
if (unknown.length > 0) throw new Error(`unknown division(s): ${unknown.join(', ')}`);

mkdirSync(TMP, { recursive: true });
for (const module of MODULES) {
  if (only.length > 0 && !only.includes(module.key)) continue;
  writeRows(module.key, await module.importRows());
}
