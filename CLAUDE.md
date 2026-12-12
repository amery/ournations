# CLAUDE.md — Our Nations

3D globe of cultural, linguistic and Indigenous nations. Live at
<https://ournations.earth> (Cloudflare Workers; `ournations.eu` not yet
registered). Repo: `amery/ournations`, branch `main`. Pushing to `main`
deploys production via Workers Builds; other branches get preview URLs at
`<version>-ournations.apptly.workers.dev`. GeoJSON is served from R2 at
`data.ournations.earth` (edge-cached via a Cache Rule); the cloud session
can't reach `ournations.earth` itself, only `data.ournations.earth`.

## Editorial principles

* The site is about nations and peoples. State borders are only a
  reference, and **UN definitions supersede any government's**: record the
  UN position in `scripts/divisions/un-positions.mjs`, citing its source.
* Every claim names its source. Divisions declare `credits` (name, licence,
  URL); inspector cards add `source` for what a specific claim rests on (a
  UN resolution, a snapshot year, a correction). Fix upstream errors in a
  committed table with the reason, never silently.

## Stack

Nuxt 4 (`app/` dir), Vue 3 `<script setup lang="ts">`, strict TypeScript,
MapLibre GL 6 (native globe projection), Nitro preset `cloudflare_module`,
Wrangler 4. Data pipeline: Node scripts + mapshaper.

## Commands

```sh
npm run dev           # nuxt dev
npm run lint          # eslint . (must pass)
npm run typecheck     # nuxt typecheck (must pass)
npm run build         # nuxt build
npm run cf:preview    # wrangler dev (runs build first via build.command)
npm run deploy        # wrangler deploy (runs build first)
npm run data:fetch    # upstream → data-raw/ (git-ignored)
npm run data:import   # data-raw/ → data/divisions/<key>.geojsonl (committed rows)
npm run data:build    # rows → public/data/<key>.geojson + data/manifest.json
npm run data:publish  # upload public/data/ to R2 as v/<hash>/, write data/release.json
npm run data          # fetch + import + build
```

Run lint + typecheck + build before every commit.

## Commits

* Every commit must build and deploy on its own: Workers Builds builds
  every pushed commit (production for `main`, a Preview per branch).
  Fold fixes into the commit they fix before pushing; rewrite the branch
  if a pushed commit turns out broken.
* Commit messages end with the `Co-Authored-By` line only: no
  `Claude-Session:` trailer or other session links.
* Check a pushed commit's build:
  `gh api repos/amery/ournations/commits/<sha>/check-runs`.

## Style (@poupe/eslint-config via @nuxt/eslint)

* Single quotes, semicolons, 2-space indent, 1tbs, `(arg) =>` always parenthesised
* Multiline interface members: no delimiters
* **Kebab-case filenames everywhere**, including components (`globe-canvas.vue`)
* Perfectionist sorts imports, object keys, interface members, union types,
  and `package.json` keys — run `npm run lint:fix`
* unicorn: no abbreviations (`event` not `e`, `response` not `res`), no
  `forEach`, `consistent-function-scoping` (hoist helpers to module scope),
  default import for `node:path`
* tsdoc comments (`/** … */`)
* Poupe pins TypeScript `>=6.0.3 <6.1`

## Layout

```text
app/app.vue                  shell: brand, docks
app/divisions/               one file per kind of division + index.ts registry
  types.ts                   DivisionDefinition, defineDivision, DataFile
app/components/
  globe-canvas.vue           MapLibre map, inside <ClientOnly> in app.vue
  layer-control.vue          toggles, opacity, auto-lens, projection, PNG
  time-scrubber.vue          TIMELINE stops, playback
  nation-inspector.vue       stacked click readout
app/composables/
  use-nation-layers.ts       useState: layers, year, autoLens, strengths
  use-data-url.ts            data path → URL (/data or R2 release)
  use-globe-snapshot.ts      PNG export
app/utils/map-style.ts       createStyle(), date filter, opacity values
app/utils/map-events.ts      whenSourcesLoaded
app/utils/timeline.ts        BERLIN_CONFERENCE, DEFAULT_YEAR, eraOf
shared/types/geo.ts          row schemas (#shared/types/geo)
data/divisions/<key>.geojsonl the dataset: one row per line (committed)
data/manifest.json           build output, bundled (timelines)
data/release.json            published R2 release (absent → /data)
scripts/common.mjs           paths, mapshaper, writeRows/checkRows, slug, hue
scripts/divisions/<key>.mjs  per division: downloads, importRows, build
scripts/divisions/cultural-nations.mjs  FAMILIES + NATIONS (selectors)
scripts/divisions/un-positions.mjs      UN position per disputed area
scripts/divisions/historical-corrections.mjs  reasoned upstream fixes
scripts/fetch-data.mjs       every module's downloads + glyphs
scripts/import-data.mjs      data-raw/ → rows (optionally only named keys)
scripts/build-data.mjs       rows → served files, manifest, ATTRIBUTION.txt
scripts/publish-data.mjs     wrangler r2 object put, content-hash prefix
public/data                  generated, git-ignored; published to R2
public/fonts                 generated; committed (same-origin glyphs)
```

## Divisions

Adding a kind of division = one file in `app/divisions/` + one entry in
`DIVISIONS` (array order = bottom to top; object-key order is meaningless
because perfectionist sorts keys), plus `scripts/divisions/<key>.mjs` for
its data. Nothing else should name a division: the style, panel,
inspector, hover and scrubber iterate the registry. Put derived values
(colours, labels) in the data build, not the client.

* Rows: every row has a unique `id` (promoted to the feature id); time
  slices share an `entity` and carry `from` (inclusive) / `to` (exclusive)
  years, either open. `checkRows` enforces ids and `from < to`. One entity
  may have several simultaneous rows (multi-part polities); the inspector
  shows one card per entity. Nameless rows get no entity (`slug()` returns
  `''` for blank/non-Latin names; callers pick a fallback).
* A missing historical snapshot fails the import (it would otherwise read
  as an empty world and split every row).
* A source `{ dated: true, path }` follows the scrubber: `createStyle` and
  `applyYear` add `dateFilter(year)` to its layers (`setFilter`, no
  refetch). Scrubber stops = union of dated divisions' `timeline` in the
  manifest.
* Layer flags: `query` (inspector), `hover` (feature-state highlight),
  `opacity` (paint property driven by strength; keep it out of
  `spec.paint`).
* One served file per division; tell parts apart with a `part` property
  (`physical`: region/river; `cultural`: label points; `modern`:
  state/disputed overlay) and layer filters.
* `images` on a division: pattern images (e.g. `hatch()` for
  `fill-pattern`) drawn on demand. `describe` may set a card `heading`
  and `source`; `credits` are required.

## Data

* Cultural layer = 137 nations assembled from Natural Earth admin units.
  Add a nation in `scripts/divisions/cultural-nations.mjs`, run
  `npm run data:import -- cultural` and `npm run data:build`; unmatched
  selectors are printed. Check exact NE names first (e.g. `Haute-Rhin`,
  `Mariy-El`, `Northern Areas`). Label points (`part: 'label'`, one per
  nation; `symbol-sort-key` = tier) are derived in the build.
* Import and build are reproducible (no timestamps), so the publish hash
  only changes when the data does. `hue` (cultural: family; historical:
  suzerain) is derived in the build, not stored in rows.
* Historical import: each snapshot simplified on its own with a fixed
  16 km tolerance (shared borders stay consistent), then identical
  name/suzerain/partOf/precision/geometry across consecutive snapshots
  merge into one row: 7,657 features → 3,158 rows. Simplifying the merged
  rows instead keeps far more points (cross-era intersections are nodes).
  Served file ≈ 7.7 MB, ≈ 1 MB Brotli from R2, loaded once.
* R2 (current release: `data/release.json`): public bucket `ournations-data` at
  `data.ournations.earth` with a Cache Rule (eligible for cache) (account
  `4a808e2cfd76cb70894c4c7de65db88d`), CORS from `scripts/r2-cors.json`.
  Files are immutable under `v/<hash>/`. To change data: edit
  `data/divisions/` (or `data:import`), `npm run data:build`,
  `npm run data:publish`, commit the rows and `data/release.json`. In a
  cloud session the API token is a network secret for api.cloudflare.com:
  run Wrangler with `CLOUDFLARE_API_TOKEN=proxy-injected` and
  `CLOUDFLARE_ACCOUNT_ID` set.
* Historical: aourednik/historical-basemaps (GPL-3.0), 18 snapshots 1500–2010,
  plus `historical-corrections.mjs`: reasoned fixes (upstream draws Israel
  in 1938 and over the whole former Mandate from 1945) and extra years
  (1948, 1967) copied from the snapshot before. Territory cuts clip to the
  upstream polygon, so neighbours keep their shapes; corrected rows are
  simplified at 1 km (`simplify variable`, used for every snapshot so
  unchanged borders still match).
* Modern: Natural Earth 10m admin-0 states, with UN positions applied
  (`un-positions.mjs`): listed areas move to the state the UN recognises
  (Crimea → Ukraine, Taiwan → China, Golan → Syria) or to none (Kosovo,
  Western Sahara); NE countries that are such areas (Taiwan, Somaliland…)
  are dropped. Disputed areas are overlays (`part: 'disputed'`, hatched)
  on top of their state, with the UN note and `source`, or NE's note for
  the other noted claims. NE lists Israel as Palestine's sovereign; the
  import overrides it. The import fails on an unknown name or state.

## Gotchas (learned the hard way)

* **SSR must not fetch `/data/*`** on Workers: static assets are served by
  the ASSETS binding, not Nitro, so the request recurses into the renderer
  (OOM). Import small JSON at build time instead (`data/manifest.json`).
* GeoJSON sources are URLs fetched by MapLibre's worker. mapshaper writes a
  bare GeometryCollection when a layer has no fields: pass
  `geojson-type=FeatureCollection`.
* **MapLibre worker**: import `maplibre-gl/dist/maplibre-gl-worker.mjs?url`
  and call `setWorkerUrl` — Vite does not emit it otherwise.
* **Don't use `.client.vue`** for the map: `onMounted` fires before the
  real template exists. Use a plain component inside `<ClientOnly>`.
* **Don't gate paint updates on `map.isStyleLoaded()`** — it is false while
  any source loads; use the component's own `styleReady` flag.
* Zoom expressions inside `filter` are evaluated at integer zooms.
* MapLibre 6 has no `styleimagemissing` event: images on demand go through
  `map.setMissingStyleImageResolver`.
* Wrangler `build.command` runs `npm run build` before deploy/dev. A running
  `wrangler dev` rebuilds on change and holds Nuxt's build lock — stop it
  before running `nuxt build` manually.
* ESLint 10 resolves configs per directory: `.nuxt/**` must stay ignored.
* Workers Builds deploys non-production branches with `npx wrangler
  preview` (Previews, open beta; one per branch, named after it). It fails
  instantly unless `wrangler.jsonc` has a `previews` block (empty is fine).
  Build status per commit: `gh api repos/amery/ournations/commits/<sha>/check-runs`.
* mapshaper `-rename-fields new=old`; field names are case-sensitive.

## Testing locally (cloud container)

Headless Chromium needs `--enable-unsafe-swiftshader --use-angle=swiftshader
--ignore-gpu-blocklist`; route through `HTTPS_PROXY` (bypass 127.0.0.1) for
terrain tiles. Wait for `.globe__status` to detach before screenshots.

## Open ideas

Next refactor phases (agreed direction):

* GREG as its own division (`scripts/divisions/greg.mjs`), rows marked
  `recorded: 1964` (Atlas Narodov Mira); shapefile from icr.ethz.ch, which
  this session's network can't reach (upload or allow the host)
* Native Land as its own division (needs `NATIVE_LAND_API_KEY`); the old
  merge into `cultural` was removed
* Cultural eras: `eras: [{ from, to, select }]` per nation → dated rows
  (`entity` = nation, `id` = `nation@from`); selectors with `exclude`
  (e.g. Béarn) and hand-drawn polygons
* States layer with real dated borders (CShapes 2.0, 1886–2019; check the
  licence) beside today's ghosted borders
* Continuous scrubber (any year, ticks at change years), year in the URL
* PMTiles on R2 (range requests) for large layers; needs tippecanoe. Same
  rows and date filter.

Other ideas:

* Link previews: canonical URL, Open Graph tags and a share image
* Shareable views: year, layers and camera position in the URL
* Equal Earth / Airocean poster export (d3-geo; MapLibre can't)
* Historical labels still repeat per polygon part
* Self-host the AWS terrain tiles on R2
