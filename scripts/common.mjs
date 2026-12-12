// Shared helpers for the data scripts.
import mapshaper from 'mapshaper';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

/** Upstream downloads (git-ignored). */
export const RAW = 'data-raw';
/** Scratch space for intermediate files. */
export const TMP = path.join(RAW, '.tmp');
/** The dataset: one file per division, one row per line (committed). */
export const ROWS = 'data/divisions';
/** Files served to the app (git-ignored; published to R2). */
export const OUT = 'public/data';
/** Bundled into the app at build time (committed). */
export const MANIFEST = 'data/manifest.json';
/** Natural Earth land, used to clip everything to the coastline. */
export const LAND = `${RAW}/ne_50m_land.geojson`;
export const PRECISION = 'precision=0.001';

export const NATURAL_EARTH = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson';

export const run = (command) => mapshaper.runCommands(command);
export const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
export const writeJson = (file, value) => {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(value));
};

/** A FeatureCollection of `rows`, for mapshaper or MapLibre. */
export const collection = (rows) => ({ features: rows, type: 'FeatureCollection' });

/** Stable hue (0–359) for a string: FNV-1a. */
export function hueFromString(value) {
  let hash = 2_166_136_261;
  for (const char of String(value)) {
    hash ^= char.codePointAt(0);
    hash = Math.imul(hash, 16_777_619);
  }
  return (hash >>> 0) % 360;
}

/**
 * `Côte d'Ivoire` → `cote-d-ivoire`. Empty when nothing Latin is left
 * (blank or non-Latin names): callers choose their own fallback.
 */
export function slug(value) {
  return String(value ?? '')
    .normalize('NFKD')
    .replaceAll(/\p{M}/gu, '')
    .toLowerCase()
    .replaceAll(/[^\da-z]+/g, '-')
    .replaceAll(/^-|-$/g, '');
}

/** Short content hash, for deterministic tie-breaks. */
export const digest = (value) => createHash('sha1').update(JSON.stringify(value)).digest('hex').slice(0, 12);

/**
 * Give each row a unique `id` from `base(row)`: the first `base`, then
 * `base-2`, `base-3`… in the rows' current order.
 */
export function assignIds(rows, base) {
  const seen = new Map();
  for (const row of rows) {
    const stem = base(row);
    const count = (seen.get(stem) ?? 0) + 1;
    seen.set(stem, count);
    row.properties.id = count === 1 ? stem : `${stem}-${count}`;
  }
  return rows;
}

/** Identity and time first, then the rest alphabetically. */
const LEADING = ['id', 'entity', 'from', 'to'];
const rank = (name) => LEADING.includes(name) ? LEADING.indexOf(name) : LEADING.length;

/** Drop null, undefined and empty-string properties; put them in a stable order. */
function compact(properties) {
  return Object.fromEntries(Object.entries(properties)
    .filter(([, value]) => value !== null && value !== undefined && value !== '')
    .toSorted(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b)));
}

const sortKey = (row) => row.properties.entity ?? row.properties.id;
const EARLIEST = Number.NEGATIVE_INFINITY;

/**
 * Check and sort a division's rows. Every row needs a unique `id`;
 * `from`/`to` (first valid year / first year no longer valid) are optional
 * integers with `from < to`. Rows sort by entity, then `from`, then id.
 */
export function checkRows(name, rows) {
  const problems = [];
  const ids = new Set();
  for (const row of rows) {
    row.properties = compact(row.properties ?? {});
    const { from, id, to } = row.properties;
    if (typeof id !== 'string' || id === '') problems.push(`row without an id: ${JSON.stringify(row.properties)}`);
    else if (ids.has(id)) problems.push(`duplicate id ${id}`);
    else ids.add(id);
    for (const year of [from, to]) {
      if (year !== undefined && !Number.isInteger(year)) problems.push(`${id}: year ${year} is not an integer`);
    }
    if (from !== undefined && to !== undefined && from >= to) problems.push(`${id}: from ${from} is not before to ${to}`);
  }
  if (problems.length > 0) throw new Error(`${name}:\n  ${problems.join('\n  ')}`);
  return rows.toSorted((a, b) =>
    sortKey(a).localeCompare(sortKey(b)) ||
    (a.properties.from ?? EARLIEST) - (b.properties.from ?? EARLIEST) ||
    a.properties.id.localeCompare(b.properties.id));
}

/** Write a division's rows to `data/divisions/<key>.geojsonl`, one per line. */
export function writeRows(key, rows) {
  const sorted = checkRows(key, rows);
  mkdirSync(ROWS, { recursive: true });
  const lines = sorted.map(({ geometry, properties }) => JSON.stringify({ type: 'Feature', properties, geometry }));
  writeFileSync(path.join(ROWS, `${key}.geojsonl`), `${lines.join('\n')}\n`);
  console.log(`rows  ${key}: ${sorted.length}`);
}

/** Read a division's rows from `data/divisions/<key>.geojsonl`. */
export function readRows(key) {
  return readFileSync(path.join(ROWS, `${key}.geojsonl`), 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

/** One feature per line inside a FeatureCollection, so served files diff well too. */
export function writeCollection(file, rows) {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, `{"type":"FeatureCollection","features":[\n${rows.map((row) => JSON.stringify(row)).join(',\n')}]}\n`);
}

/** Every year at which some row starts or stops being valid, ascending. */
export function timeline(rows) {
  const years = new Set();
  for (const { properties } of rows) {
    if (properties.from !== undefined) years.add(properties.from);
    if (properties.to !== undefined) years.add(properties.to);
  }
  return [...years].toSorted((a, b) => a - b);
}
