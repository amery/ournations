// Downloads raw upstream GeoJSON into data-raw/. Re-runnable; skips files already present.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const RAW = 'data-raw';
let failures = 0;
mkdirSync(path.join(RAW, 'historical'), { recursive: true });

const NE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson';
const HB = 'https://raw.githubusercontent.com/aourednik/historical-basemaps/master/geojson';

import { YEARS } from './fetch-data-years.mjs';

const jobs = [
  ['ne_10m_admin_1_states_provinces', `${NE}/ne_10m_admin_1_states_provinces.geojson`],
  ['ne_50m_admin_0_countries', `${NE}/ne_50m_admin_0_countries.geojson`],
  ['ne_10m_admin_0_countries', `${NE}/ne_10m_admin_0_countries.geojson`],
  ['ne_50m_land', `${NE}/ne_50m_land.geojson`],
  ['ne_50m_rivers_lake_centerlines', `${NE}/ne_50m_rivers_lake_centerlines.geojson`],
  ['ne_10m_geography_regions_polys', `${NE}/ne_10m_geography_regions_polys.geojson`],
  ...YEARS.map((y) => [`historical/world_${y}`, `${HB}/world_${y}.geojson`]),
];

for (const [name, url] of jobs) {
  const out = path.join(RAW, `${name}.geojson`);
  if (existsSync(out)) {
    console.log(`skip  ${name}`);
    continue;
  }
  const response = await fetch(url);
  if (!response.ok) {
    console.warn(`FAIL  ${name} (${response.status})`);
    failures++;
    continue;
  }
  writeFileSync(out, Buffer.from(await response.arrayBuffer()));
  console.log(`ok    ${name}`);
}

// ── Optional: Native Land Digital (requires a free API key) ────────────────
// https://native-land.ca/resources/api-docs/ — respect their terms of use and
// attribution requirements. Run: NATIVE_LAND_API_KEY=xxx npm run data:fetch
const nativeLandKey = process.env.NATIVE_LAND_API_KEY;
const nativeLandOut = path.join(RAW, 'native-land-territories.geojson');
if (nativeLandKey && !existsSync(nativeLandOut)) {
  const url = `https://native-land.ca/api/index.php?maps=territories&key=${encodeURIComponent(nativeLandKey)}`;
  const response = await fetch(url);
  if (response.ok) {
    const features = await response.json();
    writeFileSync(nativeLandOut, JSON.stringify({ features, type: 'FeatureCollection' }));
    console.log('ok    native-land-territories');
  } else {
    console.warn(`FAIL  native-land-territories (${response.status})`);
    failures++;
  }
} else if (!nativeLandKey) {
  console.log('note  NATIVE_LAND_API_KEY not set — skipping Native Land Digital');
}

// GREG (Geo-Referencing of Ethnic Groups, ETH Zürich) is distributed as a
// shapefile from https://icr.ethz.ch/data/greg/ — download it manually and
// unzip so that data-raw/greg/GREG.shp exists; build-data picks it up.

// ── Map label glyphs (self-hosted; Protomaps basemaps-assets, OFL) ─────────
const GLYPHS = 'https://raw.githubusercontent.com/protomaps/basemaps-assets/main/fonts';
const FONTS = ['Noto Sans Medium', 'Noto Sans Italic'];
// Latin, Latin Extended, IPA/modifiers (ʻ), combining marks, Cyrillic,
// Latin Extended Additional (ẹ) and general punctuation (– ’).
const RANGES = ['0-255', '256-511', '512-767', '768-1023', '1024-1279', '7680-7935', '8192-8447'];
for (const font of FONTS) {
  const directory = path.join('public', 'fonts', font);
  mkdirSync(directory, { recursive: true });
  for (const range of RANGES) {
    const out = path.join(directory, `${range}.pbf`);
    if (existsSync(out)) continue;
    const response = await fetch(`${GLYPHS}/${encodeURIComponent(font)}/${range}.pbf`);
    if (!response.ok) {
      console.warn(`FAIL  glyphs ${font} ${range} (${response.status})`);
      failures++;
      continue;
    }
    writeFileSync(out, Buffer.from(await response.arrayBuffer()));
  }
  console.log(`done  glyphs ${font}`);
}

if (failures > 0) {
  console.error(`${failures} download(s) failed`);
  process.exitCode = 1;
}
