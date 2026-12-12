// Historical polities from aourednik/historical-basemaps. The upstream
// snapshots become time slices: a polity whose name, overlord and border are
// unchanged across consecutive snapshots is one row, valid from the first of
// those years until the snapshot where it changes.
import { existsSync } from 'node:fs';

import {
  assignIds,
  collection,
  digest,
  hueFromString,
  LAND,
  NATURAL_EARTH,
  PRECISION,
  RAW,
  readJson,
  run,
  slug,
  TMP,
  writeJson,
} from '../common.mjs';
import { correct, EXTRA_YEARS } from './historical-corrections.mjs';

export const key = 'historical';
export const attribution = 'Historical polities: aourednik/historical-basemaps, GPL-3.0\n  https://github.com/aourednik/historical-basemaps\n  with corrections in scripts/divisions/historical-corrections.mjs';

/** Snapshot years available upstream. */
const YEARS = [1500, 1530, 1600, 1650, 1700, 1715, 1783, 1800, 1815, 1880, 1900, 1914, 1920, 1938, 1945, 1960, 1994, 2010];
/** Upstream years plus corrected copies in between. */
const SNAPSHOTS = [...YEARS, ...EXTRA_YEARS].toSorted((a, b) => a - b);
const UPSTREAM = 'https://raw.githubusercontent.com/aourednik/historical-basemaps/master/geojson';

export const downloads = [
  ...YEARS.map((year) => [`historical/world_${year}`, `${UPSTREAM}/world_${year}.geojson`]),
  // Shapes for the corrections (historical-corrections.mjs).
  ['ne_10m_admin_0_countries', `${NATURAL_EARTH}/ne_10m_admin_0_countries.geojson`],
  ['ne_10m_admin_0_disputed_areas', `${NATURAL_EARTH}/ne_10m_admin_0_disputed_areas.geojson`],
];

/**
 * Simplification tolerance in metres. Fixed rather than a percentage, so a
 * border unchanged between snapshots simplifies to the same line in both.
 */
const TOLERANCE = 16_000;
/**
 * Tolerance for corrected rows (they carry a `note`): their shapes come from
 * Natural Earth and include small territories (the Gaza Strip is 10 km wide).
 */
const CORRECTED_TOLERANCE = 1000;

const polygonsOf = (geometry) => geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;

/** Planar ring area in square degrees; only compared with others nearby. */
function ringArea(ring) {
  let sum = 0;
  for (let index = 0, previous = ring.length - 1; index < ring.length; previous = index++) {
    sum += (ring[previous][0] - ring[index][0]) * (ring[previous][1] + ring[index][1]);
  }
  return Math.abs(sum / 2);
}

/**
 * Cuts the corrected territories out of the named upstream polygon: each
 * territory is clipped to it and erased from it, so neighbours are untouched.
 * Slivers left where the two sources' borders differ are dropped.
 */
async function cutOut(year, features, cut, cutFrom) {
  const target = `${TMP}/historical-${year}-target.json`;
  const pieces = `${TMP}/historical-${year}-cut.json`;
  writeJson(target, collection(features.filter(({ properties }) => properties.NAME === cutFrom)));
  writeJson(pieces, collection(cut));
  await run(`-i ${pieces} -clip ${target} -o ${pieces}.out geojson-type=FeatureCollection`);
  await run(`-i ${target} -erase ${pieces} -o ${target}.out geojson-type=FeatureCollection`);
  const remainder = readJson(`${target}.out`).features.map((feature) => {
    const polygons = polygonsOf(feature.geometry);
    const largest = Math.max(...polygons.map((polygon) => ringArea(polygon[0])));
    const kept = polygons.filter((polygon) => ringArea(polygon[0]) >= largest / 100);
    return { ...feature, geometry: { coordinates: kept, type: 'MultiPolygon' } };
  });
  return [
    ...features.filter(({ properties }) => properties.NAME !== cutFrom),
    ...remainder,
    ...readJson(`${pieces}.out`).features,
  ];
}

/** One snapshot: corrected, renamed fields, simplified with its neighbours, clipped to land. */
async function snapshot(year) {
  const base = YEARS.findLast((upstream) => upstream <= year);
  const input = `${RAW}/historical/world_${base}.geojson`;
  // A missing year would read as an empty world: every row would end there
  // and restart under new ids. Fail instead (`npm run data:fetch`).
  if (!existsSync(input)) throw new Error(`historical: missing ${input}`);
  const corrected = correct(year, readJson(input).features);
  const features = corrected.cut ?
    await cutOut(year, corrected.features, corrected.cut, corrected.cutFrom) :
    corrected.features;
  // Present on every feature, or mapshaper's -filter-fields fails.
  // eslint-disable-next-line unicorn/no-null -- JSON has no undefined
  const fields = { NOTE: null, SOURCE: null };
  const prepared = `${TMP}/historical-${year}-input.json`;
  writeJson(prepared, collection(features.map((feature) => ({ ...feature, properties: { ...fields, ...feature.properties } }))));

  const output = `${TMP}/historical-${year}.geojson`;
  await run(`-i ${prepared} -filter 'NAME != null' -filter-fields NAME,SUBJECTO,PARTOF,BORDERPRECISION,NOTE,SOURCE -rename-fields name=NAME,suzerain=SUBJECTO,partOf=PARTOF,precision=BORDERPRECISION,note=NOTE,source=SOURCE -simplify variable interval="note ? ${CORRECTED_TOLERANCE} : ${TOLERANCE}" keep-shapes -clip ${LAND} -o ${output} ${PRECISION}`);
  const result = readJson(output).features;
  for (const { properties } of result) {
    for (const [field, value] of Object.entries(properties)) {
      if (value === null) delete properties[field];
      else if (typeof value === 'string') properties[field] = value.trim();
    }
  }
  return result;
}

export async function importRows() {
  /** Rows still valid at the current snapshot, by content key. */
  const open = new Map();
  const rows = [];
  for (const year of SNAPSHOTS) {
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
