// Physical Earth: named physical regions (polygons) and rivers (lines), told
// apart by `part`. Relief is drawn from remote terrain tiles, not rows.
import {
  assignIds,
  NATURAL_EARTH,
  PRECISION,
  RAW,
  readJson,
  run,
  slug,
  TMP,
} from '../common.mjs';

export const key = 'physical';
export const attribution = 'Physical regions and rivers: Natural Earth, public domain.';
export const downloads = [
  ['ne_50m_rivers_lake_centerlines', `${NATURAL_EARTH}/ne_50m_rivers_lake_centerlines.geojson`],
  ['ne_10m_geography_regions_polys', `${NATURAL_EARTH}/ne_10m_geography_regions_polys.geojson`],
];

export async function importRows() {
  await run(`-i ${RAW}/ne_50m_rivers_lake_centerlines.geojson -filter-fields name,scalerank -rename-fields rank=scalerank -simplify 50% -o ${TMP}/rivers.geojson ${PRECISION}`);
  await run(`-i ${RAW}/ne_10m_geography_regions_polys.geojson -filter-fields NAME,FEATURECLA,SCALERANK,REGION,SUBREGION,MIN_LABEL -rename-fields name=NAME,kind=FEATURECLA,rank=SCALERANK,region=REGION,subregion=SUBREGION,minLabel=MIN_LABEL -simplify 8% keep-shapes -o ${TMP}/physical-regions.geojson ${PRECISION}`);
  const rivers = readJson(`${TMP}/rivers.geojson`).features;
  const regions = readJson(`${TMP}/physical-regions.geojson`).features;
  for (const row of rivers) row.properties.part = 'river';
  for (const row of regions) row.properties.part = 'region';
  return [
    ...assignIds(rivers, (row) => `river-${slug(row.properties.name) || 'unnamed'}`),
    ...assignIds(regions, (row) => `region-${slug(row.properties.name) || 'unnamed'}`),
  ];
}
