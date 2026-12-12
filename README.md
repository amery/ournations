# Our Nations

An interactive 3D globe that centres **cultural, linguistic and Indigenous
nations** rather than modern nation-states. Physical geography grounds the
map, historical polities drift with a timeline scrubber, and modern state
borders are a removable, ghosted overlay — the "imperial lens".

Built with Nuxt 4, Vue 3 (`<script setup lang="ts">`), TypeScript (strict) and
MapLibre GL's native globe projection. Deployed to Cloudflare Workers
(`ournations.earth`, `ournations.eu`).

## Layer stack (bottom → top)

| # | Layer | Treatment | Source |
| - | ----- | --------- | ------ |
| 1 | Physical Earth & relief | Land mask, hillshade (incl. bathymetry), rivers, named physical regions | Natural Earth; Mapzen/AWS Terrain Tiles |
| 2 | Cultural & Indigenous homelands | Soft 45 % colour washes by language family, blurred borders, zoom-gated labels | Curated admin-proxy set |
| 3 | Historical polities | Tinted by suzerain so empires read as one colour; time slices from 18 snapshots, 1500–2010, plus documented corrections | aourednik/historical-basemaps; corrections in `scripts/divisions/historical-corrections.mjs` |
| 4 | Modern state borders | A reference, drawn as the UN defines them: dashed wireframe at 40 % opacity; disputed areas (e.g. occupied Crimea) hatched, with the UN position and its source; optional auto-lens fades it in 1815 → 1884 | Natural Earth Admin 0 and disputed areas; UN positions in `scripts/divisions/un-positions.mjs` |

All cultural and historical polygons are **clipped to the Natural Earth land
mask at build time**, so coarse historical coastlines never bleed into the
ocean.

## Features

* Independent visibility toggle and opacity slider per layer
* Time-drift scrubber with playback and era labels; dated divisions are
  filtered by year in place, with no download per step
* Auto imperial lens (modern borders fade in towards the Berlin Conference)
* Click anywhere: a stacked readout of physical region → cultural nation →
  historical polity (at the selected year) → modern state
* Every inspector card names its source: the division's data and licence,
  plus what the claim rests on (a UN resolution, a snapshot year, a correction)
* Hover highlight on cultural nations
* Globe / flat (Mercator) toggle and 2× PNG export

## Divisions

Each kind of division (physical regions, cultural nations, historical
polities, modern states…) is one file in `app/divisions/`, registered in
`app/divisions/index.ts`. A definition holds its sources, MapLibre layers,
opacity mapping, default state, panel label, inspector card and optional
hover, attribution and time behaviour; the style, layer panel, inspector and
time scrubber are all derived from the registry. A source marked `dated`
follows the time scrubber: its layers show only rows valid at the year.

## Data

The dataset is committed: one file per division in `data/divisions/`, one
row (a GeoJSON feature) per line. A row is one thing over one span of time:

```json
{"type":"Feature","properties":{"id":"france@1815","entity":"france","from":1815,"to":1880,"name":"France",…},"geometry":{…}}
```

`id` is unique within the division; `entity` groups the time slices of one
thing; `from` is the first year the row is valid and `to` the first year it
no longer is (either may be absent: open-ended). Undated rows have neither.

```sh
npm run data:fetch    # upstream sources → data-raw/ (git-ignored)
npm run data:import   # data-raw/ → data/divisions/<key>.geojsonl (committed)
npm run data:build    # data/divisions/ → public/data/<key>.geojson + data/manifest.json
npm run data:publish  # public/data/ → R2 as v/<content-hash>/
npm run data          # fetch + import + build
```

Each division's steps live in `scripts/divisions/<key>.mjs`: its upstream
downloads, `importRows()` and an optional `build(rows)` that derives the
served file (colours, family labels, label points). `data:build` needs only
the committed rows, so a hand edit to `data/divisions/` is published with
`data:build` + `data:publish`. Imports and builds are reproducible:
unchanged inputs give unchanged files. `data/manifest.json` (each dated
division's timeline) is bundled into the app.

Historical snapshots are imported as time slices: each snapshot is
simplified with a fixed tolerance, and a polity with the same name, overlord
and simplified border in consecutive snapshots becomes one row.
Upstream errors are fixed in `scripts/divisions/historical-corrections.mjs`,
each with its reason; corrected rows carry a `note` and a `source`. Extra
years (1948, 1967) are copies of the snapshot before them plus corrections.

### Borders are a reference

The site is about peoples; state borders are only a reference, and UN
definitions supersede any government's. Natural Earth's default borders
follow de facto control, so `scripts/divisions/un-positions.mjs` records the
UN position on each disputed area it changes (Crimea in Ukraine, Golan in
Syria, Western Sahara in no state…), citing the resolution it rests on.
Other claims Natural Earth notes keep its holder and are hatched with its
note.

Data is served from wherever `runtimeConfig.public.dataBase` points:

* no `data/release.json` → `/data` (the files in `public/data/`, served as
  static assets);
* with `data/release.json` → `https://data.ournations.earth/v/<hash>`, a
  public R2 bucket. `npm run data:publish` uploads every file under a
  content-hash prefix with `immutable` caching and writes the release file;
  commit it to switch the site over. Preview deploys can point at a
  different release from production.

`NUXT_PUBLIC_DATA_BASE` overrides the base at runtime (e.g. `/data` to try
unpublished data). Label glyphs stay in `public/fonts/`.

`public/data/` is git-ignored: the deployed site always reads the release
named in `data/release.json`.

R2 setup, once: create the bucket `ournations-data`, connect the custom
domain `data.ournations.earth`, and apply the CORS policy with
`npx wrangler r2 bucket cors set ournations-data --file scripts/r2-cors.json`.
Publishing needs Wrangler credentials (`wrangler login`, or
`CLOUDFLARE_API_TOKEN` with R2 edit rights plus `CLOUDFLARE_ACCOUNT_ID`).

### Cultural layer: what it is and isn't

Without an API key the cultural layer is a **curated set of 137 nations
assembled from real Natural Earth admin-1/admin-0 geometry**
(`scripts/divisions/cultural-nations.mjs`) across 23 language families: from Breizh,
Kernow, Euskal Herria and Sápmi to Circassia, Sakha, Shan, Bangsamoro,
Darfur, Kongo, Guna Yala and Wallmapu. These are administrative *proxies*;
each entry carries a note on what the approximation gets wrong, and the
inspector labels them as approximate.

Higher-fidelity sources (GREG, Native Land Digital) are planned as
divisions of their own rather than merged into this one.

### Licences

* Natural Earth — public domain
* historical-basemaps — GPL-3.0 (the historical rows are a derivative)
* Terrain tiles — Mapzen / AWS Open Data (see their attribution terms)
* Noto Sans glyphs — SIL OFL, via protomaps/basemaps-assets

## Development

```sh
npm install
npm run dev           # http://localhost:3000
npm run lint          # @poupe/eslint-config via @nuxt/eslint
npm run typecheck
```

## Deploy (Cloudflare Workers)

Nitro preset `cloudflare_module`; config in `wrangler.jsonc`.

```sh
npm run cf:preview    # wrangler dev: builds, then runs in workerd locally
npm run deploy        # wrangler deploy: builds, then publishes
```

`wrangler.jsonc` declares `build.command`, so `wrangler deploy` always runs
the Nuxt build first. With Workers Builds the build-command field can stay
empty; the deploy command is `npx wrangler deploy` (non-production
branches: `npx wrangler versions upload`). Previews are served at
`<version>-ournations.apptly.workers.dev`.

## Roadmap

1. ~~Core globe & layer stack~~
2. ~~Time-drift engine~~
3. ~~Multi-layer inspector & zoom typography~~
4. Print export — PNG export done; Equal Earth / Airocean flat projections
   need a non-MapLibre renderer (e.g. d3-geo to canvas/SVG)
