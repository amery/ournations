# Our Nations

An interactive 3D globe that centres **cultural, linguistic and Indigenous
nations** rather than modern nation-states. Physical geography grounds the
map, historical polities drift with a timeline scrubber, and modern state
borders are a removable, ghosted overlay — the "imperial lens".

Built with Nuxt 4, Vue 3 (`<script setup lang="ts">`), TypeScript (strict) and
MapLibre GL's native globe projection. Deployed to Cloudflare Workers
(`ournations.earth`; `ournations.eu` redirects there).

## Layer stack (bottom → top)

| # | Layer | Treatment | Source |
| - | ----- | --------- | ------ |
| 1 | Physical Earth & relief | Land mask, hillshade (incl. bathymetry), rivers, named physical regions | Natural Earth; Mapzen/AWS Terrain Tiles |
| 2 | Cultural & Indigenous homelands | Soft 45 % colour washes by language family, blurred borders, zoom-gated labels | Curated admin-proxy set |
| 3 | Historical polities | Tinted by suzerain so empires read as one colour; time slices from 18 snapshots, 1500–2010, plus documented corrections | aourednik/historical-basemaps, with our corrections |
| 4 | Modern state borders | A reference, drawn as the UN defines them: dashed wireframe at 40 % opacity; disputed areas (e.g. occupied Crimea) hatched, with the UN position and its source; optional auto-lens fades it in 1815 → 1884 | Natural Earth Admin 0 and disputed areas, with UN positions |

All cultural and historical polygons are **cut to the Natural Earth
coastline when the data is built**, so coarse historical coastlines never
spill into the ocean.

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
* Globe or flat map (Equal Earth), from buttons on the map
* Share and download: a link that opens the same view (year, layers,
  projection and place; the address bar follows the view), a PNG of the
  view at 2×, or a whole-world Equal Earth poster

## Divisions

Each kind of division (physical regions, cultural nations, historical
polities, modern states…) is one file in `app/divisions/`, registered in
`app/divisions/index.ts`. A definition holds its sources, MapLibre layers,
opacity mapping, default state, panel label, inspector card and optional
hover, attribution and time behaviour; the style, layer panel, inspector and
time scrubber are all derived from the registry. A source marked `dated`
follows the time scrubber: its layers show only rows valid at the year.

## Data

The data has its own repository,
[ournations-data](https://github.com/amery/ournations-data): the upstream
sources (unchanged, pinned, with their licences), our own curation (the
nations, the UN positions, corrections to upstream errors), the dataset
built from them, and the publishing. It publishes to a public R2 bucket at
`data.ournations.earth`, and the app reads it from there and nothing
else: `release.json` names the current release, whose files live under
`v/<hash>/` and never change. New data reaches the site within minutes of
being published, without an app deploy.

A row is one thing over one span of time:

```json
{"type":"Feature","properties":{"id":"france@1815","entity":"france","from":1815,"to":1880,"name":"France",…},"geometry":{…}}
```

`id` is unique within the division; `entity` groups the time slices of one
thing; `from` is the first year the row is valid and `to` the first year it
no longer is (either may be absent: open-ended).

### Borders are a reference

The site is about peoples; state borders are only a reference, and UN
definitions supersede any government's. Natural Earth draws borders as
controlled on the ground, so ournations-data records the UN position on
each disputed area where it differs (Crimea in Ukraine, Golan in Syria,
Western Sahara in no state…), citing the resolution it rests on. Other
claims Natural Earth notes keep its state and are hatched with its note.

### Trying other data

`NUXT_PUBLIC_DATA_BASE` pins a release instead of the current one:
`https://data.ournations.earth/v/<hash>` (ournations-data's
`npm run publish:r2` prints it), or `/data` for files in `public/data/`,
for local development. `data/` is ournations-data as a git submodule, for
working on both together (`git submodule update --init --checkout data`);
the app never reads it.

### Cultural layer: what it is and isn't

Without an API key the cultural layer is a **curated set of 137 nations
assembled from real Natural Earth admin-1/admin-0 geometry**
(`curation/cultural-nations.mjs` in ournations-data) across 23 language
families: from Breizh, Kernow, Euskal Herria and Sápmi to Circassia, Sakha,
Shan, Bangsamoro, Darfur, Kongo, Guna Yala and Wallmapu. These are
administrative stand-ins; each entry carries a note on what the
approximation gets wrong, and the inspector labels them as approximate.

Higher-fidelity sources (GREG, Native Land Digital) are planned as
divisions of their own rather than merged into this one.

### Licences

* Data — by directory, see ournations-data's `LICENSE.md`: Natural Earth
  public domain; historical-basemaps GPL-3.0 (the historical rows too); our
  curation and the other rows CC BY-SA 4.0
* Terrain tiles — Mapzen / AWS Open Data (see their attribution terms)
* Noto Sans glyphs — SIL OFL, via protomaps/basemaps-assets

## Development

```sh
npm install
npm run dev           # http://localhost:3000
npm run lint          # @poupe/eslint-config via @nuxt/eslint
npm run typecheck
npm run glyphs        # label glyphs → public/fonts/ (committed)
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
4. Print export — PNG of the view and Equal Earth poster done; Dymaxion to come
