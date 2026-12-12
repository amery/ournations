// Contemporary sovereign states (the "imperial lens").
import {
  assignIds,
  NATURAL_EARTH,
  PRECISION,
  RAW,
  readJson,
  run,
  TMP,
} from '../common.mjs';

export const key = 'modern';
export const attribution = 'Modern borders: Natural Earth, public domain.';
export const downloads = [['ne_50m_admin_0_countries', `${NATURAL_EARTH}/ne_50m_admin_0_countries.geojson`]];

export async function importRows() {
  await run(`-i ${RAW}/ne_50m_admin_0_countries.geojson -filter-fields NAME,ADM0_A3,SOVEREIGNT -rename-fields name=NAME,a3=ADM0_A3,sovereign=SOVEREIGNT -simplify 50% keep-shapes -o ${TMP}/modern.geojson ${PRECISION}`);
  return assignIds(readJson(`${TMP}/modern.geojson`).features, (row) => row.properties.a3.toLowerCase());
}
