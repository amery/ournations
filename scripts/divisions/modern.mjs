// Contemporary states as a reference (the "imperial lens"), with disputed
// areas as hatched overlays (`part`). Natural Earth's default borders follow
// de facto control (Crimea inside Russia); where the UN takes a position
// (`un-positions.mjs`) it supersedes them: the area joins the state the UN
// recognises, or no state, and its card cites the UN source. Other noted
// claims keep Natural Earth's holder and note.
import {
  assignIds,
  collection,
  NATURAL_EARTH,
  PRECISION,
  RAW,
  readJson,
  run,
  slug,
  TMP,
  writeJson,
} from '../common.mjs';
import { UN_POSITIONS } from './un-positions.mjs';

export const key = 'modern';
export const attribution = 'Modern borders and disputed areas: Natural Earth, public domain; adjusted to UN positions (scripts/divisions/un-positions.mjs).';
export const downloads = [
  ['ne_10m_admin_0_countries', `${NATURAL_EARTH}/ne_10m_admin_0_countries.geojson`],
  ['ne_10m_admin_0_disputed_areas', `${NATURAL_EARTH}/ne_10m_admin_0_disputed_areas.geojson`],
];

/** Natural Earth's terse notes as sentences: `Admin. by Russia; Claimed by Ukraine` → `Administered by Russia; claimed by Ukraine`. */
function expandNote(note) {
  return note
    .trim()
    .replaceAll(/\bAdmin\.?\s+by\b/gi, 'Administered by')
    .replaceAll(/\bSelf admin\./g, 'Self-administered')
    .replaceAll('Azer.', 'Azerbaijan')
    .replaceAll(/;\s*([A-Z])(?=[a-z])/g, (_, letter) => `; ${letter.toLowerCase()}`);
}

const feature = (properties, geometry) => ({ geometry, properties, type: 'Feature' });

/** Overlay row for a disputed area: the UN position if there is one, else Natural Earth's note. */
function overlay(name, geometry, position, upstream) {
  return feature({
    kind: position?.kind ?? upstream.TYPE.toLowerCase(),
    name,
    note: position?.note ?? expandNote(upstream.NOTE_BRK),
    part: 'disputed',
    source: position?.source,
  }, geometry);
}

export async function importRows() {
  const disputed = readJson(`${RAW}/ne_10m_admin_0_disputed_areas.geojson`).features
    .filter(({ properties: p }) => /claimed/i.test(p.NOTE_BRK ?? '') || p.BRK_NAME in UN_POSITIONS);
  const countries = readJson(`${RAW}/ne_10m_admin_0_countries.geojson`).features;
  const stateOf = new Map(countries.map(({ properties: p }) => [p.ADM0_A3, p]));

  // Areas the UN places differently leave their holder's shape: those that
  // Natural Earth draws as countries of their own (Taiwan, Somaliland…) are
  // dropped, the rest erased; then each joins the state the UN recognises.
  const moved = disputed.filter(({ properties: p }) => UN_POSITIONS[p.BRK_NAME]?.state !== undefined);
  const absorbed = new Set(moved
    .filter(({ properties: p }) => stateOf.get(p.ADM0_A3)?.NAME === p.BRK_NAME)
    .map(({ properties: p }) => p.ADM0_A3));
  for (const { properties: p } of moved) {
    const target = UN_POSITIONS[p.BRK_NAME].state;
    if (target && !stateOf.has(target)) throw new Error(`modern: unknown state ${target} for ${p.BRK_NAME}`);
  }
  for (const name of Object.keys(UN_POSITIONS)) {
    if (name !== 'Palestine' && !disputed.some(({ properties: p }) => p.BRK_NAME === name)) {
      throw new Error(`modern: no disputed area named ${name}`);
    }
  }

  const stateRow = (a3) => {
    const p = stateOf.get(a3);
    // Natural Earth names Israel as Palestine's sovereign; the UN does not.
    const sovereign = a3 === 'PSX' ? p.NAME : p.SOVEREIGNT;
    return { a3, name: p.NAME, sovereign };
  };
  writeJson(`${TMP}/modern-states.json`, collection(countries
    .filter(({ properties: p }) => !absorbed.has(p.ADM0_A3))
    .map(({ geometry, properties: p }) => feature(stateRow(p.ADM0_A3), geometry))));
  writeJson(`${TMP}/modern-moved.json`, collection(moved.map(({ geometry, properties: p }) => {
    const target = UN_POSITIONS[p.BRK_NAME].state;
    return feature(target ? stateRow(target) : { a3: '' }, geometry);
  })));
  writeJson(`${TMP}/modern-overlays.json`, collection([
    ...disputed
      .filter(({ properties: p }) => UN_POSITIONS[p.BRK_NAME]?.kind !== 'resolved')
      .map(({ geometry, properties: p }) => overlay(p.BRK_NAME, geometry, UN_POSITIONS[p.BRK_NAME], p)),
    ...countries
      .filter(({ properties: p }) => p.ADM0_A3 === 'PSX')
      .map(({ geometry }) => overlay('Palestine', geometry, UN_POSITIONS.Palestine)),
  ]));

  // Same source scale throughout, so cut edges match exactly; simplified as
  // one layer so states and overlays keep shared borders.
  await run([
    `-i ${TMP}/modern-moved.json name=moved`,
    `-i ${TMP}/modern-states.json name=states`,
    '-erase moved target=states',
    '-filter \'a3 !== ""\' target=moved',
    '-merge-layers target=states,moved force name=states',
    '-dissolve2 a3 copy-fields=name,sovereign',
    '-each \'part="state"\'',
    `-i ${TMP}/modern-overlays.json name=overlays`,
    '-merge-layers target=states,overlays force name=modern',
    '-simplify 6% keep-shapes',
    `-o ${TMP}/modern.geojson geojson-type=FeatureCollection ${PRECISION}`,
  ].join(' '));
  const rows = readJson(`${TMP}/modern.geojson`).features;
  for (const row of rows) {
    for (const [field, value] of Object.entries(row.properties)) {
      if (value === null || value === undefined) delete row.properties[field];
    }
  }
  return assignIds(rows, (row) => row.properties.part === 'disputed' ?
    `disputed-${slug(row.properties.name) || 'unnamed'}` :
    row.properties.a3.toLowerCase());
}
