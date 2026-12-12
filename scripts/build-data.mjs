// Turns data-raw/ into compact, land-clipped GeoJSON under public/data/.
import mapshaper from 'mapshaper';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { hueFromString } from './colour.mjs';
import { FAMILIES, NATIONS } from './cultural-nations.mjs';
import { YEARS } from './fetch-data-years.mjs';

const RAW = 'data-raw';
const OUT = 'public/data';
// Small, committed: bundled into the app at build time.
const MANIFEST = 'data/manifest.json';
const TMP = path.join(RAW, '.tmp');
mkdirSync(path.join(OUT, 'historical'), { recursive: true });
mkdirSync(TMP, { recursive: true });

const run = (command) => mapshaper.runCommands(command);
const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const writeJson = (file, value) => writeFileSync(file, JSON.stringify(value));
/** One feature per line, like mapshaper, so data diffs stay readable. */
const writeCollection = (file, { features }) => writeFileSync(
  file,
  `{"type":"FeatureCollection","features":[\n${features.map((feature) => JSON.stringify(feature)).join(',\n')}]}\n`,
);
const LAND = `${RAW}/ne_50m_land.geojson`;
const PRECISION = 'precision=0.001';

// ── 1. Physical: land, rivers, named physical regions ───────────────────────
await run(`-i ${LAND} -simplify 40% keep-shapes -o ${OUT}/land.geojson ${PRECISION}`);
await run(`-i ${RAW}/ne_50m_rivers_lake_centerlines.geojson -filter-fields name,scalerank -rename-fields rank=scalerank -simplify 50% -o ${OUT}/rivers.geojson ${PRECISION}`);
await run(`-i ${RAW}/ne_10m_geography_regions_polys.geojson -filter-fields NAME,FEATURECLA,SCALERANK,REGION,SUBREGION,MIN_LABEL -rename-fields name=NAME,kind=FEATURECLA,rank=SCALERANK,region=REGION,subregion=SUBREGION,minLabel=MIN_LABEL -simplify 8% keep-shapes -o ${OUT}/physical-regions.geojson ${PRECISION}`);

// ── 2. Modern sovereign borders (imperial lens) ─────────────────────────────
await run(`-i ${RAW}/ne_50m_admin_0_countries.geojson -filter-fields NAME,ADM0_A3,SOVEREIGNT -rename-fields name=NAME,a3=ADM0_A3,sovereign=SOVEREIGNT -simplify 50% keep-shapes -o ${OUT}/modern-states.geojson ${PRECISION}`);

// ── 3. Cultural nations (admin-proxy) + optional Native Land / GREG ─────────
const admin1 = readJson(`${RAW}/ne_10m_admin_1_states_provinces.geojson`).features;
const admin0 = readJson(`${RAW}/ne_10m_admin_0_countries.geojson`).features;
const normalise = (value) => String(value ?? '').normalize('NFC').toLowerCase();

const tagged = [];
const unmatched = [];
for (const nation of NATIONS) {
  const family = FAMILIES[nation.family];
  const properties = {
    endonym: nation.endonym,
    family: nation.family,
    familyLabel: family.label,
    hue: family.hue,
    id: nation.id,
    name: nation.name,
    note: nation.note ?? '',
    source: 'admin-proxy',
    tier: nation.tier,
  };
  for (const selector of nation.select) {
    let hits = [];
    if (selector[0] === 'ADM0') {
      hits = admin0.filter((f) => f.properties.ADM0_A3 === selector[1]);
      if (hits.length === 0) unmatched.push(`${nation.id}: ADM0 ${selector[1]}`);
    } else {
      const [, a3, field, values] = selector;
      for (const value of values) {
        const found = admin1.filter((f) => f.properties.adm0_a3 === a3 && normalise(f.properties[field]) === normalise(value));
        if (found.length === 0) unmatched.push(`${nation.id}: ${a3}.${field}=${value}`);
        hits.push(...found);
      }
    }
    for (const hit of hits) tagged.push({ geometry: hit.geometry, properties, type: 'Feature' });
  }
}
if (unmatched.length > 0) {
  console.warn(`Unmatched selectors:\n  ${unmatched.join('\n  ')}`);
}
writeJson(`${TMP}/cultural-tagged.geojson`, { features: tagged, type: 'FeatureCollection' });
await run(`-i ${TMP}/cultural-tagged.geojson -dissolve2 id copy-fields=name,endonym,family,familyLabel,hue,note,source,tier -simplify 12% keep-shapes -clean -o ${TMP}/cultural-proxy.geojson ${PRECISION}`);

const cultural = readJson(`${TMP}/cultural-proxy.geojson`).features;

// Native Land Digital territories (overlapping by design).
const nativeLandPath = `${RAW}/native-land-territories.geojson`;
if (existsSync(nativeLandPath)) {
  await run(`-i ${nativeLandPath} -simplify 10% keep-shapes -o ${TMP}/native-land.geojson ${PRECISION}`);
  for (const feature of readJson(`${TMP}/native-land.geojson`).features) {
    const p = feature.properties ?? {};
    feature.properties = {
      ...(p.color ? { colorHint: p.color } : {}),
      endonym: '',
      family: 'native_land',
      familyLabel: 'Native Land Digital',
      hue: 275,
      id: `nl-${p.Slug ?? p.slug ?? p.Name}`,
      name: p.Name ?? p.name,
      note: p.description ?? '',
      source: 'native-land',
      tier: 3,
    };
    cultural.push(feature);
  }
  console.log('merged Native Land Digital');
}

// GREG ethnic groups (Eurasia & Africa).
const gregPath = `${RAW}/greg/GREG.shp`;
if (existsSync(gregPath)) {
  await run(`-i ${gregPath} -proj wgs84 -simplify 15% keep-shapes -o ${TMP}/greg.geojson format=geojson ${PRECISION}`);
  // Ids must survive re-ordering upstream: name + per-name counter.
  const seenNames = new Map();
  for (const feature of readJson(`${TMP}/greg.geojson`).features) {
    const p = feature.properties ?? {};
    const name = p.G1SHORTNAM ?? p.GROUP1 ?? 'unnamed';
    const slug = String(name).normalize('NFKD').replaceAll(/[^\w]+/g, '-').toLowerCase();
    const count = (seenNames.get(slug) ?? 0) + 1;
    seenNames.set(slug, count);
    feature.properties = {
      endonym: '',
      family: 'greg',
      familyLabel: 'GREG ethnic group',
      hue: 60,
      id: `greg-${slug}-${count}`,
      name,
      note: '',
      secondaryGroups: [p.G2SHORTNAM ?? p.GROUP2, p.G3SHORTNAM ?? p.GROUP3].filter(Boolean).join('|'),
      source: 'greg',
      tier: 3,
    };
    cultural.push(feature);
  }
  console.log('merged GREG');
}

writeJson(`${TMP}/cultural-all.geojson`, { features: cultural, type: 'FeatureCollection' });
await run(`-i ${TMP}/cultural-all.geojson -clip ${LAND} -o ${OUT}/cultural.geojson ${PRECISION}`);
// One interior label point per nation; polygon labels would repeat per part
// (every island of Sakha, Greenland, Nenets…).
await run(`-i ${OUT}/cultural.geojson -points inner -filter-fields id,name,tier,hue -o ${OUT}/cultural-labels.geojson ${PRECISION}`);

// ── 4. Historical polities (time-drift) ─────────────────────────────────────
const manifestYears = [];
for (const year of YEARS) {
  const input = `${RAW}/historical/world_${year}.geojson`;
  if (!existsSync(input)) continue;
  const output = `${OUT}/historical/${year}.geojson`;
  await run(`-i ${input} -filter 'NAME != null' -filter-fields NAME,SUBJECTO,PARTOF,BORDERPRECISION -rename-fields name=NAME,suzerain=SUBJECTO,partOf=PARTOF,precision=BORDERPRECISION -simplify 15% keep-shapes -clip ${LAND} -o ${output} ${PRECISION}`);
  // Colour each polity by its suzerain, so an empire's subjects match.
  const collection = readJson(output);
  for (const feature of collection.features) {
    feature.properties.hue = hueFromString(feature.properties.suzerain || feature.properties.name);
  }
  writeCollection(output, collection);
  manifestYears.push(year);
}

// No timestamp: identical inputs give identical output (and release hash).
writeFileSync(MANIFEST, `${JSON.stringify({
  culturalSources: [
    'admin-proxy',
    ...(existsSync(nativeLandPath) ? ['native-land'] : []),
    ...(existsSync(gregPath) ? ['greg'] : []),
  ],
  families: FAMILIES,
  historicalYears: manifestYears,
}, undefined, 2)}\n`);
writeFileSync(`${OUT}/ATTRIBUTION.txt`, `Our Nations data — https://ournations.earth

Physical, modern and cultural (admin-proxy) geometry: Natural Earth, public domain.
Historical polities: aourednik/historical-basemaps, GPL-3.0
  https://github.com/aourednik/historical-basemaps
Cultural nations are approximations assembled from administrative units.
`);
console.log('done');
