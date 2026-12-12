// The land mask under every division (not a division itself): drawn as the
// base of the style, and used to clip the other divisions at import time.
import {
  assignIds,
  LAND,
  NATURAL_EARTH,
  PRECISION,
  readJson,
  run,
  TMP,
} from '../common.mjs';

export const key = 'land';
export const attribution = 'Land: Natural Earth, public domain.';
export const downloads = [['ne_50m_land', `${NATURAL_EARTH}/ne_50m_land.geojson`]];

export async function importRows() {
  await run(`-i ${LAND} -simplify 40% keep-shapes -o ${TMP}/land.geojson geojson-type=FeatureCollection ${PRECISION}`);
  const rows = readJson(`${TMP}/land.geojson`).features;
  for (const row of rows) row.properties = {};
  return assignIds(rows, () => 'land');
}
