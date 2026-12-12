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
| 2 | Cultural & Indigenous homelands | Soft 45 % colour washes by language family, blurred borders, zoom-gated labels | Curated admin-proxy set; Native Land Digital and GREG when present |
| 3 | Historical polities | Tinted by suzerain so empires read as one colour; 18 snapshots, 1500–2010 | aourednik/historical-basemaps |
| 4 | Modern sovereign borders | Dashed wireframe at 40 % opacity; optional auto-lens fades it in 1815 → 1884 | Natural Earth Admin 0 |

All cultural and historical polygons are **clipped to the Natural Earth land
mask at build time**, so coarse historical coastlines never bleed into the
ocean.

## Features

* Independent visibility toggle and opacity slider per layer
* Time-drift scrubber with playback, era labels and neighbour prefetching
* Auto imperial lens (modern borders fade in towards the Berlin Conference)
* Click anywhere: a stacked readout of physical region → cultural nation →
  historical polity (at the selected year) → modern state
* Hover highlight on cultural nations
* Globe / flat (Mercator) toggle and 2× PNG export

## Divisions

Each kind of division (physical regions, cultural nations, historical
polities, modern states…) is one file in `app/divisions/`, registered in
`app/divisions/index.ts`. A definition holds its sources, MapLibre layers,
opacity mapping, default state, panel label, inspector card and optional
hover, attribution and time behaviour; the style, layer panel, inspector and
time scrubber are all derived from the registry. A source with `years` and a
`path(year)` follows the time scrubber.

## Data

```sh
npm run data          # fetch into data-raw/ (git-ignored), then build public/data/
npm run data:publish  # upload public/data/ to R2 as v/<content-hash>/
```

`npm run data:build` writes the GeoJSON to `public/data/` and a small
`data/manifest.json` (snapshot years, families) that is bundled into the app.
Builds are reproducible: unchanged inputs give unchanged files.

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
(`scripts/cultural-nations.mjs`) across 23 language families: from Breizh,
Kernow, Euskal Herria and Sápmi to Circassia, Sakha, Shan, Bangsamoro,
Darfur, Kongo, Guna Yala and Wallmapu. These are administrative *proxies*;
each entry carries a note on what the approximation gets wrong, and the
inspector labels them as approximate.

Higher-fidelity sources are merged automatically when present:

* **Native Land Digital** — set `NATIVE_LAND_API_KEY` and run
  `npm run data`. Check their terms of use and attribution requirements
  before publishing.
* **GREG** (ETH Zürich) — download the shapefile from
  <https://icr.ethz.ch/data/greg/> and unzip so `data-raw/greg/GREG.shp`
  exists, then `npm run data:build`.

### Licences

* Natural Earth — public domain
* historical-basemaps — GPL-3.0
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
