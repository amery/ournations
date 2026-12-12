// Cultural nations assembled from Natural Earth admin units (see
// cultural-nations.mjs). Rows hold what a nation is; its colour, family label
// and label point are derived when building the served file.
import {
  collection,
  LAND,
  NATURAL_EARTH,
  PRECISION,
  RAW,
  readJson,
  run,
  TMP,
  writeJson,
} from '../common.mjs';
import { FAMILIES, NATIONS } from './cultural-nations.mjs';

export const key = 'cultural';
export const attribution = 'Cultural nations: approximations assembled from Natural Earth administrative units (public domain).';
export const downloads = [
  ['ne_10m_admin_1_states_provinces', `${NATURAL_EARTH}/ne_10m_admin_1_states_provinces.geojson`],
  ['ne_10m_admin_0_countries', `${NATURAL_EARTH}/ne_10m_admin_0_countries.geojson`],
];

const normalise = (value) => String(value ?? '').normalize('NFC').toLowerCase();

/** The admin units a nation's selectors match, and the selectors that match none. */
function select(nation, admin0, admin1) {
  const hits = [];
  const unmatched = [];
  for (const selector of nation.select) {
    if (selector[0] === 'ADM0') {
      const found = admin0.filter((unit) => unit.properties.ADM0_A3 === selector[1]);
      if (found.length === 0) unmatched.push(`${nation.id}: ADM0 ${selector[1]}`);
      hits.push(...found);
      continue;
    }
    const [, a3, field, values] = selector;
    for (const value of values) {
      const found = admin1.filter((unit) => unit.properties.adm0_a3 === a3 && normalise(unit.properties[field]) === normalise(value));
      if (found.length === 0) unmatched.push(`${nation.id}: ${a3}.${field}=${value}`);
      hits.push(...found);
    }
  }
  return { hits, unmatched };
}

export async function importRows() {
  const admin0 = readJson(`${RAW}/ne_10m_admin_0_countries.geojson`).features;
  const admin1 = readJson(`${RAW}/ne_10m_admin_1_states_provinces.geojson`).features;
  const tagged = [];
  const unmatched = [];
  for (const nation of NATIONS) {
    const properties = {
      endonym: nation.endonym,
      family: nation.family,
      id: nation.id,
      name: nation.name,
      note: nation.note ?? '',
      tier: nation.tier,
    };
    const result = select(nation, admin0, admin1);
    unmatched.push(...result.unmatched);
    for (const hit of result.hits) tagged.push({ geometry: hit.geometry, properties, type: 'Feature' });
  }
  if (unmatched.length > 0) console.warn(`Unmatched selectors:\n  ${unmatched.join('\n  ')}`);
  writeJson(`${TMP}/cultural-tagged.geojson`, collection(tagged));
  await run(`-i ${TMP}/cultural-tagged.geojson -dissolve2 id copy-fields=name,endonym,family,note,tier -simplify 12% keep-shapes -clean -clip ${LAND} -o ${TMP}/cultural.geojson ${PRECISION}`);
  return readJson(`${TMP}/cultural.geojson`).features;
}

/**
 * Served file: the rows with their family's colour and label, plus one
 * interior label point per row (`part: 'label'`), since polygon labels would
 * repeat per part (every island of Sakha, Greenland, Nenets…).
 */
export async function build(rows) {
  const areas = rows.map((row) => {
    const family = FAMILIES[row.properties.family];
    if (!family) throw new Error(`cultural ${row.properties.id}: unknown family ${row.properties.family}`);
    return { ...row, properties: { ...row.properties, familyLabel: family.label, hue: family.hue } };
  });
  writeJson(`${TMP}/cultural-areas.geojson`, collection(areas));
  await run(`-i ${TMP}/cultural-areas.geojson -points inner -o ${TMP}/cultural-labels.geojson ${PRECISION}`);
  const labels = readJson(`${TMP}/cultural-labels.geojson`).features.map((point) => {
    const { from, hue, id, name, tier, to } = point.properties;
    return { ...point, properties: { from, hue, id: `${id}.label`, name, part: 'label', tier, to } };
  });
  return [...areas, ...labels];
}
