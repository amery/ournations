// Historical polities from aourednik/historical-basemaps. The upstream
// snapshots become time slices: a polity whose name, overlord and border are
// unchanged across consecutive snapshots is one row, valid from the first of
// those years until the snapshot where it changes.
import { existsSync } from 'node:fs';

import {
  assignIds,
  digest,
  hueFromString,
  LAND,
  PRECISION,
  RAW,
  readJson,
  run,
  slug,
  TMP,
} from '../common.mjs';

export const key = 'historical';
export const attribution = 'Historical polities: aourednik/historical-basemaps, GPL-3.0\n  https://github.com/aourednik/historical-basemaps';

/** Snapshot years available upstream. */
const YEARS = [1500, 1530, 1600, 1650, 1700, 1715, 1783, 1800, 1815, 1880, 1900, 1914, 1920, 1938, 1945, 1960, 1994, 2010];
const UPSTREAM = 'https://raw.githubusercontent.com/aourednik/historical-basemaps/master/geojson';

export const downloads = YEARS.map((year) => [`historical/world_${year}`, `${UPSTREAM}/world_${year}.geojson`]);

/**
 * Simplification tolerance in metres. Fixed rather than a percentage, so a
 * border unchanged between snapshots simplifies to the same line in both.
 */
const TOLERANCE = 16_000;

/** One snapshot: renamed fields, simplified with its neighbours, clipped to land. */
async function snapshot(year) {
  const input = `${RAW}/historical/world_${year}.geojson`;
  // A missing year would read as an empty world: every row would end there
  // and restart under new ids. Fail instead (`npm run data:fetch`).
  if (!existsSync(input)) throw new Error(`historical: missing ${input}`);
  const output = `${TMP}/historical-${year}.geojson`;
  await run(`-i ${input} -filter 'NAME != null' -filter-fields NAME,SUBJECTO,PARTOF,BORDERPRECISION -rename-fields name=NAME,suzerain=SUBJECTO,partOf=PARTOF,precision=BORDERPRECISION -simplify interval=${TOLERANCE} keep-shapes -clip ${LAND} -o ${output} ${PRECISION}`);
  const features = readJson(output).features;
  for (const { properties } of features) {
    for (const field of ['name', 'partOf', 'suzerain']) {
      if (typeof properties[field] === 'string') properties[field] = properties[field].trim();
    }
  }
  return features;
}

export async function importRows() {
  /** Rows still valid at the current snapshot, by content key. */
  const open = new Map();
  const rows = [];
  for (const year of YEARS) {
    const present = new Set();
    for (const feature of await snapshot(year)) {
      const contentKey = digest([feature.properties, feature.geometry]);
      if (present.has(contentKey)) continue;
      present.add(contentKey);
      if (!open.has(contentKey)) open.set(contentKey, { ...feature, properties: { ...feature.properties, from: year } });
    }
    for (const [contentKey, row] of open) {
      if (present.has(contentKey)) continue;
      row.properties.to = year;
      rows.push(row);
      open.delete(contentKey);
    }
  }
  rows.push(...open.values());

  // Rows of a named polity share an entity. Nameless rows get none (they
  // are unrelated) and an id from their geometry instead.
  const keyed = rows.map((row) => {
    const order = digest(row.geometry);
    const entity = slug(row.properties.name);
    if (entity) row.properties.entity = entity;
    return { order, row, stem: entity || `unnamed-${order.slice(0, 8)}` };
  });
  // Deterministic order before numbering parts that share a name and start year.
  const ordered = keyed
    .toSorted((a, b) =>
      a.stem.localeCompare(b.stem) ||
      a.row.properties.from - b.row.properties.from ||
      a.order.localeCompare(b.order));
  const stems = new Map(ordered.map(({ row, stem }) => [row, stem]));
  return assignIds(ordered.map(({ row }) => row), (row) => `${stems.get(row)}@${row.properties.from}`);
}

/** Served file: rows coloured by suzerain, so an empire's subjects match. */
export function build(rows) {
  return rows.map((row) => ({
    ...row,
    properties: { ...row.properties, hue: hueFromString(row.properties.suzerain || row.properties.name || row.properties.id) },
  }));
}
