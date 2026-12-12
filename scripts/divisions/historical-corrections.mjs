// Corrections to aourednik/historical-basemaps, each with its reason. A
// corrected row carries `note` (shown in the inspector) and `source`, so the
// map says where its claim comes from. Years not upstream (`EXTRA_YEARS`) are
// copies of the latest snapshot before them, plus that year's corrections;
// unchanged polities merge across them.
//
// Upstream: the 1938 snapshot has an "Israel" polygon duplicating Mandatory
// Palestine; from 1945 on, "Israel" covers the whole former Mandate, West
// Bank and Gaza included. Israel was declared on 14 May 1948; the 1949
// armistice lines left the West Bank (with East Jerusalem) to Jordan and the
// Gaza Strip to Egypt until 1967. The territories' shapes come from Natural
// Earth (Palestine, plus the Jerusalem-area disputed areas), clipped to the
// upstream polygon.
import { RAW, readJson } from '../common.mjs';
import { UN_POSITIONS } from './un-positions.mjs';

/** Years added between upstream snapshots. */
export const EXTRA_YEARS = [1948, 1967];

const CORRECTED = 'Our Nations correction of historical-basemaps';

const MANDATE = {
  NAME: 'Mandatory Palestine (GB)',
  NOTE: 'British Mandate until 14 May 1948; historical-basemaps labels this snapshot Israel.',
  PARTOF: 'Mandatory Palestine (GB)',
  SOURCE: CORRECTED,
  SUBJECTO: 'United Kingdom of Great Britain and Ireland',
};

const ISRAEL = {
  NOTE: 'Within the 1949 armistice lines (Green Line); historical-basemaps extends it over the West Bank and Gaza.',
  SOURCE: `${CORRECTED}; armistice lines from Natural Earth`,
};

const OCCUPIED = 'Occupied by Israel since 1967; part of the occupied Palestinian territory.';
const UN_OCCUPATION = UN_POSITIONS['East Jerusalem'].source;

/** Territories cut out of upstream "Israel", by snapshot year. */
const TERRITORIES = {
  1948: {
    gaza: {
      NAME: 'Gaza Strip',
      NOTE: 'Under Egyptian administration from 1948 to 1967.',
      SOURCE: CORRECTED,
      SUBJECTO: 'Egypt',
    },
    westBank: {
      NAME: 'West Bank',
      NOTE: 'Held by Jordan from 1948 and annexed in 1950, an annexation few states recognised; occupied by Israel in 1967.',
      SOURCE: CORRECTED,
      SUBJECTO: 'Jordan',
    },
  },
  1967: {
    gaza: { NAME: 'Gaza Strip', NOTE: OCCUPIED, SOURCE: UN_OCCUPATION },
    westBank: { NAME: 'West Bank', NOTE: `${OCCUPIED} Includes East Jerusalem.`, SOURCE: UN_OCCUPATION },
  },
  1994: {
    gaza: { NAME: 'Gaza Strip', NOTE: `${OCCUPIED} Self-governed by the Palestinian Authority from 1994 (Oslo Accords).`, SOURCE: UN_OCCUPATION },
    westBank: { NAME: 'West Bank', NOTE: `${OCCUPIED} Includes East Jerusalem; partly self-governed by the Palestinian Authority from 1994 (Oslo Accords).`, SOURCE: UN_OCCUPATION },
  },
};
TERRITORIES[1960] = TERRITORIES[1948];
TERRITORIES[2010] = TERRITORIES[1994];

const polygons = (geometry) => geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
/** Gaza lies west of 34.6° E; every other part belongs to the West Bank. */
const isGaza = (polygon) => polygon[0].every(([lng]) => lng < 34.6);

/** Natural Earth's West Bank (with the Jerusalem-area disputed areas) and Gaza Strip. */
function territoryShapes() {
  const palestine = readJson(`${RAW}/ne_10m_admin_0_countries.geojson`).features
    .find(({ properties }) => properties.ADM0_A3 === 'PSX');
  const jerusalem = readJson(`${RAW}/ne_10m_admin_0_disputed_areas.geojson`).features
    .filter(({ properties }) => UN_POSITIONS[properties.BRK_NAME]?.state === 'PSX');
  const parts = polygons(palestine.geometry);
  return {
    gaza: parts.filter((polygon) => isGaza(polygon)),
    westBank: [
      ...parts.filter((polygon) => !isGaza(polygon)),
      ...jerusalem.flatMap(({ geometry }) => polygons(geometry)),
    ],
  };
}

/**
 * Corrects one snapshot's raw features. Returns the features, plus the
 * territories to cut out of `cutFrom` (an upstream name) as features.
 */
export function correct(year, features) {
  let result = features;
  if (year === 1938) result = result.filter(({ properties }) => properties.NAME !== 'Israel');
  if (year === 1945) {
    result = result.map((feature) => feature.properties.NAME === 'Israel' ?
      { ...feature, properties: { ...feature.properties, ...MANDATE } } :
      feature);
  }
  const territories = TERRITORIES[year];
  if (!territories) return { features: result };

  result = result.map((feature) => feature.properties.NAME === 'Israel' ?
    { ...feature, properties: { ...feature.properties, ...ISRAEL } } :
    feature);
  const shapes = territoryShapes();
  const cut = Object.entries(territories).map(([name, properties]) => ({
    geometry: { coordinates: shapes[name], type: 'MultiPolygon' },
    properties: { BORDERPRECISION: 3, PARTOF: properties.SUBJECTO ?? properties.NAME, ...properties },
    type: 'Feature',
  }));
  return { cut, cutFrom: 'Israel', features: result };
}
